import { CalculatorError, parseLocaleNumber } from './calculator'
import type { Decimal } from './decimal'

/** `toBase`: foreign currency → bolívares. `fromBase`: the other way round. */
export type Direction = 'toBase' | 'fromBase'

/** `null` when empty or zero (show the plain rate); `undefined` when it is not a number. */
export function parseAmount(text: string): Decimal | null | undefined {
	if (!text.trim()) {
		return null
	}
	try {
		const amount = parseLocaleNumber(text.trim())
		return amount.isZero() ? null : amount
	}
	catch (error) {
		if (error instanceof CalculatorError) {
			return undefined
		}
		throw error
	}
}

export function convert(amount: Decimal, rate: Decimal, direction: Direction): Decimal {
	return direction === 'toBase' ? amount.times(rate) : amount.dividedBy(rate)
}
