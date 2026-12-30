import { COUNTRIES, findCountry, type FeaturedRate } from '#shared/utils/catalog'

const STALE_ON_OPEN_MS = 2 * 60_000
const TICK_MS = 10_000

/** Current time shared by the whole page; the server's value is reused to hydrate. */
function useRateNow() {
	return useState('rate-now', () => Date.now())
}

/** Chosen period, shared between pages. Not stored: a visit always starts at `current`. */
function useSelectedPeriod() {
	return useState<Period>('rate-period', () => 'current')
}

/** The readings of a country classified by date, plus the period in use. */
export function useRateBoard(countryCode: string) {
	const { country: entry, data, status, refresh } = useCountryRates(countryCode)
	// Pages are created again when the language changes.
	const country = localizeCountry(entry, useI18n().locale.value)
	const now = useRateNow()
	const selected = useSelectedPeriod()

	const readTimes = computed(() => Object.values(data.value ?? {})
		.map(readings => parseInstant(readings.current?.fetched_at))
		.filter(instant => instant !== null))
	/** Oldest reading on screen. */
	const readAt = computed(() => (readTimes.value.length ? Math.min(...readTimes.value) : null))
	// A reading cannot come from the future: this corrects clocks that run late.
	const clock = computed(() => Math.max(now.value, ...readTimes.value))

	const official = country.providers.find(provider => provider.kind === 'official')
	const published = computed<CountryQuotes>(() => Object.fromEntries(country.providers.map((provider) => {
		const readings = data.value?.[provider.slug]
		const currencies = new Set([...Object.keys(readings?.current?.rates ?? {}), ...Object.keys(readings?.next?.rates ?? {})])
		const before = hasValueDate(provider.kind) ? null : datedRates(readings?.before ? [readings.before] : [], clock.value)
		return [provider.slug, Object.fromEntries([...currencies].map((currency) => {
			const { current, next } = resolveQuotes(provider.kind, currency, readings, clock.value)
			const withChange = (quote: Quote | null) => quote && (before ? { ...quote, change: changeSinceDayBefore(quote, before) } : quote)
			return [currency, { current: withChange(current), next: withChange(next) }]
		}))]
	})))

	const quotes = computed<CountryQuotes>(() => {
		const dollar = official && published.value[official.slug]?.[official.dollarCurrency]
		return {
			...published.value,
			...Object.fromEntries(country.providers.filter(provider => provider.kind === 'cross').map(({ slug, dollarCurrency }) => [
				slug,
				{ [dollarCurrency]: crossQuotes(dollarCurrency, dollar, published.value[slug]?.USD?.current ?? null) },
			])),
		}
	})

	const officialQuotes = computed(() => (official ? quotes.value[official.slug] ?? {} : {}))
	/** Day from which the next official rate applies, if one is published. */
	const nextStartsAt = computed(() => {
		const starts = Object.values(officialQuotes.value)
			.map(pair => pair.next?.startsAt ?? null)
			.filter(instant => instant !== null)
		return starts.length ? Math.min(...starts) : null
	})
	const period = computed<Period>({
		get: () => (nextStartsAt.value === null ? 'current' : selected.value),
		set: value => (selected.value = value),
	})
	const highest = computed(() => highestQuote(Object.values(officialQuotes.value).map(pair => quoteFor(pair, period.value))))

	function pairOf(rate: Pick<FeaturedRate, 'provider' | 'currency'>): QuotePair {
		return quotes.value[rate.provider]?.[rate.currency] ?? { current: null, next: null }
	}

	return { country, official, clock, quotes, officialQuotes, pairOf, nextStartsAt, period, highest, readAt, status, refresh }
}

/**
 * Keeps the rates fresh and their classification right while the page is open.
 * Call it once, from the layout.
 */
export function useRateClock(countryCode: string) {
	const { refreshIntervalSeconds } = useRuntimeConfig().public
	const now = useRateNow()
	const selected = useSelectedPeriod()
	const { nextStartsAt, readAt, refresh } = useRateBoard(countryCode)
	let lastAttempt = 0

	function update(maxAgeMs: number) {
		now.value = Date.now()
		if (document.visibilityState !== 'visible') {
			return
		}
		const age = now.value - Math.max(readAt.value ?? 0, lastAttempt)
		if (age >= maxAgeMs) {
			lastAttempt = now.value
			refresh()
		}
	}

	// The next rate came into force (or was withdrawn): back to the current one.
	watch(nextStartsAt, (starts, previous) => {
		if (import.meta.client && previous !== null && starts === null) {
			selected.value = 'current'
			refresh()
		}
	})

	onMounted(() => {
		const onVisible = () => update(STALE_ON_OPEN_MS)
		// The page may come from an old cache: check it as soon as it opens.
		onVisible()
		const timer = setInterval(() => update(refreshIntervalSeconds * 1000), TICK_MS)
		document.addEventListener('visibilitychange', onVisible)
		onBeforeUnmount(() => {
			clearInterval(timer)
			document.removeEventListener('visibilitychange', onVisible)
		})
	})
}

/** Country of the route, or the default one on pages without it. */
export function useActiveCountryCode(): string {
	const { country } = useRoute().params as { country?: string }
	return findCountry(typeof country === 'string' ? country : '')?.code ?? COUNTRIES[0]!.code
}
