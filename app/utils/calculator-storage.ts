// What the calculator remembers on the device (`localStorage`). Anything can be
// in there: other versions, other sites on the same host, edits by hand.

import type { CountryEntry } from '#shared/utils/catalog'
import { MAX_EXPRESSION_LENGTH } from './expression-input'
import { DEFAULT_NUMBER_FORMAT, type NumberFormat } from './number-format'

export const CALCULATOR_STORAGE_KEY = 'calculator:last'
export const MAX_RECENTS = 20

export interface CalculatorState {
	expression: string
	/** Currency of the total. */
	currency: string
	/** Provider that gives the dollar rate. */
	dollarProvider: string
	/** Currency of numbers written without one. */
	defaultCurrency: string
	/** How amounts are shown and typed. Expressions are always saved with a decimal comma. */
	format: NumberFormat
	recents: string[]
	/** Whether the total in the other currencies is unfolded. `null` until chosen: the screen width decides. */
	showsOthers: boolean | null
	/** On touch screens, whether the field opens the keyboard of the device. */
	systemKeyboard: boolean
}

export function defaultCalculatorState(country: CountryEntry): CalculatorState {
	return {
		expression: '',
		currency: country.baseCurrency,
		dollarProvider: country.providers.find(provider => provider.kind === 'official')?.slug ?? '',
		defaultCurrency: 'USD',
		format: { ...DEFAULT_NUMBER_FORMAT },
		recents: [],
		showsOthers: null,
		systemKeyboard: false,
	}
}

/** Reads a saved state, version 1 (without `version`) included. Invalid fields get their default. */
export function parseCalculatorState(raw: string | null, country: CountryEntry): CalculatorState {
	const defaults = defaultCalculatorState(country)
	let saved: Partial<Record<keyof CalculatorState | 'version', unknown>>
	try {
		saved = JSON.parse(raw ?? '{}') ?? {}
	}
	catch {
		return defaults
	}
	const format = saved.format as Partial<Record<keyof NumberFormat, unknown>> | null | undefined
	const isExpression = (value: unknown): value is string => typeof value === 'string' && value.length <= MAX_EXPRESSION_LENGTH
	const currencyOr = (value: unknown, fallback: string) => country.currencies.find(currency => currency.code === value)?.code ?? fallback
	return {
		expression: isExpression(saved.expression) ? saved.expression : defaults.expression,
		currency: currencyOr(saved.currency, defaults.currency),
		dollarProvider: country.providers.find(provider => provider.slug === saved.dollarProvider && provider.kind !== 'cross')?.slug ?? defaults.dollarProvider,
		defaultCurrency: currencyOr(saved.defaultCurrency, defaults.defaultCurrency),
		format: { separator: format?.separator === 'point' ? 'point' : 'comma', decimals: format?.decimals === 4 ? 4 : 2 },
		recents: Array.isArray(saved.recents) ? saved.recents.filter(isExpression).slice(0, MAX_RECENTS) : defaults.recents,
		// Version 2 saved `false` without anyone choosing it, also on wide screens.
		showsOthers: saved.showsOthers === true || (saved.showsOthers === false && saved.version === 3 ? false : null),
		systemKeyboard: saved.systemKeyboard === true,
	}
}

export function serializeCalculatorState(state: CalculatorState): string {
	return JSON.stringify({ version: 3, ...state })
}
