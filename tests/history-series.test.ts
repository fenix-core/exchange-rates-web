import { describe, expect, it } from 'vitest'
import { dayTicks, spreadLabels, valueScale } from '../app/utils/chart-scale'
import { formatShortDay } from '../app/utils/dates'
import { Decimal } from '../app/utils/decimal'
import { historyViewQuery, parseHistoryView, toggleCode } from '../app/utils/history-query'
import { historyPoints, missingUntil, summarize } from '../app/utils/history-series'

const TODAY = '2026-12-28'
const rates = Object.entries({
	'2026-11-30': '930', '2026-12-01': '931', '2026-12-04': '935', '2026-12-07': '936', '2026-12-11': '934', '2026-12-28': '949.22',
}).map(([day, rate]) => ({ day, rate: new Decimal(rate) }))
const december = { from: '2026-12-01', to: TODAY }
const valuesOf = (points: Array<{ day: string, rate: Decimal }>) => points.map(({ day, rate }) => [day, rate.toString()])

describe('points', () => {
	it('by day, only the ones of the range, without filling the gaps', () => {
		const points = historyPoints(rates, december, 'day')
		expect(points.map(({ day }) => day)).toEqual(['2026-12-01', '2026-12-04', '2026-12-07', '2026-12-11', TODAY])
		// The first one is compared with the rate before the range.
		expect(points.map(({ change }) => change?.amount.toString())).toEqual(['1', '4', '1', '-2', '15.22'])
	})

	it('a week or a month is its last rate', () => {
		expect(valuesOf(historyPoints(rates, december, 'week'))).toEqual([['2026-12-04', '935'], ['2026-12-11', '934'], [TODAY, '949.22']])
		expect(valuesOf(historyPoints(rates, { from: '2026-11-01', to: TODAY }, 'month'))).toEqual([['2026-11-30', '930'], [TODAY, '949.22']])
	})

	it('a week goes from Monday to Sunday, also across the year', () => {
		const days = ['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04'].map(day => ({ day, rate: new Decimal(1) }))
		expect(historyPoints(days, { from: '2026-12-01', to: '2027-01-31' }, 'week').map(({ day }) => day)).toEqual(['2026-12-27', '2027-01-03', '2027-01-04'])
	})

	it('without a rate before, the first has no change', () => {
		expect(historyPoints(rates, { from: '2026-10-01', to: TODAY }, 'day')[0]?.change).toBeNull()
	})
})

describe('summary', () => {
	it('goes from the first to the last point', () => {
		const summary = summarize(historyPoints(rates, december, 'day'))!
		expect(summary.change.amount.toString()).toBe('18.22')
		expect(summary.change.percent?.toFixed(2)).toBe('1.96')
		expect([summary.lowest.day, summary.highest.day]).toEqual(['2026-12-01', TODAY])
	})

	it('needs two points', () => {
		expect(summarize([])).toBeNull()
		expect(summarize(rates.slice(0, 1))).toBeNull()
	})

	it('says since when there is data', () => {
		expect(missingUntil(rates, { from: '2026-10-01', to: TODAY })).toBe('2026-11-30')
		expect(missingUntil(rates, december)).toBeNull()
		expect(missingUntil([], december)).toBeNull()
	})
})

describe('chart', () => {
	it('has round ticks around the data', () => {
		expect(valueScale([930, 949.22])).toEqual({ low: 930, high: 950, ticks: [930, 935, 940, 945, 950], decimals: 0 })
		expect(valueScale([948.97, 1100.77]).ticks).toEqual([900, 950, 1000, 1050, 1100, 1150])
		expect(valueScale([10.12, 10.31])).toMatchObject({ decimals: 2 })
	})

	it('draws a single value or equal ones', () => {
		const { low, high } = valueScale([100, 100])
		expect(low).toBeLessThan(100)
		expect(high).toBeGreaterThan(100)
	})

	it('keeps the labels apart and inside', () => {
		expect(spreadLabels([50, 52, 100], 15, 10, 200)).toEqual([50, 65, 100])
		expect(spreadLabels([198, 200], 15, 10, 200)).toEqual([185, 200])
	})

	it('labels both ends of the time axis', () => {
		expect(dayTicks('2026-12-01', TODAY, 4)).toEqual(['2026-12-01', '2026-12-10', '2026-12-19', TODAY])
		expect(dayTicks(TODAY, TODAY, 4)).toEqual([TODAY])
		// A week: every day, or evenly spaced ones.
		expect(dayTicks('2026-12-21', '2026-12-27', 7)).toHaveLength(7)
		expect(dayTicks('2026-12-21', '2026-12-27', 6)).toEqual(['2026-12-21', '2026-12-23', '2026-12-25', '2026-12-27'])
		expect([formatShortDay(TODAY, 'es'), formatShortDay('2026-12-05', 'en')]).toEqual(['28/12', 'Dec 5'])
	})
})

describe('what is shown', () => {
	const comparable = ['usd', 'eur', 'usdt', 'promedio']
	const known = [...comparable, 'cny', 'cop']
	const parse = (query: Record<string, unknown>) => parseHistoryView(query, TODAY, known, ['usd', 'eur'])

	it('adds up to four rates, in a fixed order, and always keeps one', () => {
		expect(toggleCode(['eur'], 'usd', comparable)).toEqual(['usd', 'eur'])
		expect(toggleCode(['usd', 'eur', 'usdt'], 'promedio', comparable)).toEqual(comparable)
		expect(toggleCode(comparable, 'other', [...comparable, 'other'])).toEqual(comparable)
		expect(toggleCode(['usd'], 'usd', comparable)).toEqual(['usd'])
	})

	it('adds the other currencies to the chosen ones', () => {
		expect(toggleCode(['usd', 'eur'], 'cop', known)).toEqual(['usd', 'eur', 'cop'])
		expect(toggleCode(['cop'], 'usdt', known)).toEqual(['usdt', 'cop'])
		expect(parse({ monedas: 'cny,usd' }).codes).toEqual(['usd', 'cny'])
	})

	it('survives a trip through the address', () => {
		for (const query of [{ monedas: 'usd,usdt', rango: '90d', grupo: 'semana' }, { monedas: 'cop', desde: '2026-10-01', hasta: '2026-12-01' }]) {
			expect(historyViewQuery(parse(query))).toEqual(query)
		}
	})

	it('ignores an address that makes no sense', () => {
		for (const query of [{}, { monedas: 'gbp', rango: '1y', grupo: 'x' }, { desde: '2025-01-01', hasta: TODAY }, { monedas: ['usd'] }]) {
			expect(parse(query)).toEqual({ codes: ['usd', 'eur'], range: 'last30', grouping: 'day' })
		}
	})
})
