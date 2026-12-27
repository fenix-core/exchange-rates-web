import { findProvider } from '#shared/utils/catalog'

export default defineEventHandler(async (event) => {
	const country = (getRouterParam(event, 'country') ?? '').toLowerCase()
	const provider = (getRouterParam(event, 'provider') ?? '').toLowerCase()

	// Only catalogued pairs: this must not become an open proxy to the API.
	if (!findProvider(country, provider)) {
		throw createError({ statusCode: 404, statusMessage: 'Unknown country or provider' })
	}

	await requireHumanOrInternal(event)

	// `true` is the only accepted value; anything else is the default reading.
	const next = getQuery(event).next === 'true'

	try {
		// `null` (no next rate yet) goes out as 204.
		return await fetchProviderRates(country, provider, next)
	}
	catch {
		throw createError({ statusCode: 502, statusMessage: 'Rates source unavailable' })
	}
})
