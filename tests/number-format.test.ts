import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { evaluateExpression } from '../app/utils/calculator'
import { Decimal } from '../app/utils/decimal'
import { toGrammar } from '../app/utils/expression-input'
import { swapSeparators, type DecimalSeparator } from '../app/utils/number-format'

const context = { baseCurrency: 'VES', defaultCurrency: 'VES', currencies: COUNTRIES[0]!.currencies, rates: { USD: new Decimal('948.97') } }
const read = (typed: string, separator: DecimalSeparator) =>
	evaluateExpression(toGrammar(swapSeparators(typed, separator)), context).totalBase.toString()

describe('swapSeparators', () => {
	it.each([
		['92.857,85 Bs', '92,857.85 Bs'],
		['1.234.567,89$ + 0,5€', '1,234,567.89$ + 0.5€'],
		['5,$', '5.$'],
		['100Bs. + 1,5$', '100Bs. + 1.5$'],
		['Próxima, martes 29/12 · BCV 949,22', 'Próxima, martes 29/12 · BCV 949.22'],
	])('turns %s into %s and back', (comma, point) => {
		expect(swapSeparators(comma, 'point')).toBe(point)
		expect(swapSeparators(point, 'point')).toBe(comma)
		expect(swapSeparators(comma, 'comma')).toBe(comma)
	})
})

describe('reading what is typed', () => {
	it.each<[string, DecimalSeparator, string]>([
		['1.234,56', 'comma', '1234.56'],
		['1,234.56', 'point', '1234.56'],
		// The chosen separator decides what three digits after it mean.
		['1.500', 'comma', '1500'],
		['1,500', 'comma', '1.5'],
		['1,500', 'point', '1500'],
		['1.500', 'point', '1.5'],
		['12,345$', 'comma', '11715.03465'],
		['1,500,000', 'point', '1500000'],
		// Pasted in the other format, when it leaves no doubt.
		['1,234.56', 'comma', '1234.56'],
		['1.234,56', 'point', '1234.56'],
		['1.5', 'comma', '1.5'],
		['1,5', 'point', '1.5'],
		['1,500,000', 'comma', '1500000'],
	])('%s with decimal %s is %s', (typed, separator, value) => {
		expect(read(typed, separator)).toBe(value)
	})
})
