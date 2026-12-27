import { describe, expect, it } from 'vitest'
import { convert, parseAmount } from '../app/utils/conversion'
import { Decimal, formatRate, formatSigned } from '../app/utils/decimal'

describe('convert', () => {
	it.each([
		['948.97', '94.897,00', '10,54'],
		['1015.76', '101.576,00', '9,84'],
		['1106.67', '110.667,00', '9,04'],
		['949.22', '94.922,00', '10,53'],
		['1012.83', '101.283,00', '9,87'],
	])('at %s: 100 → %s Bs and 10.000 Bs → %s', (rate, toBase, fromBase) => {
		expect(formatRate(convert(new Decimal(100), new Decimal(rate), 'toBase'))).toBe(toBase)
		expect(formatRate(convert(new Decimal(10000), new Decimal(rate), 'fromBase'))).toBe(fromBase)
	})
})

describe('parseAmount', () => {
	it('tells empty from invalid', () => {
		expect(parseAmount(' ')).toBeNull()
		expect(parseAmount('0')).toBeNull()
		expect(parseAmount('10.000')?.toString()).toBe('10000')
		expect(parseAmount('12a')).toBeUndefined()
		expect(parseAmount('-5')).toBeUndefined()
	})
})

describe('formatSigned', () => {
	it('always shows the sign, except on zero', () => {
		expect(formatSigned(new Decimal('0.25'))).toBe('+0,25')
		expect(formatSigned(new Decimal('-2.93'))).toBe('−2,93')
		expect(formatSigned(new Decimal('-0.001'))).toBe('0,00')
	})
})
