// Countries and providers the site exposes. The BFF only proxies pairs listed
// here, so adding a country is: add an entry + make sure the API serves it.

export type ProviderKind = 'official' | 'parallel' | 'average'

export interface ProviderEntry {
	/** Path segment in the API: `/v1/{country}/{slug}`. */
	slug: string
	name: string
	description: string
	kind: ProviderKind
	/** Currency used as "the dollar" of this provider (USD, or USDT for P2P). */
	dollarCurrency: string
	/** Page of the source, linked from the footer of the rates. */
	url?: string
}

/** A rate with its own card, in display order. */
export interface FeaturedRate {
	provider: string
	currency: string
	name: string
	/** Name inside a sentence: "Hoy es el Euro BCV". */
	article: string
	source: string
	/** Unit of a converted amount. */
	symbol: string
	/** More words that find it in the search box. */
	keywords?: string[]
	/** Text of the round icon, when it is not the symbol. */
	icon?: string
	/** CSS custom property with the colour of the icon (`main.css`). */
	color: string
}

export interface CurrencyEntry {
	code: string
	symbol: string
	name: string
	/** Lowercase tokens the calculator accepts for this currency. */
	aliases: string[]
	/** How the calculator lists it. The dollar's source depends on the chosen rate. */
	plural: string
	source: string
	/** CSS custom property with the colour of the icon (`main.css`). */
	color: string
	/** Text of the round icon, when it is not the symbol. */
	icon?: string
	/** Behind the "Más" key of the calculator, without a row of its own in the result. */
	isExtra?: boolean
	/** Provider whose dollar gives its rate, when it is not a currency of the official source. */
	provider?: string
}

export interface CountryEntry {
	code: string
	name: string
	flag: string
	baseCurrency: string
	currencies: CurrencyEntry[]
	providers: ProviderEntry[]
	featured: FeaturedRate[]
	/** Collapsed below the featured ones. */
	otherCurrencies: FeaturedRate[]
}

export const COUNTRIES: CountryEntry[] = [
	{
		code: 've',
		name: 'Venezuela',
		flag: '🇻🇪',
		baseCurrency: 'VES',
		currencies: [
			{ code: 'VES', symbol: 'Bs', name: 'Bolívar', aliases: ['bs', 'bs.', 'bss', 'ves', 'bolivar', 'bolivares', 'bolívar', 'bolívares'], plural: 'Bolívares', source: 'Moneda local', color: '--coin-other' },
			{ code: 'USD', symbol: '$', name: 'Dólar', aliases: ['$', 'usd', 'us$', 'dolar', 'dolares', 'dólar', 'dólares'], plural: 'Dólares', source: 'Tasa oficial', color: '--coin-usd' },
			{ code: 'EUR', symbol: '€', name: 'Euro', aliases: ['€', 'eur', 'euro', 'euros'], plural: 'Euros BCV', source: 'Tasa oficial', color: '--coin-eur' },
			{ code: 'USDT', symbol: '₮', name: 'Tether', aliases: ['₮', 'usdt'], plural: 'USDT', source: 'Binance P2P · referencia', color: '--coin-usdt' },
			{ code: 'PROM', symbol: 'Prom', name: 'Promedio', aliases: ['prom', 'promedio'], plural: 'Promedio', source: 'Dólar, BCV y USDT', icon: '≈', color: '--coin-average', isExtra: true, provider: 'promedio' },
			{ code: 'CNY', symbol: '¥', name: 'Yuan', aliases: ['¥', 'cny', 'yuan', 'yuanes'], plural: 'Yuanes BCV', source: 'Tasa oficial', color: '--coin-other', isExtra: true },
			{ code: 'RUB', symbol: '₽', name: 'Rublo', aliases: ['₽', 'rub', 'rublo', 'rublos'], plural: 'Rublos BCV', source: 'Tasa oficial', color: '--coin-other', isExtra: true },
			{ code: 'TRY', symbol: '₺', name: 'Lira turca', aliases: ['₺', 'try', 'lira', 'liras'], plural: 'Liras turcas BCV', source: 'Tasa oficial', color: '--coin-other', isExtra: true },
		],
		providers: [
			{
				slug: 'bcv',
				name: 'BCV',
				description: 'Tasa oficial del Banco Central de Venezuela.',
				kind: 'official',
				dollarCurrency: 'USD',
				url: 'https://www.bcv.org.ve/',
			},
			{
				slug: 'binance',
				name: 'Binance P2P',
				description: 'Precio de compra del USDT en el mercado P2P de Binance (referencia paralela).',
				kind: 'parallel',
				dollarCurrency: 'USDT',
				url: 'https://p2p.binance.com/',
			},
			{
				slug: 'promedio',
				name: 'Dólar Promedio',
				description: 'Promedio simple entre el dólar BCV y el USDT de Binance P2P.',
				kind: 'average',
				dollarCurrency: 'USD',
			},
		],
		featured: [
			{ provider: 'bcv', currency: 'USD', name: 'Dólar BCV', article: 'el Dólar BCV', source: 'BCV · oficial', symbol: '$', color: '--coin-usd', keywords: ['estados unidos'] },
			{ provider: 'bcv', currency: 'EUR', name: 'Euro BCV', article: 'el Euro BCV', source: 'BCV · oficial', symbol: '€', color: '--coin-eur', keywords: ['europa'] },
			{ provider: 'binance', currency: 'USDT', name: 'USDT', article: 'el USDT', source: 'Binance P2P · referencia', symbol: '₮', color: '--coin-usdt', keywords: ['dólar', 'paralelo', 'tether', 'cripto'] },
			{ provider: 'promedio', currency: 'USD', name: 'Promedio', article: 'el Promedio', source: 'BCV y USDT · referencia', symbol: '$', icon: '≈', color: '--coin-average', keywords: ['dólar', 'media'] },
		],
		otherCurrencies: [
			{ provider: 'bcv', currency: 'CNY', name: 'Yuan', article: 'el yuan', source: 'BCV · oficial', symbol: '¥', color: '--coin-other', keywords: ['china', 'renminbi'] },
			{ provider: 'bcv', currency: 'RUB', name: 'Rublo', article: 'el rublo', source: 'BCV · oficial', symbol: '₽', color: '--coin-other', keywords: ['rusia'] },
			{ provider: 'bcv', currency: 'TRY', name: 'Lira turca', article: 'la lira turca', source: 'BCV · oficial', symbol: '₺', color: '--coin-other', keywords: ['turquía'] },
		],
	},
]

export function findCountry(code: string): CountryEntry | undefined {
	return COUNTRIES.find(country => country.code === code.toLowerCase())
}

export function findProvider(countryCode: string, slug: string): ProviderEntry | undefined {
	return findCountry(countryCode)?.providers.find(provider => provider.slug === slug.toLowerCase())
}
