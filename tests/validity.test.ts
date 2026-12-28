import { describe, expect, it } from 'vitest'
import type { ApiRate, RatesReading } from '../shared/types/api'
import { COUNTRIES } from '../shared/utils/catalog'
import { formatDay, formatDayTime } from '../app/utils/dates'
import { Decimal } from '../app/utils/decimal'
import { buildCalculatorRates } from '../app/utils/rates'
import { highestQuote, quoteFor, resolveQuotes, type Quote } from '../app/utils/validity'

const SUNDAY = Date.parse('2026-12-27T15:20:00-04:00')
const MONDAY = '2026-12-28T08:00:00-04:00'

function reading(currency: string, rate: Partial<ApiRate>): RatesReading {
	const base: ApiRate = {
		source: null, currency, base_currency: 'VES', timestamp: null, rate: null, inverted_rate: null,
		previous_rate: null, percent_difference: null, amount_difference: null, status: '?',
	}
	return {
		source: 'test', base_url: '', timestamp: '2026-12-27T19:20:00Z', base_currency: 'VES',
		fetched_at: '2026-12-27T19:20:00Z', rates: { [currency]: { ...base, ...rate } },
	}
}

const current = reading('USD', { rate: '948.97', valid_from: '2026-12-23T08:00:00-04:00', next_valid_from: MONDAY })
const next = reading('USD', { rate: '949.22', valid_from: MONDAY, amount_difference: '0.25', percent_difference: '0.0263', status: '>' })

describe('resolveQuotes', () => {
	it('never takes a rate of the future as the current one (production, 2026-12-27)', () => {
		const list = reading('USD', { rate: '949.22260000', timestamp: '2026-12-28T04:00:00+00:00' })
		const pair = resolveQuotes('official', 'USD', { current: list, next: null }, SUNDAY)
		expect(pair.current).toBeNull()
		expect(pair.next?.rate.toString()).toBe('949.2226')
		expect(quoteFor(pair, 'current')).toBeNull()
	})

	it('splits the current and the next rate', () => {
		const pair = resolveQuotes('official', 'USD', { current, next }, SUNDAY)
		expect(pair.current?.rate.toString()).toBe('948.97')
		expect(pair.next?.rate.toString()).toBe('949.22')
		expect(pair.next?.change?.amount.toString()).toBe('0.25')
	})

	it('switches at 08:00 in Caracas without a new reading', () => {
		const at = (time: string) => resolveQuotes('official', 'USD', { current, next }, Date.parse(`2026-12-28T${time}-04:00`))
		expect(at('07:59:59').current?.rate.toString()).toBe('948.97')
		expect(at('08:00:00').current?.rate.toString()).toBe('949.22')
		expect(at('08:00:00').next).toBeNull()
	})

	it('drops a current rate whose replacement is already in force', () => {
		const pair = resolveQuotes('official', 'USD', { current, next: null }, Date.parse(MONDAY))
		expect(pair).toEqual({ current: null, next: null })
	})

	it('dates an average by the latest rate it was made with', () => {
		const average = reading('USD', {
			rate: '1028.5467',
			timestamp: '2026-12-27T19:20:00Z',
			contributing_sources: {
				formula: 'arithmetic_mean',
				sources: [
					{ currency: 'USD', provider_code: 've_bcv', published_at: '2026-12-28T04:00:00Z', rate: '949.2226', trade_side: 'mid' },
					{ currency: 'USDT', provider_code: 've_binance_p2p', published_at: '2026-12-27T19:20:00Z', rate: '1107.8708', trade_side: 'buy' },
				],
			},
		})
		expect(resolveQuotes('average', 'USD', { current: average, next: null }, SUNDAY).current).toBeNull()
		expect(resolveQuotes('average', 'USD', { current: average, next: null }, SUNDAY).next?.sources?.map(source => source.rate.toString()))
			.toEqual(['949.2226', '1107.8708'])
	})

	it('keeps a market reading current even if the clock runs late', () => {
		const list = reading('USDT', { rate: '1106.67', timestamp: '2026-12-27T19:20:00Z' })
		const pair = resolveQuotes('parallel', 'USDT', { current: list, next: null }, SUNDAY - 60_000)
		expect(pair.current?.rate.toString()).toBe('1106.67')
		expect(quoteFor(pair, 'next')?.rate.toString()).toBe('1106.67')
	})

	it('reports no change when the API does not know it', () => {
		expect(resolveQuotes('official', 'USD', { current, next: null }, SUNDAY).current?.change).toBeNull()
	})

	it('treats a missing provider, currency or rate as no data', () => {
		const nothing = { current: null, next: null }
		expect(resolveQuotes('official', 'USD', null, SUNDAY)).toEqual(nothing)
		expect(resolveQuotes('official', 'EUR', { current, next: null }, SUNDAY)).toEqual(nothing)
		expect(resolveQuotes('official', 'USD', { current: reading('USD', {}), next: null }, SUNDAY)).toEqual(nothing)
	})
})

describe('highestQuote', () => {
	const quote = (currency: string, rate: string, day = '2026-12-23T08:00:00-04:00'): Quote =>
		({ currency, rate: new Decimal(rate), startsAt: Date.parse(day), change: null })

	it('is computed, not fixed to the euro', () => {
		expect(highestQuote([quote('USD', '948.97'), quote('EUR', '1015.76'), quote('CNY', '141.61')])?.currency).toBe('EUR')
		expect(highestQuote([quote('USD', '1100'), quote('EUR', '1015.76')])?.currency).toBe('USD')
		expect(highestQuote([quote('USD', '948.97'), quote('EUR', '1015.76'), quote('TRY', '2000')])?.currency).toBe('TRY')
	})

	it('needs the dollar and the euro of the same day', () => {
		expect(highestQuote([quote('EUR', '1015.76'), quote('CNY', '141.61'), null])).toBeNull()
		expect(highestQuote([quote('USD', '948.97'), quote('EUR', '1012.83', MONDAY)])).toBeNull()
	})
})

describe('buildCalculatorRates', () => {
	const country = COUNTRIES[0]!
	const quotes = { bcv: { USD: resolveQuotes('official', 'USD', { current, next }, SUNDAY) } }

	it('uses the chosen period', () => {
		expect(buildCalculatorRates(country, quotes, 'bcv', 'current').USD?.toString()).toBe('948.97')
		expect(buildCalculatorRates(country, quotes, 'bcv', 'next').USD?.toString()).toBe('949.22')
	})

	it('does not replace a missing dollar source with another one', () => {
		expect(buildCalculatorRates(country, quotes, 'promedio', 'current').USD).toBeUndefined()
	})
})

describe('dates', () => {
	it('are always those of Caracas', () => {
		expect(formatDay(Date.parse('2026-12-28T04:00:00Z'), 'es')).toBe('lunes 28/12')
		expect(formatDay(Date.parse('2026-12-28T03:59:59Z'), 'es')).toBe('domingo 27/12')
		expect(formatDayTime(Date.parse('2026-12-27T04:05:00Z'), 'es')).toBe('27/12 · 00:05')
		expect(formatDay(Date.parse('2026-12-28T04:00:00Z'), 'en')).toBe('Monday, Dec 28')
		expect(formatDayTime(Date.parse('2026-01-05T04:05:00Z'), 'en')).toBe('Jan 5 · 00:05')
	})
})
