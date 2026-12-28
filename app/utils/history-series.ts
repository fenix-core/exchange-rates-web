// Points and figures of the history page. Pure and free of Vue: the mobile app
// ports this file with its tests.

import { addDays, type DayRange } from '../../shared/utils/days'
import { compareRates } from './comparison'
import type { DatedRate } from './rate-history'
import type { RateChange } from './validity'

export type Grouping = 'day' | 'week' | 'month'

export interface HistoryPoint extends DatedRate {
	/** Versus the point before, also when that one is out of the range. */
	change: RateChange | null
}

export interface HistorySummary {
	change: RateChange
	lowest: DatedRate
	highest: DatedRate
}

/** Weeks start on Monday, also when they cross a year. */
function groupOf(day: string, grouping: Grouping): string {
	if (grouping === 'day') {
		return day
	}
	return grouping === 'month' ? day.slice(0, 7) : addDays(day, -((new Date(day).getUTCDay() + 6) % 7))
}

/** Rates that start within the range. A week or a month is its last one. */
export function historyPoints(rates: DatedRate[], { from, to }: DayRange, grouping: Grouping): HistoryPoint[] {
	const groups = new Map<string, DatedRate>()
	for (const rate of rates.filter(({ day }) => day >= from && day <= to)) {
		groups.set(groupOf(rate.day, grouping), rate)
	}
	let before = rates.findLast(({ day }) => day < from)
	return [...groups.values()].map(({ day, rate }) => {
		const change = before ? compareRates(before.rate, rate) : null
		before = { day, rate }
		return { day, rate, change }
	})
}

/** From the first to the last point. `null` with fewer than two. */
export function summarize(points: DatedRate[]): HistorySummary | null {
	const [first] = points
	const last = points.at(-1)
	if (!first || !last || first === last) {
		return null
	}
	return {
		change: compareRates(first.rate, last.rate),
		lowest: points.reduce((lowest, point) => (point.rate.lt(lowest.rate) ? point : lowest)),
		highest: points.reduce((highest, point) => (point.rate.gt(highest.rate) ? point : highest)),
	}
}

/** First day with data, when the range starts before it. */
export function missingUntil(rates: DatedRate[], { from }: DayRange): string | null {
	const first = rates[0]?.day
	return first && first > from ? first : null
}
