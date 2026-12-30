// What the history page shows, as the query of its address. The names are the
// same in both languages: the language switch keeps them.

import { isDay, isRangeAllowed, type DayRange } from '../../shared/utils/days'
import type { Grouping } from './history-series'
import type { QuickRange } from './rate-history'

export const MAX_SERIES = 4
export const DEFAULT_QUICK_RANGE = 'last30' satisfies QuickRange

const RANGE_NAMES: Record<QuickRange, string> = { last7: '7d', last30: '30d', last90: '90d', thisWeek: 'semana', previousWeek: 'semana-anterior', thisMonth: 'mes', previousMonth: 'mes-anterior' }
const GROUPING_NAMES: Record<Grouping, string> = { day: 'dia', week: 'semana', month: 'mes' }

export interface HistoryView {
	/** Codes of the rates, one to `MAX_SERIES`. */
	codes: string[]
	/** A shortcut moves with the calendar; chosen days do not. */
	range: QuickRange | DayRange
	grouping: Grouping
}

function keyFor<T extends string>(names: Record<T, string>, value: unknown): T | undefined {
	return (Object.keys(names) as T[]).find(key => names[key] === value)
}

/**
 * Codes after adding or removing one. Only rates of a similar size share the
 * axis: the others are shown alone, or their line and the rest would be flat.
 */
export function toggleCode(codes: string[], code: string, comparable: string[]): string[] {
	if (codes.includes(code)) {
		return codes.length > 1 ? codes.filter(entry => entry !== code) : codes
	}
	if (!comparable.includes(code)) {
		return [code]
	}
	const kept = codes.filter(entry => comparable.includes(entry))
	return kept.length < MAX_SERIES ? comparable.filter(entry => entry === code || kept.includes(entry)) : codes
}

/** The parts that make no sense are replaced by the default ones. */
export function parseHistoryView(query: Record<string, unknown>, today: string, known: string[], comparable: string[], defaults: string[]): HistoryView {
	const asked = typeof query.monedas === 'string' ? query.monedas.split(',').filter(code => known.includes(code)) : []
	const codes = [...new Set(asked)].reduce<string[]>((chosen, code) => toggleCode(chosen, code, comparable), [])
	const range = { from: String(query.desde), to: String(query.hasta) }
	const isRange = isDay(range.from) && isDay(range.to) && isRangeAllowed(range, today)
	return {
		codes: codes.length ? codes : defaults,
		range: isRange ? range : keyFor(RANGE_NAMES, query.rango) ?? DEFAULT_QUICK_RANGE,
		grouping: keyFor(GROUPING_NAMES, query.grupo) ?? 'day',
	}
}

export function historyViewQuery({ codes, range, grouping }: HistoryView): Record<string, string> {
	return {
		monedas: codes.join(','),
		...(typeof range === 'string' ? { rango: RANGE_NAMES[range] } : { desde: range.from, hasta: range.to }),
		...(grouping === 'day' ? {} : { grupo: GROUPING_NAMES[grouping] }),
	}
}
