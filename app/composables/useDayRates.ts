import type { CountryEntry, FeaturedRate } from '#shared/utils/catalog'

export interface DayRate {
	code: string
	rate: FeaturedRate
	isNext: boolean
	isPending: boolean
	/** `948,97 Bs`, or `null` without data. */
	value: string | null
	/** Versus the rate before. */
	change: RateChange | null
	/** Why the rate is not one of that day. */
	note: string
}

/** Every rate of a country on one day; none is asked for while `day` is `null`. */
export function useDayRates(country: CountryEntry, day: Ref<string | null>, now: Ref<number>, pairOf: (rate: FeaturedRate) => QuotePair) {
	const { rates, codeOf } = useRateChoices(country, pairOf)
	const { noteOf } = useDayNote(country)
	const today = computed(() => dayKey(now.value))
	const ranges = computed(() => (day.value && day.value <= today.value ? [{ from: day.value, to: day.value }] : []))
	// One request per rate: a source that fails only affects its own.
	const readings = rates.map(rate => ({ rate, ...useRateHistory(`day-${codeOf(rate)}`, country, ref(rate), ranges, now) }))

	return computed<DayRate[]>(() => {
		const chosen = day.value
		return chosen === null ? [] : readings.map(({ rate, rates: known, status }) => {
			const per = new Decimal(rate.per ?? 1)
			const found = chosen > today.value ? nextOn(pairOf(rate), chosen) : resultOn(known.value ?? [], chosen)
			const isNext = found?.isNext ?? false
			return {
				code: codeOf(rate),
				rate,
				isNext,
				isPending: !isNext && !known.value && status.value !== 'error',
				value: found ? `${formatRate(found.rate.times(per))} Bs` : null,
				change: found && changeOf(found, per),
				note: found ? noteOf(rate, found) : '',
			}
		})
	})
}
