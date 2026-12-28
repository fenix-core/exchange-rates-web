/** When a rate is in force, said the same way wherever it is shown. */
export function useValidity() {
	const { t } = useI18n()
	const { formatDay, formatDayTime } = useLocalDates()

	/** Official rates have a value date; the others, the time of the reading. */
	function validityOf(pair: QuotePair, period: Period, official: boolean): string {
		const quote = quoteFor(pair, period)
		if (!quote) {
			return ''
		}
		if (quote.startsAt === null) {
			return t('period.noDate')
		}
		if (period === 'next' && pair.next) {
			return t('period.nextOn', { day: formatDay(quote.startsAt) })
		}
		return official ? t('period.since', { day: formatDay(quote.startsAt) }) : formatDayTime(quote.startsAt)
	}

	/** For a single line: with the next period chosen, says when a rate has none. */
	function validityLine(pair: QuotePair, period: Period, official: boolean): string {
		return period === 'next' && !pair.next && pair.current ? t('period.noNextUsesToday') : validityOf(pair, period, official)
	}

	return { validityOf, validityLine }
}
