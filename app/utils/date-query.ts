// What is asked for in "Consultar fecha", as the query of its address. The names
// are the same in both languages: the language switch keeps them.

import { isDay, isRangeAllowed, type DayRange } from '../../shared/utils/days'

export type DateMode = 'day' | 'days' | 'range'

export const MAX_DAYS = 10

export interface DateSelection {
	mode: DateMode
	/** One in `day`, up to `MAX_DAYS` in `days`. Oldest first. */
	days: string[]
	range: DayRange
}

type Query = Record<string, unknown>

/** The parts that make no sense are replaced by the default ones. */
export function parseSelection(query: Query, today: string, defaultRange: DayRange): DateSelection {
	const range = { from: String(query.desde), to: String(query.hasta) }
	if (isDay(range.from) && isDay(range.to) && isRangeAllowed(range, today)) {
		return { mode: 'range', days: [today], range }
	}
	const days = [...new Set(typeof query.fechas === 'string' ? query.fechas.split(',').filter(isDay) : [])].slice(0, MAX_DAYS).sort()
	if (days.length) {
		return { mode: 'days', days, range: defaultRange }
	}
	return { mode: 'day', days: [isDay(query.fecha) ? query.fecha : today], range: defaultRange }
}

export function selectionQuery({ mode, days, range }: DateSelection): Record<string, string> {
	if (mode === 'range') {
		return { desde: range.from, hasta: range.to }
	}
	if (!days.length) {
		return {}
	}
	return mode === 'days' ? { fechas: days.join(',') } : { fecha: days[0]! }
}
