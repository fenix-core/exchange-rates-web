// Mixed-currency calculator: `100$ + 1000Bs` → totals in every currency.
//
// Grammar (recursive descent):
//   expression := term (('+' | '-') term)*
//   term       := unary (('*' | 'x' | '×' | '/' | '÷') unary)*
//   unary      := ('+' | '-') unary | primary
//   primary    := unit? (number | '(' expression ')') unit?
//
// Values are either money (stored in the base currency, e.g. VES) or plain
// scalars. Money ± money, money × scalar and money ÷ scalar give money;
// money ÷ money gives a scalar ratio; money × money is rejected. A bare number
// that ends up added to money, or as the final result, is read in the
// caller's default currency (so `100 + 1000bs` means `100$ + 1000bs`).

import type { CurrencyEntry } from '#shared/utils/catalog'
import { Decimal, formatAmount } from './decimal'

export type CalculatorErrorCode =
	| 'invalidNumber' | 'unknownCurrency' | 'invalidCharacter' | 'empty' | 'malformed' | 'unclosedParenthesis' | 'numberExpected'
	| 'twoCurrencies' | 'alreadyMoney' | 'moneyTimesMoney' | 'divisionByZero' | 'numberByMoney' | 'missingRate'

/** The message is in Spanish; `code` and `detail` give it in the language of the page. */
export class CalculatorError extends Error {
	constructor(message: string, readonly code: CalculatorErrorCode, readonly detail = '') {
		super(message)
	}
}

export interface CalculatorContext {
	baseCurrency: string
	defaultCurrency: string
	currencies: CurrencyEntry[]
	/** Base-currency units per one unit of each currency (VES per USD…). */
	rates: Record<string, Decimal>
}

export interface CalculatorResult {
	/** Total expressed in the base currency. */
	totalBase: Decimal
	/** The total converted to each currency that has a rate (base included). */
	totals: Record<string, Decimal>
	/** Currencies written in the expression, in order of appearance. */
	usedCurrencies: string[]
	/** Expression re-printed with parsed numbers, to confirm the reading. */
	interpretation: string
}

type Token =
	| { kind: 'number', value: Decimal, text: string }
	| { kind: 'unit', currency: string }
	| { kind: 'operator', value: '+' | '-' | '*' | '/' }
	| { kind: 'paren', value: '(' | ')' }

interface Value {
	amount: Decimal
	isMoney: boolean
}

const MULTIPLY = new Set(['*', 'x', '×'])
const DIVIDE = new Set(['/', '÷'])
const WORD = /^(?:us\$|[a-záéíóúñ]+\.?)/i

/**
 * Accepts both `1.234,56` and `1,234.56`. With a single separator kind,
 * repeated separators or exactly three trailing digits mean thousands
 * (`1.000` → 1000, `1,5` → 1.5).
 */
export function parseLocaleNumber(text: string): Decimal {
	const lastDot = text.lastIndexOf('.')
	const lastComma = text.lastIndexOf(',')
	let normalized: string

	if (lastDot >= 0 && lastComma >= 0) {
		const decimalSeparator = lastDot > lastComma ? '.' : ','
		const thousandsSeparator = decimalSeparator === '.' ? ',' : '.'
		normalized = text.split(thousandsSeparator).join('').replace(decimalSeparator, '.')
	}
	else if (lastDot >= 0 || lastComma >= 0) {
		const separator = lastDot >= 0 ? '.' : ','
		const parts = text.split(separator)
		const integerPart = parts[0] ?? ''
		const looksLikeThousands = parts.length > 2
			|| (parts[1]?.length === 3 && integerPart.length > 0 && integerPart.length <= 3 && integerPart !== '0')
		normalized = looksLikeThousands ? parts.join('') : `${integerPart || '0'}.${parts[1] ?? ''}`
	}
	else {
		normalized = text
	}

	if (!/^\d+(?:\.\d+)?$/.test(normalized) && !/^\d+\.$/.test(normalized)) {
		throw new CalculatorError(`Número inválido: «${text}»`, 'invalidNumber', text)
	}
	return new Decimal(normalized.endsWith('.') ? normalized.slice(0, -1) : normalized)
}

