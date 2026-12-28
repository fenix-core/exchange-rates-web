import type { FeaturedRate } from '#shared/utils/catalog'

/** Lowercase and without accents: "Dólar" is found as "dolar". */
function normalize(text: string): string {
	return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

/** Rates whose name, code, symbol, source or keywords contain every word of `query`. */
export function searchRates(rates: FeaturedRate[], query: string): FeaturedRate[] {
	const words = normalize(query).split(/\s+/).filter(Boolean)
	return rates.filter((rate) => {
		const text = normalize([rate.name, rate.currency, rate.symbol, rate.source, ...rate.keywords ?? []].join(' '))
		return words.every(word => text.includes(word))
	})
}
