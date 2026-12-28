import { describe, expect, it } from 'vitest'
import { COUNTRIES, findProvider } from '../shared/utils/catalog'
import { evaluateExpression } from '../app/utils/calculator'
import { defaultCalculatorState, parseCalculatorState } from '../app/utils/calculator-storage'
import { Decimal, formatRate, unitText } from '../app/utils/decimal'
import { pressKey, toGrammar } from '../app/utils/expression-input'
import { buildCalculatorRates, calculatorSource } from '../app/utils/rates'
import { searchRates } from '../app/utils/rate-search'
import { crossQuotes, type Quote } from '../app/utils/validity'

const country = COUNTRIES[0]!
const { currencies } = country
const quote = (currency: string, rate: string, date: string): Quote => ({ currency, rate: new Decimal(rate), startsAt: Date.parse(date), change: null })

const dollar = {
	current: quote('USD', '948.97', '2026-12-23T08:00:00-04:00'),
	next: quote('USD', '949.22', '2026-12-28T08:00:00-04:00'),
}
const trm = quote('USD', '3386.60', '2026-12-25T00:00:00-05:00')
const peso = crossQuotes('COP', dollar, trm)
const perThousand = (value: Quote | null) => formatRate(value!.rate.times(1000))

describe('crossQuotes', () => {
	it('is the BCV dollar divided by the TRM', () => {
		expect(perThousand(peso.current)).toBe('280,21')
		// 949.22 / 3386.60 × 1000 = 280.287…
		expect(perThousand(peso.next)).toBe('280,29')
	})

	it('applies from the latest of its two dates', () => {
		expect(peso.current?.startsAt).toBe(trm.startsAt)
		expect(peso.next?.startsAt).toBe(dollar.next.startsAt)
	})

	it('has no rate when either one is missing, never zero', () => {
		expect(crossQuotes('COP', dollar, null)).toEqual({ current: null, next: null })
		expect(crossQuotes('COP', undefined, trm)).toEqual({ current: null, next: null })
		expect(crossQuotes('COP', dollar, { ...trm, rate: new Decimal(0) }).current).toBeNull()
		expect(crossQuotes('COP', { current: null, next: dollar.next }, trm).current).toBeNull()
	})

	it('keeps the two rates it was made with', () => {
		expect(peso.current?.sources?.map(({ currency, rate }) => `${currency} ${rate}`)).toEqual(['USD 948.97', 'COP 3386.6'])
	})
})

describe('Colombian peso in the catalog', () => {
	it('reads the TRM from the Colombian route of the API', () => {
		expect(findProvider('ve', 'trm')?.upstream).toEqual({ country: 'co', provider: 'banrep' })
	})

	it.each(['cop', 'peso', 'pesos', 'colombia', 'trm'])('«%s» finds it', (word) => {
		expect(searchRates(country.otherCurrencies, word).map(rate => rate.currency)).toEqual(['COP'])
	})

	it('is shown for 1.000', () => {
		expect(unitText(country.otherCurrencies.find(rate => rate.currency === 'COP')!)).toBe('1.000 COP')
		expect(unitText({ symbol: '$' })).toBe('1 $')
	})
})

describe('Colombian peso in the calculator', () => {
	const rates = buildCalculatorRates(country, { bcv: { USD: dollar }, trm: { COP: peso } }, 'bcv', 'current')
	const context = { baseCurrency: 'VES', defaultCurrency: 'USD', currencies, rates }

	it.each(['3386,60 COP', '3386,60 pesos', '3.386,60cop', 'COP 3386,60', '1 peso + 3385,60 COP'])('%s is one BCV dollar', (text) => {
		expect(evaluateExpression(toGrammar(text), context).totalBase.toFixed(2)).toBe('948.97')
	})

	it('one unit is what is calculated with, not 1.000', () => {
		expect(evaluateExpression('1$', context).totals.COP!.toFixed(2)).toBe('3386.60')
	})

	it('follows the BCV dollar, whatever the chosen one', () => {
		expect(calculatorSource(country, 'COP', 'binance')).toMatchObject({ provider: { slug: 'trm' }, currency: 'COP' })
	})

	it('its key writes COP, and one backspace removes it', () => {
		const written = pressKey({ text: '5000', start: 4, end: 4 }, { kind: 'currency', symbol: 'COP' }, currencies)
		expect(written.text).toBe('5000COP')
		expect(pressKey({ text: written.text, start: 7, end: 7 }, { kind: 'backspace' }, currencies).text).toBe('5000')
	})

	it('the TRM is not a dollar rate to choose', () => {
		expect(parseCalculatorState('{"dollarProvider":"trm"}', country).dollarProvider).toBe(defaultCalculatorState(country).dollarProvider)
	})
})
