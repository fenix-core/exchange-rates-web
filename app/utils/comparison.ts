import { Decimal, formatAmount } from './decimal'
import type { RateChange } from './validity'

/** How far `rate` is from `base`. Not symmetric: the percentage is of the base. */
export function compareRates(base: Decimal, rate: Decimal): RateChange {
	const amount = rate.minus(base)
	return { amount, percent: base.isZero() ? null : amount.dividedBy(base).times(100) }
}

/** As shown, with two decimals: a difference of 0,004 is none. */
export function directionOf(amount: Decimal): 'more' | 'less' | 'same' {
	if (/^[0.,]+$/.test(formatAmount(amount.abs()))) {
		return 'same'
	}
	return amount.isNegative() ? 'less' : 'more'
}
