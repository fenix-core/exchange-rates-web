// What the line under the expression has to say. It stays empty when it would
// only repeat what is written.

import { evaluateExpression, type CalculatorContext } from './calculator'
import { Decimal } from './decimal'

/** Numbers of a text with a decimal comma, without thousands or trailing zeros. */
function numbersOf(text: string): string {
	return (text.match(/\d[\d.,]*/g) ?? [])
		.map(number => number.replace(/[.,]$/, '').replaceAll('.', '').replace(/(,\d*?)0+$/, '$1').replace(/,$/, ''))
		.join(' ')
}

/**
 * Whether a number could be taken for another one: it was read differently from
 * the chosen format (`1.5`), or three decimals look like thousands (`1,500`).
 */
export function hasDoubtfulNumber(expression: string, interpretation: string): boolean {
	return /(?<![\d.,])\d+,\d{3}(?!\d|[.,]\d)/.test(expression) || numbersOf(expression) !== numbersOf(interpretation)
}

/** Whether some amount has no currency and took the default one. In `2 × 5$`, none does. */
export function usesDefaultCurrency(expression: string, context: CalculatorContext): boolean {
	const rate = context.defaultCurrency === context.baseCurrency ? new Decimal(1) : context.rates[context.defaultCurrency]
	if (!rate) {
		return false
	}
	const marker = 'DEFAULT'
	return evaluateExpression(expression, { ...context, defaultCurrency: marker, rates: { ...context.rates, [marker]: rate } })
		.usedCurrencies.includes(marker)
}
