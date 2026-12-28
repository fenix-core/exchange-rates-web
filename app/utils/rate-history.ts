// Which rate applied on a day. Pure and free of Vue: the mobile app ports this
// file with its tests. The current time is always a parameter.

import type { HistoryReading } from '#shared/types/api'
import { addDays, addMonths, monthOf, type DayRange } from '../../shared/utils/days'
import { dayKey, parseInstant } from './dates'
import { toDecimal, type Decimal } from './decimal'

export interface DatedRate {
	/** Caracas day from which it applies. */
	day: string
	rate: Decimal
}

/** A day that was asked for, with the rate that applied. */
export interface DayResult extends DatedRate {
	/** Day of the rate, when it is an earlier one: nothing was published for `day`. */
	since: string | null
	isNext: boolean
}

/** Rates of one or more readings, oldest first, without the ones not in force yet. */
export function datedRates(readings: HistoryReading[], now: number): DatedRate[] {
	const byDay = new Map<string, DatedRate>()
	for (const item of readings.flatMap(({ previous, items }) => (previous ? [previous, ...items] : items))) {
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
	const found = rateOn(rates, day)
	return found && { day, rate: found.rate, since: found.day === day ? null : found.day, isNext: false }
}

/** Every publication of the range, plus the rate in force on its first day. */
export function resultsBetween(rates: DatedRate[], { from, to }: DayRange): DayResult[] {
	const first = resultOn(rates, from)
	const published = rates
		.filter(({ day }) => day > from && day <= to)
		.map(({ day, rate }) => ({ day, rate, since: null, isNext: false }))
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

export type QuickRange = 'last7' | 'last30' | 'last90' | 'thisMonth' | 'previousMonth'

export function quickRange(name: QuickRange, today: string): DayRange {
	switch (name) {
		case 'last7': return { from: addDays(today, -6), to: today }
		case 'last30': return { from: addDays(today, -29), to: today }
		case 'last90': return { from: addDays(today, -89), to: today }
		case 'thisMonth': return { from: monthOf(today).from, to: today }
		case 'previousMonth': return monthOf(addMonths(today, -1))
	}
}
