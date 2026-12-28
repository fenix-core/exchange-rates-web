// Keypad of the calculator: takes the text, the selection and a key, and
// returns the new text and cursor. Pure and free of Vue and the DOM: the mobile
// app ports this file with its tests.
//
// Keys act on the amount under the cursor, so no sequence of keys can leave two
// currencies in one amount or two operators in a row. Pasted text is not
// corrected: the grammar validates it (`calculator.ts`).

import type { CurrencyEntry } from '#shared/utils/catalog'

export const MAX_EXPRESSION_LENGTH = 200

export type Operator = '+' | '−' | '×' | '÷'
export type ExpressionKey =
	| { kind: 'digit', value: string }
	| { kind: 'operator', value: Operator }
	| { kind: 'currency', symbol: string }
	| { kind: 'comma' | 'open' | 'close' | 'backspace' | 'clear' }

export interface ExpressionInput {
	text: string
	start: number
	end: number
}

export interface ExpressionOutput {
	text: string
	cursor: number
}

interface Amount {
	start: number
	end: number
	text: string
	digits: string
	digitsStart: number
	digitsEnd: number
}

const BOUNDARY = /[+\-−×÷*/()]/
const OPERATOR = /[+\-−×÷*/]/

/** The run between operators and brackets that holds the cursor. */
function amountAt(text: string, position: number): Amount {
	let start = position
	let end = position
	while (start > 0 && !BOUNDARY.test(text[start - 1]!)) start--
	while (end < text.length && !BOUNDARY.test(text[end]!)) end++
	while (start < end && text[start] === ' ') start++
	while (end > start && text[end - 1] === ' ') end--
	const run = text.slice(start, end)
	const match = /,?\d[\d.,]*/.exec(run)
	const digits = match?.[0] ?? ''
	const digitsStart = match ? start + match.index : end
	return { start, end, text: run, digits, digitsStart, digitsEnd: digitsStart + digits.length }
}

function replace(text: string, start: number, end: number, insert: string, cursor = start + insert.length): ExpressionOutput {
	return { text: text.slice(0, start) + insert + text.slice(end), cursor }
}

/** Length of what one Backspace removes: a whole currency or operator, else a character. */
function backspaceLength(before: string, currencies: CurrencyEntry[]): number {
	const names = currencies
		.flatMap(currency => [...currency.aliases, currency.code.toLowerCase(), currency.symbol.toLowerCase()])
		.sort((left, right) => right.length - left.length)
	const lower = before.toLowerCase()
	const unit = names.find(name => lower.endsWith(name))
	return unit?.length ?? /\s*[+\-−×÷*/]\s*$/.exec(before)?.[0].length ?? 1
}

function pressCurrency(text: string, position: number, symbol: string, amount: Amount): ExpressionOutput {
	const before = text.slice(0, amount.text ? amount.start : position).trimEnd()
	if (!amount.text && before.endsWith(')')) {
		// The currency belongs to the whole bracket: change the one before it, if any.
		let open = before.length - 1
		for (let depth = 0; open >= 0; open--) {
			if (before[open] === ')') depth++
			if (before[open] === '(' && --depth === 0) break
		}
		if (/[^\d\s.,+\-−×÷*/()]/.test(before.slice(Math.max(open, 0)))) {
			// Its amounts already have currencies.
			return { text, cursor: position }
		}
		const head = before.slice(0, Math.max(open, 0)).trimEnd()
		const prefix = amountAt(head, head.length)
		if (prefix.text && prefix.end === head.length) {
			return replace(text, prefix.start, prefix.end, symbol, position - prefix.text.length + symbol.length)
		}
		return replace(text, before.length, position, symbol)
	}
	if (!amount.digits) {
		return amount.text ? replace(text, amount.start, amount.end, symbol) : replace(text, position, position, symbol)
	}
	// The symbol stays on the side where it was; without one, it goes after.
	const isPrefixed = text.slice(amount.start, amount.digitsStart).trim() !== ''
	const digits = amount.digits.replace(/[.,]$/, '')
	return replace(text, amount.start, amount.end, isPrefixed ? symbol + digits : digits + symbol)
}

