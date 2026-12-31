import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { defaultCalculatorState, parseCalculatorState, serializeCalculatorState } from '../app/utils/calculator-storage'

const country = COUNTRIES[0]!
const defaults = defaultCalculatorState(country)

describe('parseCalculatorState', () => {
	it('reads what the previous version saved', () => {
		const saved = '{"expression":"100$ + 1000Bs","dollarProvider":"binance","defaultCurrency":"VES"}'
		expect(parseCalculatorState(saved, country)).toEqual({
			...defaults, expression: '100$ + 1000Bs', dollarProvider: 'binance', defaultCurrency: 'VES',
		})
	})

	it('restores its own format', () => {
		const state = { ...defaults, expression: '3 × 25$', currency: 'EUR', format: { separator: 'point', decimals: 4 } as const, recents: ['1$', '2€'], showsOthers: true, systemKeyboard: true }
		expect(parseCalculatorState(serializeCalculatorState(state), country)).toEqual(state)
	})

	it('keeps the other totals folded only when that was chosen', () => {
		const read = (raw: string) => parseCalculatorState(raw, country).showsOthers
		expect(read(serializeCalculatorState({ ...defaults, showsOthers: false }))).toBe(false)
		expect(read(serializeCalculatorState(defaults))).toBeNull()
		expect(read('{"version":2,"showsOthers":false}')).toBeNull()
		expect(read('{"version":2,"showsOthers":true}')).toBe(true)
	})

	it.each([null, '', 'null', '{', '[]', '7', '{"format":{"separator":1,"decimals":3}}', '{"currency":"XXX","recents":[1,null],"dollarProvider":{},"format":null,"expression":5,"showsOthers":"yes","systemKeyboard":"yes"}'])('falls back to defaults on %s', (raw) => {
		expect(parseCalculatorState(raw, country)).toEqual(defaults)
	})
})
