import type { ApiHistory, HistoryReading } from '#shared/types/api'
import { findCountry, findProvider } from '#shared/utils/catalog'
import type { DayRange } from '#shared/utils/days'
import { dayKey } from '../../app/utils/dates'
import { createFreshCache } from './fresh-cache'
import { publicationMonths, selectRange } from './history-range'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

// Kept by month, not by range: ranges that overlap share their months, and
// asking for every possible range does not turn into calls to the API.
const cacheOptions = { retryMs: 15_000, maxEntries: 500 }
const readOpenMonth = createFreshCache<ApiHistory>({ ...cacheOptions, freshMs: 5 * MINUTE, maxStaleMs: 10 * MINUTE })
const readClosedMonth = createFreshCache<ApiHistory>({ ...cacheOptions, freshMs: 24 * HOUR, maxStaleMs: 48 * HOUR })

/** Currency whose history the API keeps, or `undefined` outside the catalog. */
export function findHistoryCurrency(countryCode: string, slug: string, currency: string): string | undefined {
	const provider = findProvider(countryCode, slug)
	const country = findCountry(countryCode)
	const code = currency.toUpperCase()
	// A cross source gives the price of a dollar, not of its own currency.
	const known = provider?.kind === 'cross'
		? ['USD']
		: [...(country?.featured ?? []), ...(country?.otherCurrencies ?? [])].filter(rate => rate.provider === provider?.slug).map(rate => rate.currency)
	return provider && known.includes(code) ? code : undefined
}

/** Rates that apply from the days of a range. The three first values must come from the catalog. */
export async function fetchHistory(country: string, provider: string, currency: string, range: DayRange): Promise<HistoryReading> {
	const { apiBaseUrl } = useRuntimeConfig()
	const source = findProvider(country, provider)?.upstream ?? { country, provider }
	// A day of margin: the last rates of a month may be stored after it ends.
	const yesterday = dayKey(Date.now() - 24 * HOUR)

	const readings = await Promise.all(publicationMonths(range).map((month) => {
		const read = month.to < yesterday ? readClosedMonth : readOpenMonth
		return read(`${country}:${provider}:${currency}:${month.from}`, () => $fetch<ApiHistory>(
			`/v1/${source.country}/${source.provider}/${currency.toLowerCase()}/history`,
			{
				baseURL: apiBaseUrl,
				// The last publication of each day: a month always fits in one page.
				query: { ...month, granularity: 'daily', limit: 100 },
				timeout: 8000,
				headers: { accept: 'application/json' },
			},
		))
	}))

	return {
		...selectRange(readings.flatMap(({ value }) => value.data), range),
		fetched_at: new Date(Math.min(...readings.map(({ readAt }) => readAt))).toISOString(),
	}
}