function buildAliasIndex(currencies: CurrencyEntry[]): Map<string, string> {
	const index = new Map<string, string>()
	for (const currency of currencies) {
		index.set(currency.code.toLowerCase(), currency.code)
		index.set(currency.symbol.toLowerCase(), currency.code)
		for (const alias of currency.aliases) {
			index.set(alias.toLowerCase(), currency.code)
		}
	}
	return index
}

export function tokenize(expression: string, currencies: CurrencyEntry[]): Token[] {
	const aliases = buildAliasIndex(currencies)
	const tokens: Token[] = []
	let position = 0

	while (position < expression.length) {
		const rest = expression.slice(position)
		const char = rest[0]!

		if (/\s/.test(char)) {
			position++
			continue
		}

		const numberMatch = /^\d[\d.,]*/.exec(rest)
		if (numberMatch) {
			// A trailing separator belongs to the sentence, not the number (`100.`).
			const text = numberMatch[0].replace(/[.,]$/, '')
			tokens.push({ kind: 'number', value: parseLocaleNumber(text), text })
			position += text.length
			continue
		}

		if (char === '+' || char === '-') {
			tokens.push({ kind: 'operator', value: char })
			position++
			continue
		}
		if (MULTIPLY.has(char) && !(char === 'x' && /^x[a-z]/i.test(rest))) {
			tokens.push({ kind: 'operator', value: '*' })
			position++
			continue
		}
		if (DIVIDE.has(char)) {
			tokens.push({ kind: 'operator', value: '/' })
			position++
			continue
		}
		if (char === '(' || char === ')') {
			tokens.push({ kind: 'paren', value: char })
			position++
			continue
		}

		const symbolCurrency = aliases.get(char.toLowerCase())
		if (symbolCurrency && !/[a-z]/i.test(char)) {
			tokens.push({ kind: 'unit', currency: symbolCurrency })
			position++
			continue
		}

		const wordMatch = WORD.exec(rest)
		if (wordMatch) {
			let word = wordMatch[0].toLowerCase()
			let currency = aliases.get(word)
			// `bs.` is an alias, but in `100bs.5` the dot is not part of the unit.
			if (!currency && word.endsWith('.')) {
				word = word.slice(0, -1)
				currency = aliases.get(word)
			}
			if (!currency) {
				throw new CalculatorError(`Moneda desconocida: «${wordMatch[0]}»`, 'unknownCurrency', wordMatch[0])
			}
			tokens.push({ kind: 'unit', currency })
			position += word.length
			continue
		}

		throw new CalculatorError(`Carácter no válido: «${char}»`, 'invalidCharacter', char)
	}

	return tokens
}

class Parser {
	private index = 0
	readonly usedCurrencies: string[] = []
	readonly pieces: string[] = []

	constructor(
		private readonly tokens: Token[],
		private readonly context: CalculatorContext,
	) {}

	parse(): Value {
		if (this.tokens.length === 0) {
			throw new CalculatorError('Escribe una operación, por ejemplo: 100$ + 1000Bs', 'empty')
		}
		const value = this.expression()
		if (this.index < this.tokens.length) {
			throw new CalculatorError('Operación incompleta o mal formada', 'malformed')
		}
		return value
	}

	private peek(): Token | undefined {
		return this.tokens[this.index]
	}

	private expression(): Value {
		let left = this.term()
		for (let token = this.peek(); token?.kind === 'operator' && (token.value === '+' || token.value === '-'); token = this.peek()) {
			this.index++
			this.pieces.push(` ${token.value} `)
			const right = this.term()
			left = this.addOrSubtract(left, right, token.value)
		}
		return left
	}

	private term(): Value {
		let left = this.unary()
		for (let token = this.peek(); token?.kind === 'operator' && (token.value === '*' || token.value === '/'); token = this.peek()) {
			this.index++
			this.pieces.push(token.value === '*' ? ' × ' : ' ÷ ')
			const right = this.unary()
			left = token.value === '*' ? this.multiply(left, right) : this.divide(left, right)
		}
		return left
	}

	private unary(): Value {
		const token = this.peek()
		if (token?.kind === 'operator' && (token.value === '+' || token.value === '-')) {
			this.index++
			this.pieces.push(token.value)
			const operand = this.unary()
			return token.value === '-' ? { ...operand, amount: operand.amount.negated() } : operand
		}
		return this.primary()
	}

