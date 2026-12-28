import type { ApiHistoryItem, HistoryReading } from '#shared/types/api'
import { dayKey } from '../../app/utils/dates'
import { addMonths, monthOf, type DayRange } from '../../shared/utils/days'

/**
 * Months of publication that can hold the rates of a range. The API filters by
 * publication, but a rate applies later: Friday's from Monday, or after a long
 * holiday. The month before also brings the rate already in force on `from`.
 */
export function publicationMonths({ from, to }: DayRange): DayRange[] {
	const months: DayRange[] = []
	const last = monthOf(to).from
	for (let month = addMonths(monthOf(from).from, -1); month <= last; month = addMonths(month, 1)) {
		months.push(monthOf(month))
	}
	return months
}

/**
 * The rates that apply from a day of the range, plus the two before. The last one
 * still applies on the first day until the hour at which its own rate starts; the
 * other says how much that one changed.
 */
export function selectRange(published: ApiHistoryItem[], { from, to }: DayRange): Pick<HistoryReading, 'previous' | 'items'> {
	const byDay = new Map<string, ApiHistoryItem>()
	// A correction of the same day replaces the first publication.
	for (const { published_at, valid_from, rate } of [...published].sort((a, b) => Date.parse(a.published_at) - Date.parse(b.published_at))) {
		byDay.set(dayKey(Date.parse(valid_from)), { published_at, valid_from, rate })
	}
	const days = [...byDay.keys()].sort()
	return {
		previous: days.filter(day => day < from).slice(-2).map(day => byDay.get(day)!),
		items: days.filter(day => day >= from && day <= to).map(day => byDay.get(day)!),
	}
}
