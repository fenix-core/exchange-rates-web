import type { ApiRatesList, RatesReading } from '#shared/types/api'
import { findProvider } from '#shared/utils/catalog'
import { createFreshCache } from './fresh-cache'

// One upstream call per provider per minute, no matter how many visitors: the
// API stays well inside its per-IP quota.
const readRates = createFreshCache<ApiRatesList | null>({
	freshMs: 60_000,
	maxStaleMs: 5 * 60_000,
	retryMs: 15_000,
})

/**
 * Rates of a catalogued provider. With `next`, the published rates that are
 * not in force yet, or `null` when the source has none.
 */
export async function fetchProviderRates(country: string, provider: string, next = false): Promise<RatesReading | null> {
	const { apiBaseUrl } = useRuntimeConfig()
	const source = findProvider(country, provider)?.upstream ?? { country, provider }
	const { value, readAt } = await readRates(`${country}:${provider}:${next ? 'next' : 'current'}`, async () => {
		try {
			return await $fetch<ApiRatesList>(`/v1/${source.country}/${source.provider}`, {
				baseURL: apiBaseUrl,
				query: next ? { next: 'true' } : undefined,
				timeout: 8000,
				headers: { accept: 'application/json' },
			})
		}
		catch (error) {
			// "Not published yet" is an answer, not a failure.
			if (next && (error as { statusCode?: number }).statusCode === 404) {
				return null
			}
			throw error
		}
	})
	return value && { ...value, fetched_at: new Date(readAt).toISOString() }
}