	private primary(): Value {
		let prefixUnit: string | undefined
		let token = this.peek()
		if (token?.kind === 'unit') {
			prefixUnit = token.currency
			this.index++
			token = this.peek()
		}

		let value: Value
		let shown: string
		if (token?.kind === 'number') {
			this.index++
			value = { amount: token.value, isMoney: false }
			shown = formatAmount(token.value, Math.max(0, Math.min(token.value.decimalPlaces(), 8)))
			this.pieces.push(shown)
		}
		else if (token?.kind === 'paren' && token.value === '(') {
			this.index++
			this.pieces.push('(')
			value = this.expression()
			const closing = this.peek()
			if (closing?.kind !== 'paren' || closing.value !== ')') {
				throw new CalculatorError('Falta cerrar un paréntesis', 'unclosedParenthesis')
			}
			this.index++
			this.pieces.push(')')
		}
		else {
			throw new CalculatorError('Se esperaba un número', 'numberExpected')
		}

		let suffixUnit: string | undefined
		const next = this.peek()
		if (next?.kind === 'unit') {
			suffixUnit = next.currency
			this.index++
		}
		if (prefixUnit && suffixUnit && prefixUnit !== suffixUnit) {
			throw new CalculatorError('Un monto no puede tener dos monedas distintas', 'twoCurrencies')
		}

		const currency = prefixUnit ?? suffixUnit
		if (!currency) {
			return value
		}
		if (value.isMoney) {
			throw new CalculatorError('Ese grupo ya tiene moneda; no se le puede asignar otra', 'alreadyMoney')
		}
		this.pieces.push(` ${this.symbolOf(currency)}`)
		return { amount: value.amount.times(this.rateOf(currency)), isMoney: true }
	}

	private addOrSubtract(left: Value, right: Value, operator: '+' | '-'): Value {
		if (left.isMoney !== right.isMoney) {
			left = this.asMoney(left)
			right = this.asMoney(right)
		}
		const amount = operator === '+' ? left.amount.plus(right.amount) : left.amount.minus(right.amount)
		return { amount, isMoney: left.isMoney }
	}

	private multiply(left: Value, right: Value): Value {
		if (left.isMoney && right.isMoney) {
			throw new CalculatorError('No se pueden multiplicar dos montos con moneda', 'moneyTimesMoney')
		}
		return { amount: left.amount.times(right.amount), isMoney: left.isMoney || right.isMoney }
	}

	private divide(left: Value, right: Value): Value {
		if (right.amount.isZero()) {
			throw new CalculatorError('División entre cero', 'divisionByZero')
		}
		if (!left.isMoney && right.isMoney) {
			throw new CalculatorError('No se puede dividir un número entre un monto con moneda', 'numberByMoney')
		}
		// money ÷ money is a plain ratio; money ÷ number stays money.
		return { amount: left.amount.dividedBy(right.amount), isMoney: left.isMoney && !right.isMoney }
	}

	asMoney(value: Value): Value {
		if (value.isMoney) {
			return value
		}
		return { amount: value.amount.times(this.rateOf(this.context.defaultCurrency)), isMoney: true }
	}

	private rateOf(currency: string): Decimal {
		if (!this.usedCurrencies.includes(currency)) {
			this.usedCurrencies.push(currency)
		}
		if (currency === this.context.baseCurrency) {
			return new Decimal(1)
		}
		const rate = this.context.rates[currency]
		if (!rate || rate.isZero()) {
			throw new CalculatorError(`No hay tasa disponible para ${currency}`, 'missingRate', currency)
		}
		return rate
	}

	private symbolOf(currency: string): string {
		return this.context.currencies.find(entry => entry.code === currency)?.symbol ?? currency
	}
}

export function evaluateExpression(expression: string, context: CalculatorContext): CalculatorResult {
	const parser = new Parser(tokenize(expression, context.currencies), context)
	const totalBase = parser.asMoney(parser.parse()).amount

	const totals: Record<string, Decimal> = { [context.baseCurrency]: totalBase }
	for (const [currency, rate] of Object.entries(context.rates)) {
		if (!rate.isZero()) {
			totals[currency] = totalBase.dividedBy(rate)
		}
	}

	return {
		totalBase,
		totals,
		usedCurrencies: parser.usedCurrencies,
		interpretation: parser.pieces.join('').replace(/\s+/g, ' ').trim(),
	}
}
