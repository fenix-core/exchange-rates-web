import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { Decimal } from '../app/utils/decimal'
import { buildCalculatorRates, calculatorSource, type CountryQuotes } from '../app/utils/rates'
import { shareText } from '../app/utils/share-text'

const URL = 'https://example.com/ve'
const usd = { name: 'Dólar BCV', value: '948,97 Bs', validity: 'Vigente desde miércoles 23/12' }
const eur = { name: 'Euro BCV', value: '1.015,76 Bs', validity: 'Vigente desde miércoles 23/12' }
const usdt = { name: 'USDT', value: '1.106,67 Bs', validity: '27/12 · 15:20' }

describe('shareText', () => {
	it('writes each date once, above its rates', () => {
		expect(shareText({ lines: ['Tasas'], rates: [usd, usdt, eur] }, URL)).toBe([
			'Tasas', '',
			'Vigente desde miércoles 23/12', 'Dólar BCV: 948,97 Bs', 'Euro BCV: 1.015,76 Bs', '',
			'27/12 · 15:20', 'USDT: 1.106,67 Bs', '',
			URL,
		].join('\n'))
	})

	it('adds the converted amount next to the rate', () => {
		expect(shareText({ lines: [], rates: [{ ...usd, conversion: '100 $ = 94.897,00 Bs' }] }, URL))
			.toBe(`Vigente desde miércoles 23/12\nDólar BCV: 948,97 Bs (100 $ = 94.897,00 Bs)\n\n${URL}`)
	})

	it('leaves no gap without rates or without a date', () => {
		expect(shareText({ lines: ['5 Bs = 5,00 Bs'], rates: [] }, URL)).toBe(`5 Bs = 5,00 Bs\n\n${URL}`)
		expect(shareText({ lines: [], rates: [{ ...usd, validity: '' }] }, URL)).toBe(`Dólar BCV: 948,97 Bs\n\n${URL}`)
	})
})

describe('calculatorSource', () => {
	const country = COUNTRIES[0]!
	const codes = [...new Set([...country.featured, ...country.otherCurrencies].map(rate => rate.currency))]
	// A different rate for each source, to tell them apart.
	const quotes: CountryQuotes = Object.fromEntries(country.providers.map((provider, row) => [
		provider.slug,
		Object.fromEntries(codes.map((currency, column) => [currency, {
			current: { currency, rate: new Decimal(100 * (row + 1) + column), startsAt: null, change: null },
			next: null,
		}])),
	]))

	it.each(country.providers.map(({ slug }) => slug))('is where each rate comes from, with the dollar of %s', (dollar) => {
		const rates = buildCalculatorRates(country, quotes, dollar, 'current')
		expect(Object.keys(rates).length).toBeGreaterThan(5)
		for (const [code, rate] of Object.entries(rates)) {
			const { provider, currency } = calculatorSource(country, code, dollar)
			expect(quotes[provider.slug]![currency]!.current!.rate.eq(rate), code).toBe(true)
		}
	})
})
