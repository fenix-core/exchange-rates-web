import { describe, expect, it } from 'vitest'
import type { ApiHistoryItem } from '../shared/types/api'
import { addMonths, isDay, isRangeAllowed, monthOf } from '../shared/utils/days'
import { publicationMonths, selectRange } from '../server/utils/history-range'
import { parseSelection, selectionQuery } from '../app/utils/date-query'
import { capitalize, formatFullDay } from '../app/utils/dates'
import { Decimal } from '../app/utils/decimal'
import { changeOf, changeSinceDayBefore, crossRates, datedRates, nextOn, quickRange, rangesOf, resultOn, resultsBetween } from '../app/utils/rate-history'
import type { Quote, QuotePair } from '../app/utils/validity'

const TODAY = '2026-12-28'
const NOON = Date.parse('2026-12-28T12:00:00-04:00')

// As served by production on 2026-12-28.
const published: ApiHistoryItem[] = [
	{ published_at: '2026-12-21T20:00:00Z', valid_from: '2026-12-22T12:00:00Z', rate: '947.5' },
	{ published_at: '2026-12-22T20:00:00Z', valid_from: '2026-12-23T12:00:00Z', rate: '948.9664' },
	{ published_at: '2026-12-24T20:00:00Z', valid_from: '2026-12-28T12:00:00Z', rate: '949.2226' },
]
const ratesIn = (from: string, to: string, now = NOON) => datedRates([{ ...selectRange(published, { from, to }), fetched_at: '' }], now)

