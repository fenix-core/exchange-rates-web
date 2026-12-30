import DecimalBase from 'decimal.js-light'

// Money never goes through `number` (same rule as ADR 0002 on the API side).
// 40 significant digits keeps chained conversions exact well past cents.
export const Decimal = DecimalBase.clone({ precision: 40, rounding: DecimalBase.ROUND_HALF_UP })
export type Decimal = InstanceType<typeof Decimal>

export function toDecimal(value: string | null | undefined): Decimal | null {
	if (value === null || value === undefined || value === '') {
		return null
	}
	try {
		return new Decimal(value)
	}
	catch {
		return null
	}
}

/** Venezuelan/Spanish formatting: `1.234.567,89`. */
export function formatAmount(value: Decimal, decimals = 2): string {
	const fixed = value.toFixed(decimals)
	const negative = fixed.startsWith('-')
	const [integerPart = '0', fractionPart] = (negative ? fixed.slice(1) : fixed).split('.')
	const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
	const body = fractionPart ? `${grouped},${fractionPart}` : grouped
	return negative && !/^[0.,]+$/.test(body) ? `-${body}` : body
}

/** Like `formatAmount`, with a real minus sign, as shown on screen and copied. */
export function formatMoney(value: Decimal, decimals = 2): string {
	return formatAmount(value, decimals).replace('-', '−')
}

/** As written, without filling decimals: `100`, `12,5`. */
export function formatQuantity(value: Decimal): string {
	return formatAmount(value, Math.min(value.decimalPlaces(), 8))
}

/** Rates below 1 (inverted ones) need more decimals to be meaningful. */
export function formatRate(value: Decimal, decimals = 2): string {
	return formatAmount(value, value.abs().lt(1) ? 6 : decimals)
}

/** Beside a converted amount: with two decimals, the sum would not seem to add up. */
export const CONVERTING_DECIMALS = 4

/** What a rate is given for, when it is not one unit: `1.000 COP`. */
export function unitText({ symbol, per = 1 }: { symbol: string, per?: number }): string {
	return `${formatAmount(new Decimal(per), 0)} ${symbol}`
}

/** `+0,25` or `−2,93`. A value that rounds to zero carries no sign. */
export function formatSigned(value: Decimal, decimals = 2): string {
	const body = formatAmount(value.abs(), decimals)
	if (/^[0.,]+$/.test(body)) {
		return body
	}
	return `${value.isNegative() ? '−' : '+'}${body}`
}
