// What the calculator remembers on the device (`localStorage`). Anything can be
// in there: other versions, other sites on the same host, edits by hand.

import type { CountryEntry } from '#shared/utils/catalog'
import { MAX_EXPRESSION_LENGTH } from './expression-input'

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
	recents: string[]
}

export function defaultCalculatorState(country: CountryEntry): CalculatorState {
	return {
		expression: '',
		currency: country.baseCurrency,
		dollarProvider: country.providers.find(provider => provider.kind === 'official')?.slug ?? '',
		defaultCurrency: 'USD',
		recents: [],
	}
}

/** Reads a saved state, version 1 (without `version`) included. Invalid fields get their default. */
export function parseCalculatorState(raw: string | null, country: CountryEntry): CalculatorState {
	const defaults = defaultCalculatorState(country)
	let saved: Partial<Record<keyof CalculatorState, unknown>>
	try {
		saved = JSON.parse(raw ?? '{}') ?? {}
	}
	catch {
		return defaults
	}
	const isExpression = (value: unknown): value is string => typeof value === 'string' && value.length <= MAX_EXPRESSION_LENGTH
	const currencyOr = (value: unknown, fallback: string) => country.currencies.find(currency => currency.code === value)?.code ?? fallback
	return {
		expression: isExpression(saved.expression) ? saved.expression : defaults.expression,
		currency: currencyOr(saved.currency, defaults.currency),
		dollarProvider: country.providers.find(provider => provider.slug === saved.dollarProvider)?.slug ?? defaults.dollarProvider,
		defaultCurrency: currencyOr(saved.defaultCurrency, defaults.defaultCurrency),
		recents: Array.isArray(saved.recents) ? saved.recents.filter(isExpression).slice(0, MAX_RECENTS) : defaults.recents,
	}
}

export function serializeCalculatorState(state: CalculatorState): string {
	return JSON.stringify({ version: 2, ...state })
}
