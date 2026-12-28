import { describe, expect, it } from 'vitest'
import { compareRates, directionOf } from '../app/utils/comparison'
import { Decimal, formatMoney, formatSigned } from '../app/utils/decimal'

const USD = new Decimal('948.97')
const EUR = new Decimal('1015.76')
const USDT = new Decimal('1106.67')

// Same figures as spec 01 of the mobile app.
describe('compareRates', () => {
	it.each([
		['dollar → euro', USD, EUR, '66,79', '7,04'],
		['dollar → USDT', USD, USDT, '157,70', '16,62'],
		['euro → USDT', EUR, USDT, '90,91', '8,95'],
		['USDT → dollar', USDT, USD, '−157,70', '−14,25'],
	])('%s', (_, base, rate, amount, percent) => {
		const change = compareRates(base, rate)
		expect(formatMoney(change.amount)).toBe(amount)
		expect(formatMoney(change.percent!)).toBe(percent)
	})

	it('100 units, dollar against USDT: 15.770,00 Bs', () => {
		expect(formatSigned(compareRates(USD, USDT).amount.times(100))).toBe('+15.770,00')
	})

	it('has no percentage over a base of zero', () => {
		expect(compareRates(new Decimal(0), USD).percent).toBeNull()
	})
})

describe('directionOf', () => {
	it.each([['157.70', 'more'], ['-157.70', 'less'], ['0', 'same'], ['0.004', 'same'], ['-0.004', 'same'], ['0.005', 'more']])('%s is %s', (amount, direction) => {
		expect(directionOf(new Decimal(amount))).toBe(direction)
	})
})
