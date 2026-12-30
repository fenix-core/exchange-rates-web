// Calendar days as text (`2026-12-28`), so they compare and sort as they are.
// The day of an instant in Caracas comes from `dayKey` (`app/utils/dates.ts`).

export interface DayRange {
	from: string
	to: string
}

/** Widest range that can be asked for. Any past period is valid. */
export const MAX_RANGE_MONTHS = 3

const toText = (instant: number) => new Date(instant).toISOString().slice(0, 10)

/** Whether it is a day that exists: `2026-02-30` is not. */
export function isDay(value: unknown): value is string {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
		return false
	}
	const instant = Date.parse(value)
	return !Number.isNaN(instant) && toText(instant) === value
}

export function addDays(day: string, count: number): string {
	return toText(Date.parse(day) + count * 86_400_000)
}

/** Same day of another month, or its last one when it does not exist: 30/11 + 3 → 28/02. */
export function addMonths(day: string, count: number): string {
	const [year, month, date] = day.split('-').map(Number) as [number, number, number]
	const lastDay = new Date(Date.UTC(year, month + count, 0)).getUTCDate()
	return toText(Date.UTC(year, month - 1 + count, Math.min(date, lastDay)))
}

/** First and last day of the month of `day`. */
export function monthOf(day: string): DayRange {
	const from = `${day.slice(0, 7)}-01`
	return { from, to: addDays(addMonths(from, 1), -1) }
}

/** Monday and Sunday of the week of `day`. */
export function weekOf(day: string): DayRange {
	const from = addDays(day, -((new Date(day).getUTCDay() + 6) % 7))
	return { from, to: addDays(from, 6) }
}

export function isRangeAllowed({ from, to }: DayRange, today: string): boolean {
	return from <= to && to <= today && to <= addMonths(from, MAX_RANGE_MONTHS)
}
