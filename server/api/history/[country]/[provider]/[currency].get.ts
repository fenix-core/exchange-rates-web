import { isDay, isRangeAllowed } from '#shared/utils/days'
import { dayKey } from '../../../../../app/utils/dates'

export default defineEventHandler(async (event) => {
	const country = (getRouterParam(event, 'country') ?? '').toLowerCase()
	const provider = (getRouterParam(event, 'provider') ?? '').toLowerCase()
	const currency = findHistoryCurrency(country, provider, getRouterParam(event, 'currency') ?? '')

	// Only catalogued rates: this must not become an open proxy to the API.
	if (!currency) {
		throw createError({ statusCode: 404, statusMessage: 'Unknown rate' })
	}

	await requireHumanOrInternal(event)

	const { from, to } = getQuery(event)
	if (!isDay(from) || !isDay(to) || !isRangeAllowed({ from, to }, dayKey(Date.now()))) {
		throw createError({ statusCode: 400, statusMessage: 'Invalid range: past days, three months at most' })
	}

	try {
		return await fetchHistory(country, provider, currency, { from, to })
	}
	catch {
		throw createError({ statusCode: 502, statusMessage: 'Rates source unavailable' })
	}
})
