import type { HistoryReading, RatesReading } from '#shared/types/api'
import { findCountry, type CountryEntry, type ProviderEntry } from '#shared/utils/catalog'
import { addDays } from '#shared/utils/days'

export type CountryReadings = Record<string, ProviderReadings>

/** Set when a client-side refresh hits the captcha gate; `CaptchaGate` reacts to it. */
export function useCaptchaRequired() {
	return useState('captcha-required', () => false)
}

export function isCaptchaRejection(reason: unknown): boolean {
	const error = reason as { statusCode?: number, data?: { data?: { captchaRequired?: boolean } } }
	return error?.statusCode === 403 || error?.data?.data?.captchaRequired === true
}

/**
 * Rates of every provider of a country, fetched through our BFF. One failing
 * provider yields `null` for its slot instead of breaking the whole page, and
 * a failed refresh keeps the previous reading.
 */
export function useCountryRates(countryCode: string) {
	const country = findCountry(countryCode) as CountryEntry
	const key = `rates:${country.code}`
	const requestFetch = useRequestFetch()
	const captchaRequired = useCaptchaRequired()
	const config = useRuntimeConfig()
	const { data: previous } = useNuxtData<CountryReadings>(key)
	// Private runtime config only exists on the server: the token never ships to the browser.
	const headers: Record<string, string> = import.meta.server && config.internalToken
		? { 'x-internal-token': config.internalToken }
		: {}

	const asyncData = useAsyncData(key, async () => {
		async function read(slug: string, period: Period): Promise<RatesReading | null> {
			try {
				const query = period === 'next' ? { next: 'true' } : undefined
				// 204 (no next rate yet) arrives as `undefined`.
				return await requestFetch<RatesReading | undefined>(`/api/rates/${country.code}/${slug}`, { headers, query }) ?? null
			}
			catch (error) {
				if (import.meta.client && isCaptchaRejection(error)) {
					captchaRequired.value = true
				}
				return previous.value?.[slug]?.[period] ?? null
			}
		}
		async function readBefore({ slug, kind, dollarCurrency }: ProviderEntry): Promise<HistoryReading | null> {
			const today = dayKey(Date.now())
			// A cross rate is known only by the dollar it is divided by.
			const currency = kind === 'cross' ? 'usd' : dollarCurrency.toLowerCase()
			try {
				return await requestFetch<HistoryReading>(`/api/history/${country.code}/${slug}/${currency}`, { headers, query: { from: addDays(today, -1), to: today } })
			}
			catch {
				// Only the change is lost.
				return previous.value?.[slug]?.before ?? null
			}
		}
		const readings = await Promise.all(country.providers.map(async (provider) => {
			const { slug, kind } = provider
			const [current, next, before] = await Promise.all([
				read(slug, 'current'),
				// Only the official source publishes ahead of time.
				kind === 'official' ? read(slug, 'next') : null,
				readBefore(provider),
			])
			return [slug, { current, next, ...(before && { before }) }] as const
		}))
		return Object.fromEntries(readings) as CountryReadings
	}, { dedupe: 'defer' })

	return { country, ...asyncData }
}
