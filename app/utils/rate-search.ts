import type { FeaturedRate } from '#shared/utils/catalog'

/** Lowercase and without accents: "Dólar" is found as "dolar". */
function normalize(text: string): string {
	return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

/** Whether `texts` contain every word of `query`. An empty query matches all. */
export function matchesSearch(texts: string[], query: string): boolean {
	const text = normalize(texts.join(' '))
	return normalize(query).split(/\s+/).filter(Boolean).every(word => text.includes(word))
}

/** Rates found by name, code, symbol, source or keyword. */
export function searchRates(rates: FeaturedRate[], query: string): FeaturedRate[] {
	return rates.filter(({ name, currency, symbol, source, keywords = [] }) => matchesSearch([name, currency, symbol, source, ...keywords], query))
}
