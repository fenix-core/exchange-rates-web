import type { CountryEntry } from '#shared/utils/catalog'
import type { Decimal } from './decimal'
import { quoteFor, type Period, type QuotePair } from './validity'

/** Classified rates: provider slug → currency → current and next. */
export type CountryQuotes = Record<string, Record<string, QuotePair>>

/**
 * Base-currency rates the calculator uses for a chosen "dollar" provider.
 * EUR (and the other fiat currencies) always come from the official source;
 * USDT always from the P2P market, and the average from its own provider.
 */
export function buildCalculatorRates(country: CountryEntry, quotes: CountryQuotes, dollarProvider: string, period: Period): Record<string, Decimal> {
	const official = country.providers.find(provider => provider.kind === 'official')
	const parallel = country.providers.find(provider => provider.kind === 'parallel')
	const chosen = country.providers.find(provider => provider.slug === dollarProvider)
	const rateOf = (slug: string, currency: string) => quoteFor(quotes[slug]?.[currency], period)?.rate
	const result: Record<string, Decimal | undefined> = {}

	if (official) {
		for (const currency of Object.keys(quotes[official.slug] ?? {})) {
			result[currency] = rateOf(official.slug, currency)
		}
	}
	if (parallel) {
		result[parallel.dollarCurrency] = rateOf(parallel.slug, parallel.dollarCurrency)
	}
	if (chosen) {
		// No fallback to another source: the total would not match the chosen name.
		result.USD = rateOf(chosen.slug, chosen.dollarCurrency)
	}

	for (const { code, provider: slug } of country.currencies) {
		const source = country.providers.find(provider => provider.slug === slug)
		if (source) {
			result[code] = rateOf(source.slug, source.dollarCurrency)
		}
	}

	// Only currencies the calculator knows how to name.
	const known = new Set(country.currencies.map(currency => currency.code))
	return Object.fromEntries(Object.entries(result).filter((entry): entry is [string, Decimal] => known.has(entry[0]) && entry[1] !== undefined))
}

/** Percentage by which `parallel` is above `official` (the "brecha cambiaria"). */
export function gapPercent(official: Decimal, parallel: Decimal): Decimal {
	return parallel.dividedBy(official).minus(1).times(100)
}
