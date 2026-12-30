import type { HistoryReading } from '#shared/types/api'
import type { CountryEntry, FeaturedRate } from '#shared/utils/catalog'
import type { DayRange } from '#shared/utils/days'

/**
 * Rates of a currency that applied in some ranges of days. `rates` is `null`
 * until the answer for exactly those ranges arrives. `name` tells apart the uses
 * of a page: sharing an entry, one would run the request of the other.
 */
export function useRateHistory(
	name: string,
	country: CountryEntry,
	rate: Ref<FeaturedRate>,
	ranges: Ref<DayRange[]>,
	now: Ref<number>,
	{ server = true }: { server?: boolean } = {},
) {
	const requestFetch = useRequestFetch()
	const captchaRequired = useCaptchaRequired()
	// Private config: reading it in the browser only gives a warning.
	const internalToken = import.meta.server ? useRuntimeConfig().internalToken : ''
	const headers: Record<string, string> = internalToken ? { 'x-internal-token': internalToken } : {}

	/** Two for a cross rate: the official dollar and what it is divided by. */
	const sources = computed(() => {
		const { provider: slug, currency } = rate.value
		const official = country.providers.find(provider => provider.kind === 'official')
		const isCross = country.providers.some(provider => provider.slug === slug && provider.kind === 'cross')
		return isCross && official
			? [`${official.slug}/${official.dollarCurrency}`, `${slug}/USD`]
			: [`${slug}/${currency}`]
	})
	const key = computed(() => `history:${name}:${country.code}:${sources.value.join('+')}:${ranges.value.map(({ from, to }) => `${from}_${to}`).join()}`)

	const { data, status, refresh } = useAsyncData(key, async () => {
		try {
			return await Promise.all(sources.value.map(source => Promise.all(ranges.value.map(range => (
				requestFetch<HistoryReading>(`/api/history/${country.code}/${source.toLowerCase()}`, { headers, query: { ...range } })
			)))))
		}
		catch (error) {
			if (import.meta.client && isCaptchaRejection(error)) {
				captchaRequired.value = true
			}
			throw error
		}
	}, { server, dedupe: 'defer' })

	const rates = computed<DatedRate[] | null>(() => {
		const [main, perDollar] = (data.value ?? []).map(readings => datedRates(readings, now.value))
		return main ? (perDollar ? crossRates(main, perDollar) : main) : null
	})

	return { rates, status, refresh }
}
