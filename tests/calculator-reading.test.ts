import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { evaluateExpression } from '../app/utils/calculator'
import { hasDoubtfulNumber, usesDefaultCurrency } from '../app/utils/calculator-reading'
import { Decimal } from '../app/utils/decimal'
import { toGrammar } from '../app/utils/expression-input'

const context = {
	baseCurrency: 'VES',
	defaultCurrency: 'USD',
	currencies: COUNTRIES[0]!.currencies,
	rates: { USD: new Decimal('948.97'), EUR: new Decimal('1015.76') },
}

describe('hasDoubtfulNumber', () => {
	it.each([
		['92818,2000Bs − 55$', false],
		['100$ + 3000Bs − 5€', false],
		['1.500$', false],
		['1.234,50Bs × 2', false],
		['0,5€', false],
		['1,500$', true],
		['1.5$', true],
		['1,234.56$', true],
	])('%s: %s', (text, expected) => {
		expect(hasDoubtfulNumber(text, evaluateExpression(toGrammar(text), context).interpretation)).toBe(expected)
	})
})

describe('usesDefaultCurrency', () => {
	it.each([
		['100', true],
		['55$ + 100', true],
		['92818Bs − 55$ + 100', true],
		['(5 + 3) × 2', true],
		['100$ + 5€', false],
		['2 × 5$', false],
		['(5 + 3)$', false],
		['100$ ÷ 4', false],
	])('%s: %s', (text, expected) => {
		expect(usesDefaultCurrency(toGrammar(text), context)).toBe(expected)
		expect(usesDefaultCurrency(toGrammar(text), { ...context, defaultCurrency: 'VES' })).toBe(expected)
	})
})
