// Fixed time zone so server and client render the same text (no hydration
// mismatch) and visitors abroad still see Caracas time, which is what the
// BCV publishes in. The text is assembled by hand because the Spanish
// patterns of `Intl` differ between Node and browsers.
const partsFormatter = new Intl.DateTimeFormat('en-US', {
	timeZone: 'America/Caracas',
	weekday: 'short',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
})

const WEEKDAYS: Record<string, string> = {
	Sun: 'domingo',
	Mon: 'lunes',
	Tue: 'martes',
	Wed: 'miércoles',
	Thu: 'jueves',
	Fri: 'viernes',
	Sat: 'sábado',
}

function partsOf(instant: number): Record<string, string> {
	return Object.fromEntries(partsFormatter.formatToParts(instant).map(part => [part.type, part.value]))
}

/** Epoch milliseconds of an API date, or `null` when missing or malformed. */
export function parseInstant(value: string | null | undefined): number | null {
	const instant = value ? Date.parse(value) : Number.NaN
	return Number.isNaN(instant) ? null : instant
}

/** Caracas day as `2026-12-28`, to compare dates. */
export function dayKey(instant: number): string {
	const { year, month, day } = partsOf(instant)
	return `${year}-${month}-${day}`
}

/** `lunes 28/12` */
export function formatDay(instant: number): string {
	const { weekday = '', day, month } = partsOf(instant)
	return `${WEEKDAYS[weekday]} ${day}/${month}`
}

/** `27/12 · 15:20` */
export function formatDayTime(instant: number): string {
	const { day, month, hour, minute } = partsOf(instant)
	return `${day}/${month} · ${hour}:${minute}`
}
