import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COUNTRIES } from '../shared/utils/catalog'
import { CalculatorError, evaluateExpression } from '../app/utils/calculator'
import { Decimal } from '../app/utils/decimal'
import { localizeCountry } from '../app/utils/localize-catalog'
import { searchRates } from '../app/utils/rate-search'
import { SECTIONS } from '../app/utils/sections'
import en from '../i18n/locales/en.json'
import es from '../i18n/locales/es.json'

function flatten(node: object, prefix = ''): Record<string, string> {
	return Object.fromEntries(Object.entries(node).flatMap(([key, value]) => (
		typeof value === 'string' ? [[prefix + key, value]] : Object.entries(flatten(value, `${prefix}${key}.`)))))
}
const spanish = flatten(es)
const english = flatten(en)
const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort()

const sources = readdirSync('app', { recursive: true, encoding: 'utf8' })
	.filter(path => /\.(?:vue|ts)$/.test(path))
	.map(path => ({ path, text: readFileSync(`app/${path}`, 'utf8') }))

describe('messages', () => {
	it('both languages have the same texts, with the same data in them', () => {
		expect(Object.keys(english)).toEqual(Object.keys(spanish))
		for (const [key, text] of Object.entries(spanish)) {
			expect(english[key], key).not.toBe('')
			expect(placeholders(english[key]!), key).toEqual(placeholders(text))
		}
	})

	it('every text used exists, and none is left over', () => {
		const code = sources.map(({ text }) => text).join('\n')
		const quoted = new Set([...code.matchAll(/['"]([a-z]+(?:\.[a-zA-Z]+)+)['"]/g)].map(match => match[1]!))
		const groups = new Set(Object.keys(es))
		const used = [...quoted].filter(key => groups.has(key.split('.')[0]!))
		expect(used.filter(key => !(key in spanish))).toEqual([])
		// Keys built from a code are covered by their type.
		const built = /^(?:calculator\.(?:errors|keys)\.|comparison\.(?:more|less|same)$)/
		expect(Object.keys(spanish).filter(key => !built.test(key) && !quoted.has(key))).toEqual([])
		expect(SECTIONS.every(({ label }) => label in spanish)).toBe(true)
	})

	it('every calculator error has its text, the same as its message in Spanish', () => {
		const country = COUNTRIES[0]!
		const context = { baseCurrency: 'VES', defaultCurrency: 'VES', currencies: country.currencies, rates: { USD: new Decimal(2) } }
		const failures = ['1.2.3,4,5', '5foo', '5#', '', '5 5', '(5', '5 +', '$5Bs', '(5$)Bs', '5$ × 5$', '5 ÷ 0', '5 ÷ 5$', '5€']
		const codes = failures.map((text) => {
			try {
				evaluateExpression(text, context)
			}
			catch (error) {
				const { code, detail, message } = error as CalculatorError
				expect(spanish[`calculator.errors.${code}`]?.replace('{detail}', detail)).toBe(message)
				return code
			}
		})
		const known = Object.keys(es.calculator.errors).filter(code => code !== 'failed')
		expect([...codes].sort()).toEqual(known.sort())
	})

	it('no Spanish text is left in the templates', () => {
		const accented = sources.filter(({ path }) => path.endsWith('.vue')).flatMap(({ path, text }) => {
			const template = text.slice(text.indexOf('\n<template>')).replace(/<!--[\s\S]*?-->/g, '')
			return (template.match(/[^\n]*[áéíóúñ¿«][^\n]*/gi) ?? []).map(line => `${path}: ${line.trim()}`)
		})
		expect(accented).toEqual([])
	})
})

describe('catalog', () => {
	const country = COUNTRIES[0]!
	const inEnglish = localizeCountry(country, 'en')
	const inSpanish = localizeCountry(country, 'es')

	it('names the rates in each language', () => {
		expect(inSpanish.featured.map(rate => rate.name)).toEqual(['Dólar BCV', 'Euro BCV', 'USDT', 'Promedio'])
		expect(inEnglish.featured.map(rate => rate.name)).toEqual(['BCV dollar', 'BCV euro', 'USDT', 'Average'])
		expect(inEnglish.providers.map(provider => provider.shortName)).toEqual(['BCV', 'Binance', 'Average', 'TRM'])
	})

	it('only the texts change', () => {
		expect(inEnglish.currencies.map(({ code, symbol, aliases }) => ({ code, symbol, aliases })))
			.toEqual(country.currencies.map(({ code, symbol, aliases }) => ({ code, symbol, aliases })))
	})

	it.each(['ruble', 'rublo', 'russia', 'rusia'])('«%s» finds the ruble in both languages', (word) => {
		for (const { otherCurrencies } of [inSpanish, inEnglish]) {
			expect(searchRates(otherCurrencies, word).map(rate => rate.currency)).toEqual(['RUB'])
		}
	})
})