function pressDigit(text: string, position: number, key: string, amount: Amount): ExpressionOutput {
	if (!amount.digits) {
		const at = amount.text ? amount.end : position
		// Right after a bracket a number can only multiply it.
		const isAfterBracket = text.slice(0, amount.text ? amount.start : position).trimEnd().endsWith(')')
		return replace(text, at, at, `${isAfterBracket ? ' × ' : ''}${key === ',' ? '0,' : key}`)
	}
	if (key === ',' && amount.digits.includes(',')) {
		return { text, cursor: position }
	}
	const offset = Math.min(Math.max(position, amount.digitsStart), amount.digitsEnd) - amount.digitsStart
	// `1.500` followed by a digit is 15000, not `1.5000`.
	const isGrouped = /^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d*)?$/.test(amount.digits)
	const digits = isGrouped ? amount.digits.replaceAll('.', '') : amount.digits
	const index = isGrouped ? offset - (amount.digits.slice(0, offset).match(/\./g)?.length ?? 0) : offset
	const comma = digits.indexOf(',')
	// Three decimals would read as thousands: `1,500` is one thousand five hundred.
	if (key !== ',' && comma >= 0 && index > comma && digits.length - comma > 2) {
		return { text, cursor: position }
	}
	// A comma goes in only where it leaves two decimals at most, for the same reason.
	if (key === ',' && digits.length - index > 2) {
		return { text, cursor: position }
	}
	const inserted = key === ',' && index === 0 ? '0,' : key
	const next = digits.slice(0, index) + inserted + digits.slice(index)
	const cursor = position >= amount.digitsEnd
		? position - amount.digits.length + next.length
		: amount.digitsStart + index + inserted.length
	return replace(text, amount.digitsStart, amount.digitsEnd, next, cursor)
}

function pressOperator(text: string, position: number, operator: Operator, amount: Amount): ExpressionOutput {
	const unchanged = { text, cursor: position }
	const at = !amount.text
		? position
		: position <= amount.start && text.slice(0, amount.start).trim() ? amount.start : amount.end
	const left = text.slice(0, at).trimEnd()
	const right = text.slice(at).trimStart()
	const last = left.at(-1)
	const join = (head: string, tail: string) => ({ text: `${head} ${operator} ${tail}`, cursor: head.length + 3 })

	if (!last || last === '(') {
		// Only a sign can start an expression.
		if (operator !== '−' || OPERATOR.test(right[0] ?? '')) {
			return unchanged
		}
		return { text: `${left}−${right}`, cursor: left.length + 1 }
	}
	if (OPERATOR.test(last)) {
		const head = left.slice(0, -1).trimEnd()
		if (!head || head.endsWith('(')) {
			return operator === '−' ? unchanged : { text: head + right, cursor: head.length }
		}
		return join(head, right)
	}
	return join(left, OPERATOR.test(right[0] ?? '') ? right.slice(1).trimStart() : right)
}

export function pressKey(input: ExpressionInput, key: ExpressionKey, currencies: CurrencyEntry[]): ExpressionOutput {
	const text = input.text.slice(0, input.start) + input.text.slice(input.end)
	const position = input.start
	const hadSelection = input.start !== input.end
	const amount = amountAt(text, position)
	const result = press()
	return result.text.length > MAX_EXPRESSION_LENGTH ? { text: input.text, cursor: input.end } : result

	function press(): ExpressionOutput {
		switch (key.kind) {
			case 'clear':
				return { text: '', cursor: 0 }
			case 'backspace': {
				if (hadSelection || position === 0) {
					return { text, cursor: position }
				}
				const start = position - backspaceLength(text.slice(0, position), currencies)
				return replace(text, start, position, '')
			}
			case 'currency':
				return pressCurrency(text, position, key.symbol, amount)
			case 'digit':
				return pressDigit(text, position, key.value, amount)
			case 'comma':
				return pressDigit(text, position, ',', amount)
			case 'operator':
				return pressOperator(text, position, key.value, amount)
			case 'open': {
				const at = amount.text ? amount.end : position
				const needsOperator = amount.text !== '' || text.slice(0, position).trimEnd().endsWith(')')
				return replace(text, at, at, needsOperator ? ' × (' : '(')
			}
			case 'close': {
				const at = amount.text ? amount.end : position
				const before = text.slice(0, at)
				const isOpen = before.split('(').length > before.split(')').length
				return isOpen && (amount.text || before.trimEnd().endsWith(')')) ? replace(text, at, at, ')') : { text, cursor: position }
			}
		}
	}
}

/**
 * What was written, as the grammar reads it: `−,5$` → `-0,5$`. The comma is the
 * decimal separator, so `1,500` is one and a half: a fourth decimal keeps the
 * grammar from taking it for thousands.
 */
export function toGrammar(text: string): string {
	return text
		.replaceAll('−', '-')
		.replace(/(^|[^\d.,]),(?=\d)/g, '$10,')
		.replace(/(?<![\d.,])(\d+,\d{3})(?!\d|[.,]\d)/g, '$10')
}

/** Still being written (`100$ +`, `(`, `5 × $`, `5,$`): not an error yet. */
export function isIncomplete(text: string, currencies: CurrencyEntry[]): boolean {
	if (/,(?!\d)/.test(text)) {
		return true
	}
	const symbols = currencies.map(currency => currency.symbol)
	const last = symbols.reduce((rest, symbol) => (rest.endsWith(symbol) ? rest.slice(0, -symbol.length).trimEnd() : rest), text.trim())
	return last === '' || /[+\-−×÷*/(]$/.test(last)
}
