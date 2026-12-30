import type { AppLocale } from '#shared/utils/catalog'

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

const WEEKDAYS: Record<string, Record<AppLocale, string>> = {
	Sun: { es: 'domingo', en: 'Sunday' },
	Mon: { es: 'lunes', en: 'Monday' },
	Tue: { es: 'martes', en: 'Tuesday' },
	Wed: { es: 'miércoles', en: 'Wednesday' },
	Thu: { es: 'jueves', en: 'Thursday' },
	Fri: { es: 'viernes', en: 'Friday' },
	Sat: { es: 'sábado', en: 'Saturday' },
}
const ENGLISH_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** `28/12`, or `Dec 28`: in English, `28/12` could be read the other way round. */
function shortDate({ day, month }: Record<string, string>, locale: AppLocale): string {
	return locale === 'en' ? `${ENGLISH_MONTHS[Number(month) - 1]} ${Number(day)}` : `${day}/${month}`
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

/** `lunes 28/12`, `Monday, Dec 28` */
export function formatDay(instant: number, locale: AppLocale): string {
	const parts = partsOf(instant)
	return `${WEEKDAYS[parts.weekday!]![locale]}${locale === 'en' ? ',' : ''} ${shortDate(parts, locale)}`
}

/** `28/12`, `Dec 28`, from a day as `2026-12-28`. */
export function formatShortDay(day: string, locale: AppLocale): string {
	return shortDate({ month: day.slice(5, 7), day: day.slice(8) }, locale)
}

/** `lunes 28/12/2026`, `Monday, Dec 28, 2026`, from a day as `2026-12-28`. */
export function formatFullDay(day: string, locale: AppLocale): string {
	return `${formatDay(Date.parse(`${day}T12:00:00-04:00`), locale)}${locale === 'en' ? ', ' : '/'}${day.slice(0, 4)}`
}

/** For a date that starts a line: Spanish writes days and months in lowercase. */
export function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1)
}

/** `27/12 · 15:20`, `Dec 27 · 15:20` */
export function formatDayTime(instant: number, locale: AppLocale): string {
	const parts = partsOf(instant)
	return `${shortDate(parts, locale)} · ${parts.hour}:${parts.minute}`
}
