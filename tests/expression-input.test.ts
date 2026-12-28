import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { CalculatorError, evaluateExpression } from '../app/utils/calculator'
import { Decimal, formatMoney } from '../app/utils/decimal'
import { isIncomplete, pressKey, toGrammar, type ExpressionKey, type Operator } from '../app/utils/expression-input'

const { currencies } = COUNTRIES[0]!
const context = {
	baseCurrency: 'VES',
	defaultCurrency: 'USD',
	currencies,
	rates: { USD: new Decimal('948.97'), EUR: new Decimal('1015.76'), USDT: new Decimal('1106.67') },
}

const TWO_OPERATORS = /[+−×÷]\s*[+×÷]/

function keyOf(char: string): ExpressionKey {
	if (/\d/.test(char)) return { kind: 'digit', value: char }
	if ('+−×÷'.includes(char)) return { kind: 'operator', value: char as Operator }
	const kinds: Record<string, 'comma' | 'open' | 'close' | 'backspace' | 'clear'> = { ',': 'comma', '(': 'open', ')': 'close', '⌫': 'backspace', 'C': 'clear' }
	return kinds[char] ? { kind: kinds[char] } : { kind: 'currency', symbol: char }
}

/** `|` marks the cursor; without it, the end. */
function press(marked: string, ...keys: string[]) {
	const at = marked.indexOf('|')
	const text = marked.replace('|', '')
	const start = at < 0 ? text.length : at
	return keys.reduce((state, key) => {
		const { text, cursor } = pressKey(state, keyOf(key), currencies)
		return { text, start: cursor, end: cursor }
	}, { text, start, end: start })
}
const show = ({ text, start }: { text: string, start: number }) => `${text.slice(0, start)}|${text.slice(start)}`

describe('pressKey', () => {
	it.each([
		['1$ + 2$', '€', '1$ + 2€'],
		['1$ + 2', '€', '1$ + 2€'],
		['$1', '€', '€1'],
		['1$ + $2', '€', '1$ + €2'],
		['$', '€', '€'],
		['$1', '5', '$15'],
		['1$ + 2$', '5', '1$ + 25$'],
		['1$ +', '−', '1$ − '],
		['(5+3)$', '5', '(5+3)$ × 5'],
	])('spec table: %s and %s give %s', (before, key, after) => {
		expect(press(before, key).text).toBe(after)
	})

	it('edits the amount under the cursor, not the last one', () => {
		expect(press('1|$ + 2$', '€').text).toBe('1€ + 2$')
		expect(show(press('1|5$ + 2$', '0'))).toBe('10|5$ + 2$')
		expect(show(press('10$| + 2$', '5'))).toBe('105$| + 2$')
	})

	it('changes the currency of a whole bracket', () => {
		expect(press('(5 + 3)', '€').text).toBe('(5 + 3)€')
		expect(press('$(5 + 3)', '€').text).toBe('€(5 + 3)')
		expect(press('(5$ + 3)', '€').text).toBe('(5$ + 3)')
	})

	it('allows two decimals at most', () => {
		expect(press('', '1', ',', '5', '0', '0').text).toBe('1,50')
		expect(press('1|500', ',').text).toBe('1500')
		expect(press('', ',').text).toBe('0,')
	})

	it('keeps typing after a number with thousands', () => {
		expect(press('1.500', '0').text).toBe('15000')
	})

	it('deletes a whole currency or operator', () => {
		expect(press('100usdt', '⌫').text).toBe('100')
		expect(press('100$ + ', '⌫').text).toBe('100$')
		expect(press('100', '⌫').text).toBe('10')
	})

	it('replaces the selection', () => {
		expect(pressKey({ text: '100$ + 2$', start: 0, end: 4 }, keyOf('5'), currencies).text).toBe('5 + 2$')
	})

	it('does not close a bracket that was not opened', () => {
		expect(press('5$', ')').text).toBe('5$')
		expect(press('(5$', ')').text).toBe('(5$)')
	})

	it('stops at 200 characters', () => {
		expect(press('1'.repeat(200), '2').text).toBe('1'.repeat(200))
	})

	it('never builds two currencies in an amount nor two operators in a row (20,000 random sequences)', () => {
		let seed = 20261227
		const random = (max: number) => {
			seed = (seed * 1103515245 + 12345) % 2147483648
			return Math.floor(seed / 65536) % max
		}
		const keys = [...'0123456789', ...'0123', ',', ...'+−×÷', ...'+−×÷', '(', ')', '(', ')', '$', '€', '₮', 'Bs', '$', '€', '⌫']
		// Collected instead of asserted one by one: an `expect` per key is slow.
		const failures: string[] = []
		for (let sequence = 0; sequence < 20_000; sequence++) {
			let state = { text: '', start: 0, end: 0 }
			const typed: string[] = []
			for (let step = 0; step < 14; step++) {
				const key = keys[random(keys.length)]!
				typed.push(key)
				const before = state.text
				const { text, cursor } = pressKey(state, keyOf(key), currencies)
				// Now and then the visitor moves the cursor.
				const at = random(6) === 0 ? random(text.length + 1) : cursor
				state = { text, start: at, end: at }
				const report = (problem: string) => failures.push(`${typed.join(' ')} → ${text}: ${problem}`)
				if (cursor < 0 || cursor > text.length) {
					report('cursor out of range')
				}
				// Deleting a number in the middle may leave its operators side by side; typing may not.
				if (key !== '⌫' && !TWO_OPERATORS.test(before) && TWO_OPERATORS.test(text)) {
					report('two operators')
				}
				if (isIncomplete(text, currencies)) {
					continue
				}
				try {
					evaluateExpression(toGrammar(text), context)
				}
				catch (error) {
					if (!(error instanceof CalculatorError) || /dos monedas|no válido|desconocida/.test(error.message)) {
						report(String(error))
					}
				}
			}
		}
		expect(failures.slice(0, 5)).toEqual([])
		// About 2 s; the default limit of 5 s fails on a busy computer.
	}, 30_000)
})

describe('isIncomplete', () => {
	it.each(['100$ +', '(', '100$ + $', '$', '', '5 ×', '3 × (', '5,$'])('%s is still being written', (text) => {
		expect(isIncomplete(text, currencies)).toBe(true)
	})
	it.each(['100$', '(100$ + 5', '100 xyz', '100$ * 2€', '5usdt'])('%s is not', (text) => {
		expect(isIncomplete(text, currencies)).toBe(false)
	})
})

describe('spec table of totals', () => {
	it.each([
		['100$ + 3000bs − 5usdt', '92.363,65', '97,33', '90,93', '83,46'],
		['(100$ + 3000bs) ÷ 2', '48.948,50', '51,58', '48,19', '44,23'],
		['3 × 25$', '71.172,75', '75,00', '70,07', '64,31'],
		['5usdt − 100$', '−89.363,65', '−94,17', '−87,98', '−80,75'],
		['1.500,50 bs + 20€', '21.815,70', '22,99', '21,48', '19,71'],
		['1.500$', '1.423.455,00', '1.500,00', '1.401,37', '1.286,25'],
	])('%s', (text, ...expected) => {
		const { totals } = evaluateExpression(toGrammar(text), context)
		expect(['VES', 'USD', 'EUR', 'USDT'].map(code => formatMoney(totals[code]!))).toEqual(expected)
	})
})
