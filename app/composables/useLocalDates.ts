/** The dates of `dates.ts` in the language of the page. */
export function useLocalDates() {
	const { locale } = useI18n()
	return {
		formatDay: (instant: number) => formatDay(instant, locale.value),
		formatFullDay: (day: string) => formatFullDay(day, locale.value),
		formatShortDay: (day: string) => formatShortDay(day, locale.value),
		formatDayTime: (instant: number) => formatDayTime(instant, locale.value),
	}
}