describe('days', () => {
	it('only accepts days that exist', () => {
		expect(['2026-12-28', '2028-02-29'].every(isDay)).toBe(true)
		expect(['2026-02-30', '2026-13-01', '28/12/2026', '2026-1-1', '', undefined, ['2026-12-28']].some(isDay)).toBe(false)
	})

	it('adds calendar months', () => {
		expect(addMonths('2026-11-30', 3)).toBe('2027-02-28')
		expect(addMonths('2026-01-31', -1)).toBe('2025-12-31')
		expect(monthOf('2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
	})

	it('allows any past period of up to three months', () => {
		expect(isRangeAllowed({ from: '2025-10-01', to: '2026-01-01' }, TODAY)).toBe(true)
		expect(isRangeAllowed({ from: '2025-10-01', to: '2026-01-02' }, TODAY)).toBe(false)
		expect(isRangeAllowed({ from: '2024-11-30', to: '2025-02-28' }, TODAY)).toBe(true)
		expect(isRangeAllowed({ from: '2024-11-30', to: '2025-03-01' }, TODAY)).toBe(false)
		expect(isRangeAllowed({ from: '2026-12-28', to: '2026-12-27' }, TODAY)).toBe(false)
		expect(isRangeAllowed({ from: '2026-12-28', to: '2026-12-29' }, TODAY)).toBe(false)
	})
})

describe('server range', () => {
	it('also reads the month before: a rate applies after it is published', () => {
		expect(publicationMonths({ from: '2026-12-28', to: '2027-01-04' }).map(month => month.from)).toEqual(['2026-11-01', '2026-12-01', '2027-01-01'])
	})

	it('filters by the day a rate applies from, not by its publication', () => {
		const { items, previous } = selectRange(published, { from: '2026-12-28', to: '2026-12-28' })
		expect(items.map(({ rate }) => rate)).toEqual(['949.2226'])
		expect(previous.map(({ rate }) => rate)).toEqual(['947.5', '948.9664'])
	})

	it('adds the rate already in force on the first day', () => {
		const { items, previous } = selectRange(published, { from: '2026-12-26', to: '2026-12-28' })
		expect(previous.map(({ rate }) => rate)).toEqual(['947.5', '948.9664'])
		expect(items).toHaveLength(1)
	})

	it('keeps the last publication for the same day', () => {
		const correction = { ...published[2]!, published_at: '2026-12-25T01:00:00Z', rate: '950' }
		expect(selectRange([correction, ...published], { from: TODAY, to: TODAY }).items.map(({ rate }) => rate)).toEqual(['950'])
	})
})

describe('rate of a day', () => {
	it('on a Sunday it is the last one published, with its day', () => {
		const result = resultOn(ratesIn('2026-12-27', '2026-12-27'), '2026-12-27')
		expect(result?.rate.toString()).toBe('948.9664')
		expect(result?.since).toBe('2026-12-23')
	})

	it('does not take a rate of today before it is in force', () => {
		const at = (time: string) => resultOn(ratesIn(TODAY, TODAY, Date.parse(`${TODAY}T${time}-04:00`)), TODAY)
		expect(at('07:59:59')).toMatchObject({ day: TODAY, since: '2026-12-23' })
		expect(at('07:59:59')?.rate.toString()).toBe('948.9664')
		expect(at('08:00:00')?.rate.toString()).toBe('949.2226')
	})

	it('is compared with the rate before, also on a day without its own', () => {
		const sunday = resultOn(ratesIn('2026-12-27', '2026-12-27'), '2026-12-27')!
		expect(sunday.before?.day).toBe('2026-12-22')
		expect(changeOf(sunday, new Decimal(1))?.amount.toString()).toBe('1.4664')
		expect(changeOf(sunday, new Decimal(1000))?.amount.toString()).toBe('1466.4')
		expect(resultOn(ratesIn('2026-12-22', '2026-12-22'), '2026-12-22')?.before).toBeNull()
	})

	it('the next rate is compared with the one in force', () => {
		const quote = (startsAt: string, rate: string) => ({ startsAt: Date.parse(startsAt), rate: new Decimal(rate) }) as Quote
		const pair = { current: quote('2026-12-23T12:00:00Z', '948.9664'), next: quote('2026-12-28T12:00:00Z', '949.2226') } as QuotePair
		expect(changeOf(nextOn(pair, TODAY)!, new Decimal(1))?.amount.toString()).toBe('0.2562')
		expect(nextOn(pair, TODAY)?.before?.day).toBe('2026-12-23')
		expect(nextOn(pair, '2026-12-29')).toBeNull()
	})

	it('has nothing before the first publication', () => {
		expect(resultOn(ratesIn('2026-12-01', '2026-12-01'), '2026-12-01')).toBeNull()
	})

	it('a range starts with the rate in force on its first day', () => {
		const range = { from: '2026-12-26', to: TODAY }
		expect(resultsBetween(ratesIn(range.from, range.to), range).map(({ day, since }) => [day, since]))
			.toEqual([['2026-12-26', '2026-12-23'], [TODAY, null]])
	})

	it('a cross rate changes with either of its prices', () => {
		const perDollar = datedRates([{ previous: [], items: [
			{ published_at: '', valid_from: '2026-12-23T05:00:00Z', rate: '3472.7' },
			{ published_at: '', valid_from: '2026-12-24T05:00:00Z', rate: '3386.6' },
		], fetched_at: '' }], NOON)
		const cross = crossRates(ratesIn('2026-12-22', '2026-12-24'), perDollar)
		expect(cross.map(({ day, rate }) => [day, rate.times(1000).toFixed(2)])).toEqual([['2026-12-23', '273.26'], ['2026-12-24', '280.21']])
	})
})

describe('what is asked for', () => {
	it('groups the days by month', () => {
		expect(rangesOf(['2026-12-28', '2026-10-05', '2026-12-01'])).toEqual([
			{ from: '2026-10-05', to: '2026-10-05' },
			{ from: '2026-12-01', to: '2026-12-28' },
		])
	})

	it('shortcuts have the right ends', () => {
		expect(quickRange('last7', TODAY)).toEqual({ from: '2026-12-22', to: TODAY })
		expect(quickRange('thisWeek', TODAY)).toEqual({ from: TODAY, to: TODAY })
		expect(quickRange('thisWeek', '2027-01-03')).toEqual({ from: TODAY, to: '2027-01-03' })
		expect(quickRange('previousWeek', '2027-01-03')).toEqual({ from: '2026-12-21', to: '2026-12-27' })
		expect(quickRange('previousWeek', TODAY)).toEqual({ from: '2026-12-21', to: '2026-12-27' })
		expect(quickRange('previousMonth', '2027-01-01')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
		expect(quickRange('previousMonth', '2026-03-31')).toEqual({ from: '2026-02-01', to: '2026-02-28' })
		for (const today of ['2026-05-01', '2026-04-30', '2027-01-01', '2028-02-29']) {
			expect(isRangeAllowed(quickRange('last90', today), today), today).toBe(true)
		}
	})

	it('survives a trip through the address', () => {
		const fallback = quickRange('last30', TODAY)
		for (const query of [{ fecha: '2026-12-24' }, { fechas: '2026-10-05,2026-12-24' }, { desde: '2026-10-01', hasta: '2026-12-01' }]) {
			expect(selectionQuery(parseSelection(query, TODAY, fallback))).toEqual(query)
		}
	})

	it('ignores an address that makes no sense', () => {
		const fallback = quickRange('last30', TODAY)
		for (const query of [{}, { fecha: 'x' }, { fechas: 'x,y' }, { desde: '2026-01-01', hasta: '2026-12-01' }, { fecha: ['2026-12-01', '2026-12-02'] }]) {
			expect(parseSelection(query, TODAY, fallback)).toEqual({ mode: 'day', days: [TODAY], range: fallback })
		}
	})

	it('writes the day with its year', () => {
		expect(formatFullDay(TODAY, 'es')).toBe('lunes 28/12/2026')
		expect(capitalize(formatFullDay(TODAY, 'es'))).toBe('Lunes 28/12/2026')
		expect(formatFullDay(TODAY, 'en')).toBe('Monday, Dec 28, 2026')
	})
})

describe('readings of the moment', () => {
	const known = datedRates([{
		previous: [{ published_at: '2026-12-27T20:00:00Z', valid_from: '2026-12-27T20:00:00Z', rate: '1100' }],
		items: [{ published_at: '2026-12-29T03:30:00Z', valid_from: '2026-12-29T03:30:00Z', rate: '1102.75' }],
		fetched_at: '',
	}], Date.parse('2026-12-30T01:00:00Z'))
	const quoteAt = (time: string) => ({ currency: 'USDT', rate: new Decimal('1108.45'), startsAt: Date.parse(time), change: null })

	it('are compared with the last one of an earlier day, not with the one before', () => {
		expect(changeSinceDayBefore(quoteAt('2026-12-30T00:30:00Z'), known)?.amount.toString()).toBe('5.7')
		// 23:30 of the 28th in Caracas: still that day.
		expect(changeSinceDayBefore(quoteAt('2026-12-29T03:30:00Z'), known)?.amount.toString()).toBe('8.45')
	})

	it('have no change without an earlier day', () => {
		expect(changeSinceDayBefore(quoteAt('2026-12-30T00:30:00Z'), [])).toBeNull()
	})
})

describe('cross rates', () => {
	// As served by production on 2026-12-29.
	const NOW = Date.parse('2026-12-30T01:00:00Z')
	const reading = (...items: Array<[string, string]>) => [{ previous: [], items: items.map(([start, rate]) => ({ published_at: start, valid_from: start, rate })), fetched_at: '' }]
	const dollar = datedRates(reading(['2026-12-23T12:00:00Z', '948.9664'], ['2026-12-28T12:00:00Z', '949.2226'], ['2026-12-29T12:00:00Z', '950.0484']), NOW)
	const trm = datedRates(reading(['2026-12-25T05:00:00Z', '3386.6'], ['2026-12-29T05:00:00Z', '3406.91']), NOW)
	const known = crossRates(dollar, trm)
	const quote = (start: string, dollarRate: string): Quote => ({ currency: 'COP', rate: new Decimal(dollarRate).dividedBy('3406.91'), startsAt: Date.parse(start), change: null })

	it('change as much as in the date lookup', () => {
		const change = changeSinceDayBefore(quote('2026-12-29T12:00:00Z', '950.0484'), known)
		expect(change).toEqual(changeOf(resultOn(known, '2026-12-29')!, new Decimal(1)))
		expect(change?.amount.times(1000).toFixed(2)).toBe('-1.43')
		expect(change?.percent?.toFixed(2)).toBe('-0.51')
	})

	it('compare the next one with the one in force', () => {
		const change = changeSinceDayBefore(quote('2026-12-30T12:00:00Z', '951.9485'), known)
		expect(change?.percent?.toFixed(2)).toBe('0.20')
	})
})
