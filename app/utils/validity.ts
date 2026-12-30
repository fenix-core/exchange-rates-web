// Which rate is in force and which one comes next. Pure and free of Vue: the
// mobile app ports this file with its tests. The current time is always a
// parameter.
//
// The API's default answer is not trusted blindly: some deployments return the
// next BCV rate as if it were today's.

import type { ApiRate, HistoryReading, RatesReading } from '#shared/types/api'
import type { ProviderKind } from '#shared/utils/catalog'
import { dayKey, parseInstant } from './dates'
import { toDecimal, type Decimal } from './decimal'

export type Period = 'current' | 'next'

export interface RateChange {
	amount: Decimal
	percent: Decimal | null
}

export interface Quote {
	currency: string
	rate: Decimal
	/** Instant from which the rate applies; `null` when the API gives no date. */
	startsAt: number | null
	/** Versus the previous rate, as computed by the API; versus the day before for readings of the moment and cross rates. */
	change: RateChange | null
	/** Rates an average or a cross rate was made with. */
	sources?: Array<{ currency: string, rate: Decimal }>
}

export interface QuotePair {
	current: Quote | null
	next: Quote | null
}

/** Both readings of one provider: the default one and `?next=true`. */
export interface ProviderReadings {
	current: RatesReading | null
	next: RatesReading | null
	/** Last rates of its dollar, to compute the changes the API does not give. */
	before?: HistoryReading | null
}

function startOf(kind: ProviderKind, rate: ApiRate, list: RatesReading): number | null {
	const start = parseInstant(rate.valid_from) ?? parseInstant(rate.timestamp) ?? parseInstant(list.timestamp)
	if (kind !== 'average') {
		return start
	}
	// An average made with a rate of the future belongs to that future day.
	// Compared with its own timestamp, not the visitor's clock.
	const sources = (rate.contributing_sources?.sources ?? []).map(source => parseInstant(source.published_at))
	return [start, ...sources].reduce((latest, instant) => (instant !== null && (latest === null || instant > latest) ? instant : latest), start)
}

function toQuote(kind: ProviderKind, currency: string, list: RatesReading | null | undefined): Quote & { endsAt: number | null } | null {
	const raw = list?.rates[currency]
	const rate = toDecimal(raw?.rate)
	if (!list || !raw || !rate) {
		return null
	}
	const amount = raw.status === '?' ? null : toDecimal(raw.amount_difference)
	const sources = (raw.contributing_sources?.sources ?? []).flatMap((source) => {
		const sourceRate = toDecimal(source.rate)
		return sourceRate ? [{ currency: source.currency, rate: sourceRate }] : []
	})
	return {
		currency,
		rate,
		...(sources.length ? { sources } : {}),
		startsAt: startOf(kind, raw, list),
		change: amount && { amount, percent: toDecimal(raw.percent_difference) },
		endsAt: parseInstant(raw.next_valid_from),
	}
}

/**
 * Splits the readings of a currency by their start date. When the next rate
 * comes into force it becomes the current one without asking the API again.
 */
export function resolveQuotes(kind: ProviderKind, currency: string, readings: ProviderReadings | null | undefined, now: number): QuotePair {
	const current = toQuote(kind, currency, readings?.current)
	// A market reading is of the moment: it has no next rate, and a clock that
	// runs slightly late must not turn it into one.
	if (kind === 'parallel') {
		return { current, next: null }
	}

	const quotes = [current, toQuote(kind, currency, readings?.next)].filter(quote => quote !== null)
	const pair: QuotePair = { current: null, next: null }
	for (const quote of quotes) {
		const start = quote.startsAt ?? -Infinity
		if (start > now) {
			if (!pair.next || start < pair.next.startsAt!) {
				pair.next = quote
			}
		}
		// A known replacement is already in force: this one is over.
		else if ((quote.endsAt === null || quote.endsAt > now) && (!pair.current || start > (pair.current.startsAt ?? -Infinity))) {
			pair.current = quote
		}
	}
	return pair
}

/** Whether its rates apply from a day on, instead of being a reading of the moment. */
export function hasValueDate(kind: ProviderKind | undefined): boolean {
	return kind === 'official' || kind === 'cross'
}

/**
 * Rate of a currency known only by its price in dollars: the official dollar
 * divided by that price. The next one uses the price in force, the only one
 * known for sure. Without a change: it takes the history of both.
 */
export function crossQuotes(currency: string, dollar: QuotePair | undefined, perDollar: Quote | null): QuotePair {
	const cross = (quote: Quote | null | undefined): Quote | null => {
		if (!quote || !perDollar || perDollar.rate.lte(0)) {
			return null
		}
		const starts = [quote.startsAt, perDollar.startsAt].filter(instant => instant !== null)
		return {
			currency,
			rate: quote.rate.dividedBy(perDollar.rate),
			startsAt: starts.length ? Math.max(...starts) : null,
			change: null,
			sources: [{ currency: 'USD', rate: quote.rate }, { currency, rate: perDollar.rate }],
		}
	}
	return { current: cross(dollar?.current), next: cross(dollar?.next) }
}

/** The rate to show and calculate with. Without a next rate, today's is used. */
export function quoteFor(pair: QuotePair | null | undefined, period: Period): Quote | null {
	return (period === 'next' ? pair?.next : null) ?? pair?.current ?? null
}

/**
 * Currency that sets the MMV: the highest official rate among those of the
 * same value date. Needs at least the dollar and the euro.
 */
export function highestQuote(quotes: Array<Quote | null>): Quote | null {
	const available = quotes.filter(quote => quote !== null)
	const dayOf = (quote: Quote | undefined) => (quote && quote.startsAt !== null ? dayKey(quote.startsAt) : null)
	const dollar = available.find(quote => quote.currency === 'USD')
	const euro = available.find(quote => quote.currency === 'EUR')
	if (!dollar || !euro || dayOf(dollar) !== dayOf(euro)) {
		return null
	}
	return available
		.filter(quote => dayOf(quote) === dayOf(dollar))
		.reduce((highest, quote) => (quote.rate.gt(highest.rate) ? quote : highest))
}
