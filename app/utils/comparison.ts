import { Decimal, formatAmount } from './decimal'
import type { RateChange } from './validity'

/** How far `rate` is from `base`. Not symmetric: the percentage is of the base. */
export function compareRates(base: Decimal, rate: Decimal): RateChange {
	const amount = rate.minus(base)
	return { amount, percent: base.isZero() ? null : amount.dividedBy(base).times(100) }
}

/** How many of `other` one `rate` is worth, going through bolívares. */
export function crossRate(rate: Decimal, other: Decimal): Decimal | null {
	return other.isZero() ? null : rate.dividedBy(other)
}

export interface Pair {
	/** The rate being compared. */
	rate: string
	/** What it is compared with: the percentage is of this one. */
	base: string
}

/** Choosing the one on the other side swaps them: a rate is never against itself. */
export function choosePair(pair: Pair, side: keyof Pair, code: string): Pair {
	const other = side === 'rate' ? 'base' : 'rate'
	return pair[other] === code ? { rate: pair.base, base: pair.rate } : { ...pair, [side]: code }
}

/** As stored: `usdt:usd`. `null` when it names a rate that is not known. */
export function parsePair(text: string | null, known: string[]): Pair | null {
	const [rate, base, ...rest] = text?.split(':') ?? []
	return rate && base && !rest.length && rate !== base && known.includes(rate) && known.includes(base) ? { rate, base } : null
}

/** As shown, with two decimals: a difference of 0,004 is none. */
export function directionOf(amount: Decimal): 'more' | 'less' | 'same' {
	if (/^[0.,]+$/.test(formatAmount(amount.abs()))) {
		return 'same'
	}
	return amount.isNegative() ? 'less' : 'more'
}
