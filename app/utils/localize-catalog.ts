import type { AppLocale, CountryEntry, FeaturedRate } from '#shared/utils/catalog'

function localizeRate(rate: FeaturedRate, locale: AppLocale): FeaturedRate {
	return {
		...rate,
		...(locale === 'en' ? rate.en : {}),
		// The search box understands both languages, whatever the one on screen.
		keywords: [rate.name, rate.en.name, ...(rate.keywords ?? []), ...(rate.en.keywords ?? [])],
	}
}

/** A country with its texts in `locale`. */
export function localizeCountry(country: CountryEntry, locale: AppLocale): CountryEntry {
	return {
		...country,
		currencies: country.currencies.map(currency => (locale === 'en' ? { ...currency, ...currency.en } : currency)),
		providers: country.providers.map(provider => (locale === 'en' ? { ...provider, ...provider.en } : provider)),
		featured: country.featured.map(rate => localizeRate(rate, locale)),
		otherCurrencies: country.otherCurrencies.map(rate => localizeRate(rate, locale)),
	}
}
