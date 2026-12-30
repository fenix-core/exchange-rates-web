import type { CountryEntry, FeaturedRate } from '#shared/utils/catalog'

/** Says why the rate shown for a day is not one of that day. */
export function useDayNote(country: CountryEntry) {
	const { t } = useI18n()
	const { formatFullDay, formatShortDay } = useLocalDates()

	function noteOf(rate: FeaturedRate, { since, isNext }: Pick<DayResult, 'since' | 'isNext'>, isShort = false): string {
		if (isNext) {
			return t('period.next')
		}
		if (!since) {
			return ''
		}
		// The others are readings of the moment: they do not stay in force.
		const kind = country.providers.find(provider => provider.slug === rate.provider)?.kind
		return t(hasValueDate(kind) ? 'dates.inForce' : 'dates.lastReading', { day: isShort ? formatShortDay(since) : formatFullDay(since) })
	}

	return { noteOf }
}
