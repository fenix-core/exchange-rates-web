import type { CountryEntry, FeaturedRate } from '#shared/utils/catalog'

/** Every rate of a country to choose from, with the code it has in an address. */
export function useRateChoices(country: CountryEntry, pairOf: (rate: FeaturedRate) => QuotePair, period: MaybeRefOrGetter<Period> = 'current') {
	const { t } = useI18n()
	const rates = [...country.featured, ...country.otherCurrencies]
	const kindOf = (rate: FeaturedRate) => country.providers.find(provider => provider.slug === rate.provider)?.kind
	/** `usd`, `eur`… The average is also in dollars: it goes by its own name. */
	const codeOf = (rate: FeaturedRate) => (kindOf(rate) === 'average' ? rate.provider : rate.currency.toLowerCase())

	const options = computed(() => rates.map((entry) => {
		const quote = quoteFor(pairOf(entry), toValue(period))
		return {
			code: codeOf(entry),
			symbol: entry.icon ?? entry.symbol,
			color: entry.color,
			name: entry.name,
			source: entry.source,
			value: quote ? `${formatRate(quote.rate.times(entry.per ?? 1))} Bs` : t('common.unavailable'),
			keywords: entry.keywords ?? [],
		}
	}))

	return { rates, options, kindOf, codeOf }
}
