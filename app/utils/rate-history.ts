// Which rate applied on a day. Pure and free of Vue: the mobile app ports this
// file with its tests. The current time is always a parameter.

import type { HistoryReading } from '#shared/types/api'
import { addDays, addMonths, monthOf, weekOf, type DayRange } from '../../shared/utils/days'
import { dayKey, parseInstant } from './dates'
import { toDecimal, type Decimal } from './decimal'
import { compareRates } from './comparison'
import type { Quote, QuotePair, RateChange } from './validity'

export interface DatedRate {
	/** Caracas day from which it applies. */
	day: string
	rate: Decimal
}

/** A day that was asked for, with the rate that applied. */
export interface DayResult extends DatedRate {
	/** Day of the rate, when it is an earlier one: nothing was published for `day`. */
	since: string | null
	/** The rate before it, to compare. `null` when it is the oldest one known. */
	before: DatedRate | null
	isNext: boolean
}

/** Rates of one or more readings, oldest first, without the ones not in force yet. */
export function datedRates(readings: HistoryReading[], now: number): DatedRate[] {
	const byDay = new Map<string, DatedRate>()
	for (const item of readings.flatMap(({ previous, items }) => [...previous, ...items])) {
		const startsAt = parseInstant(item.valid_from)
		const rate = toDecimal(item.rate)
		if (startsAt !== null && rate && startsAt <= now) {
			const day = dayKey(startsAt)
			byDay.set(day, { day, rate })
		}
	}
	return [...byDay.values()].sort((a, b) => (a.day < b.day ? -1 : 1))
}

/** The last rate that started on `day` or before. */
export function rateOn(rates: DatedRate[], day: string): DatedRate | null {
	return rates.findLast(rate => rate.day <= day) ?? null
}

/** Like `crossQuotes`: every change of either price gives a new rate. */
export function crossRates(dollar: DatedRate[], perDollar: DatedRate[]): DatedRate[] {
	const days = [...new Set([...dollar, ...perDollar].map(({ day }) => day))].sort()
	return days.flatMap((day) => {
		const base = rateOn(dollar, day)
		const price = rateOn(perDollar, day)
		return base && price && price.rate.gt(0) ? [{ day, rate: base.rate.dividedBy(price.rate) }] : []
	})
}

export function resultOn(rates: DatedRate[], day: string): DayResult | null {
	const index = rates.findLastIndex(rate => rate.day <= day)
	const found = rates[index]
	return found ? { day, rate: found.rate, since: found.day === day ? null : found.day, before: rates[index - 1] ?? null, isNext: false } : null
}

/** The next rate, compared with the one it replaces. `null` unless it starts on `day`. */
export function nextOn({ current, next }: QuotePair, day: string): DayResult | null {
	if (!next || next.startsAt === null || dayKey(next.startsAt) !== day) {
		return null
	}
	const before = current && { day: current.startsAt === null ? day : dayKey(current.startsAt), rate: current.rate }
	return { day, rate: next.rate, since: null, before, isNext: true }
}

/** Versus the rate before, for `per` units. */
export function changeOf({ rate, before }: DayResult, per: Decimal): RateChange | null {
	return before && compareRates(before.rate.times(per), rate.times(per))
}

/**
 * Versus the last rate of an earlier day. For readings of the moment, which the
 * API compares with the one of minutes ago, and for cross rates, which it does
 * not know.
 */
export function changeSinceDayBefore({ rate, startsAt }: Quote, known: DatedRate[]): RateChange | null {
	const before = startsAt === null ? null : rateOn(known, addDays(dayKey(startsAt), -1))
	return before && compareRates(before.rate, rate)
}

/** Every publication of the range, plus the rate in force on its first day. */
export function resultsBetween(rates: DatedRate[], { from, to }: DayRange): DayResult[] {
	const first = resultOn(rates, from)
	const published = rates
		.filter(({ day }) => day > from && day <= to)
		.map(({ day }) => resultOn(rates, day)!)
	return first ? [first, ...published] : published
}

/** One range per month with chosen days: no more days than needed are asked for. */
export function rangesOf(days: string[]): DayRange[] {
	const byMonth = new Map<string, DayRange>()
	for (const day of [...days].sort()) {
		const month = day.slice(0, 7)
		byMonth.set(month, { from: byMonth.get(month)?.from ?? day, to: day })
	}
	return [...byMonth.values()]
}

export type QuickRange = 'last7' | 'last30' | 'last90' | 'thisWeek' | 'previousWeek' | 'thisMonth' | 'previousMonth'

export function quickRange(name: QuickRange, today: string): DayRange {
	switch (name) {
		case 'last7': return { from: addDays(today, -6), to: today }
		case 'last30': return { from: addDays(today, -29), to: today }
		case 'last90': return { from: addDays(today, -89), to: today }
		case 'thisWeek': return { from: weekOf(today).from, to: today }
		case 'previousWeek': return weekOf(addDays(today, -7))
		case 'thisMonth': return { from: monthOf(today).from, to: today }
		case 'previousMonth': return monthOf(addMonths(today, -1))
	}
}
