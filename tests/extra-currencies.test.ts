import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { evaluateExpression } from '../app/utils/calculator'
import { Decimal } from '../app/utils/decimal'
import { pressKey, toGrammar } from '../app/utils/expression-input'
import { buildCalculatorRates, type CountryQuotes } from '../app/utils/rates'

const country = COUNTRIES[0]!
const { currencies } = country
const pair = (rate: string) => ({ current: { rate: new Decimal(rate) } }) as unknown as CountryQuotes[string][string]
const quotes: CountryQuotes = {
	bcv: { USD: pair('948.97'), EUR: pair('1015.76'), CNY: pair('141.51') },
	binance: { USDT: pair('1106.67') },
	promedio: { USD: pair('1027.82') },
}
const contextFor = (dollarProvider: string) =>
	({ baseCurrency: 'VES', defaultCurrency: 'USD', currencies, rates: buildCalculatorRates(country, quotes, dollarProvider, 'current') })

describe('extra currencies of the calculator', () => {
	it.each([
		['100$ + 50Prom', '146288'],
		['50 promedio', '51391'],
		['10¥ + 2 yuanes', '1698.12'],
	])('%s is %s Bs', (text, total) => {
		expect(evaluateExpression(toGrammar(text), contextFor('bcv')).totalBase.toString()).toBe(total)
	})

	it('keeps the average apart from the chosen dollar', () => {
		expect(contextFor('bcv').rates.USD!.toString()).toBe('948.97')
		expect(contextFor('binance').rates.PROM!.toString()).toBe('1027.82')
	})

	it('leaves out a currency without a rate', () => {
		expect(contextFor('bcv').rates.TRY).toBeUndefined()
	})

	it.each([
		['100$ + 50', '100$ + 50Prom'],
		['100$ + 50€', '100$ + 50Prom'],
	])('the key turns %s into %s, and one backspace removes it', (text, expected) => {
		const { text: written, cursor } = pressKey({ text, start: text.length, end: text.length }, { kind: 'currency', symbol: 'Prom' }, currencies)
		expect(written).toBe(expected)
		expect(pressKey({ text: written, start: cursor, end: cursor }, { kind: 'backspace' }, currencies).text).toBe('100$ + 50')
	})
})

describe('ISO codes', () => {
	it.each([
		['2000VES + 100USD + 5USDT + 35EUR', '137981.95'],
		['2000ves+100usd+5usdt+35eur', '137981.95'],
		['VES 2000 + USD 100 + USDT 5 + EUR 35', '137981.95'],
		['1.234,50USD', '1171503.465'],
		['10CNY', '1415.1'],
		['(100USD - 50USD) × 2', '94897'],
		['100USD + 50$', '142345.5'],
		['100 dollars + 50 dollar', '142345.5'],
		['10 yuans', '1415.1'],
	])('%s is %s Bs', (text, total) => {
		expect(evaluateExpression(toGrammar(text), contextFor('bcv')).totalBase.toString()).toBe(total)
	})

	it('every currency accepts its code', () => {
		for (const { code, aliases } of currencies) {
			expect(aliases).toContain(code.toLowerCase())
		}
	})

	it('the keys treat a code as one currency', () => {
		const at = (text: string) => ({ text, start: text.length, end: text.length })
		expect(pressKey(at('5USDT'), { kind: 'currency', symbol: '€' }, currencies).text).toBe('5€')
		expect(pressKey(at('5USDT'), { kind: 'backspace' }, currencies).text).toBe('5')
		expect(pressKey(at('100USD'), { kind: 'operator', value: '+' }, currencies).text).toBe('100USD + ')
	})
})
