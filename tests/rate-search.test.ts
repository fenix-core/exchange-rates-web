import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { matchesSearch, searchRates } from '../app/utils/rate-search'

const country = COUNTRIES[0]!
const all = [...country.featured, ...country.otherCurrencies]
const find = (query: string) => searchRates(all, query).map(rate => rate.name)

describe('searchRates', () => {
	it.each([
		['yuan', ['Yuan']],
		['CNY', ['Yuan']],
		['china', ['Yuan']],
		['  Lira  ', ['Lira turca']],
		['€', ['Euro BCV']],
		['binance', ['USDT']],
		['paralelo', ['USDT']],
		['dolar', ['Dólar BCV', 'USDT', 'Promedio']],
		['DÓLAR oficial', ['Dólar BCV']],
		['peso', ['Peso colombiano']],
		['yen', []],
	])('finds %s', (query, names) => {
		expect(find(query)).toEqual(names)
	})

	it('returns everything without a query', () => {
		expect(find('  ')).toHaveLength(all.length)
	})
})

describe('matchesSearch', () => {
	it.each([
		['bolivar', true],
		['ORÍGEN local', false],
		['moneda bs', true],
		['', true],
	])('%s: %s', (query, expected) => {
		expect(matchesSearch(['Bolívares', 'VES', 'Moneda local', 'bs'], query)).toBe(expected)
	})
})

describe('catalog', () => {
	it('lists each rate once, from a known provider', () => {
		const keys = all.map(rate => `${rate.provider}:${rate.currency}`)
		expect(new Set(keys).size).toBe(keys.length)
		expect(all.every(rate => country.providers.some(provider => provider.slug === rate.provider))).toBe(true)
	})
})
