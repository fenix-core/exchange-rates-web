// Countries and providers the site exposes. The BFF only proxies pairs listed
// here, so adding a country is: add an entry + make sure the API serves it.

/** Languages of the site. Spanish is the one of the entries; the rest is in `en`. */
export type AppLocale = 'es' | 'en'

/** `cross`: the official dollar divided by the dollar of another country. */
export type ProviderKind = 'official' | 'parallel' | 'average' | 'cross'

export interface ProviderEntry {
	/** Path segment in the API: `/v1/{country}/{slug}`. */
	slug: string
	name: string
	/** Name after "Dólar", and in narrow controls. */
	shortName: string
	en?: { name: string, shortName: string }
	description: string
	kind: ProviderKind
	/** Currency used as "the dollar" of this provider (USD, or USDT for P2P). */
	dollarCurrency: string
	/** Page of the source, linked from the footer of the rates. */
	url?: string
	/** Where the API serves it, when it is not `/v1/{country}/{slug}`. */
	upstream?: { country: string, provider: string }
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
	/** Units its rate is shown for, when one is worth too little. */
	per?: number
	/** CSS custom property with the colour of the icon (`main.css`). */
	color: string
	en: { name: string, article: string, source: string, keywords?: string[] }
}

export interface CurrencyEntry {
	code: string
	symbol: string
	name: string
	/** Lowercase tokens the calculator accepts for this currency, in every language. */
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
	/** Units its rate is shown for, when one is worth too little. */
	per?: number
	/** Provider whose dollar gives its rate, when it is not a currency of the official source. */
	provider?: string
	en: { name: string, plural: string, source: string }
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
			{ code: 'VES', symbol: 'Bs', name: 'Bolívar', aliases: ['bs', 'bs.', 'bss', 'ves', 'bolivar', 'bolivares', 'bolívar', 'bolívares', 'bolivars'], plural: 'Bolívares', source: 'Moneda local', color: '--coin-other', en: { name: 'Bolivar', plural: 'Bolivars', source: 'Local currency' } },
			{ code: 'USD', symbol: '$', name: 'Dólar', aliases: ['$', 'usd', 'us$', 'dolar', 'dolares', 'dólar', 'dólares', 'dollar', 'dollars'], plural: 'Dólares', source: 'Tasa oficial', color: '--coin-usd', en: { name: 'Dollar', plural: 'Dollars', source: 'Official rate' } },
			{ code: 'EUR', symbol: '€', name: 'Euro', aliases: ['€', 'eur', 'euro', 'euros'], plural: 'Euros BCV', source: 'Tasa oficial', color: '--coin-eur', en: { name: 'Euro', plural: 'BCV euros', source: 'Official rate' } },
			{ code: 'USDT', symbol: '₮', name: 'Tether', aliases: ['₮', 'usdt'], plural: 'USDT', source: 'Binance P2P · referencia', color: '--coin-usdt', en: { name: 'Tether', plural: 'USDT', source: 'Binance P2P · reference' } },
			{ code: 'PROM', symbol: 'Prom', name: 'Promedio', aliases: ['prom', 'promedio', 'avg', 'average'], plural: 'Promedio', source: 'Dólar, BCV y USDT', icon: '≈', color: '--coin-average', isExtra: true, provider: 'promedio', en: { name: 'Average', plural: 'Average', source: 'Dollar, BCV and USDT' } },
			{ code: 'CNY', symbol: '¥', name: 'Yuan', aliases: ['¥', 'cny', 'yuan', 'yuanes', 'yuans'], plural: 'Yuanes BCV', source: 'Tasa oficial', color: '--coin-other', isExtra: true, en: { name: 'Yuan', plural: 'BCV yuan', source: 'Official rate' } },
			{ code: 'RUB', symbol: '₽', name: 'Rublo', aliases: ['₽', 'rub', 'rublo', 'rublos', 'ruble', 'rubles'], plural: 'Rublos BCV', source: 'Tasa oficial', color: '--coin-other', isExtra: true, en: { name: 'Ruble', plural: 'BCV rubles', source: 'Official rate' } },
			{ code: 'TRY', symbol: '₺', name: 'Lira turca', aliases: ['₺', 'try', 'lira', 'liras'], plural: 'Liras turcas BCV', source: 'Tasa oficial', color: '--coin-other', isExtra: true, en: { name: 'Turkish lira', plural: 'BCV Turkish liras', source: 'Official rate' } },
			{ code: 'COP', symbol: 'COP', name: 'Peso colombiano', aliases: ['cop', 'peso', 'pesos'], plural: 'Pesos colombianos', source: 'BCV y TRM · por 1.000', color: '--coin-cop', isExtra: true, per: 1000, provider: 'trm', en: { name: 'Colombian peso', plural: 'Colombian pesos', source: 'BCV and TRM · per 1.000' } },
		],
		providers: [
			{
				slug: 'bcv',
				name: 'BCV',
				shortName: 'BCV',
				description: 'Tasa oficial del Banco Central de Venezuela.',
				kind: 'official',
				dollarCurrency: 'USD',
				url: 'https://www.bcv.org.ve/',
			},
			{
				slug: 'binance',
				name: 'Binance P2P',
				shortName: 'Binance',
				description: 'Precio de compra del USDT en el mercado P2P de Binance (referencia paralela).',
				kind: 'parallel',
				dollarCurrency: 'USDT',
				url: 'https://p2p.binance.com/',
			},
			{
				slug: 'promedio',
				name: 'Dólar Promedio',
				shortName: 'Promedio',
				en: { name: 'Average dollar', shortName: 'Average' },
				description: 'Promedio simple entre el dólar BCV y el USDT de Binance P2P.',
				kind: 'average',
				dollarCurrency: 'USD',
			},
			{
				slug: 'trm',
				name: 'Banco de la República (TRM)',
				shortName: 'TRM',
				description: 'Tasa Representativa del Mercado: pesos colombianos por dólar.',
				kind: 'cross',
				dollarCurrency: 'COP',
				url: 'https://www.banrep.gov.co/es/estadisticas/trm',
				upstream: { country: 'co', provider: 'banrep' },
			},
		],
		featured: [
			{ provider: 'bcv', currency: 'USD', name: 'Dólar BCV', article: 'el Dólar BCV', source: 'BCV · oficial', symbol: '$', color: '--coin-usd', keywords: ['estados unidos'], en: { name: 'BCV dollar', article: 'the BCV dollar', source: 'BCV · official', keywords: ['united states'] } },
			{ provider: 'bcv', currency: 'EUR', name: 'Euro BCV', article: 'el Euro BCV', source: 'BCV · oficial', symbol: '€', color: '--coin-eur', keywords: ['europa'], en: { name: 'BCV euro', article: 'the BCV euro', source: 'BCV · official', keywords: ['europe'] } },
			{ provider: 'binance', currency: 'USDT', name: 'USDT', article: 'el USDT', source: 'Binance P2P · referencia', symbol: '₮', color: '--coin-usdt', keywords: ['dólar', 'paralelo', 'tether', 'cripto'], en: { name: 'USDT', article: 'USDT', source: 'Binance P2P · reference', keywords: ['dollar', 'parallel', 'crypto'] } },
			{ provider: 'promedio', currency: 'USD', name: 'Promedio', article: 'el Promedio', source: 'BCV y USDT · referencia', symbol: '$', icon: '≈', color: '--coin-average', keywords: ['dólar', 'media'], en: { name: 'Average', article: 'the average', source: 'BCV and USDT · reference', keywords: ['dollar', 'mean'] } },
		],
		otherCurrencies: [
			{ provider: 'bcv', currency: 'CNY', name: 'Yuan', article: 'el yuan', source: 'BCV · oficial', symbol: '¥', color: '--coin-other', keywords: ['china', 'renminbi'], en: { name: 'Yuan', article: 'the yuan', source: 'BCV · official' } },
			{ provider: 'bcv', currency: 'RUB', name: 'Rublo', article: 'el rublo', source: 'BCV · oficial', symbol: '₽', color: '--coin-other', keywords: ['rusia'], en: { name: 'Ruble', article: 'the ruble', source: 'BCV · official', keywords: ['russia'] } },
			{ provider: 'bcv', currency: 'TRY', name: 'Lira turca', article: 'la lira turca', source: 'BCV · oficial', symbol: '₺', color: '--coin-other', keywords: ['turquía'], en: { name: 'Turkish lira', article: 'the Turkish lira', source: 'BCV · official', keywords: ['turkey'] } },
			{ provider: 'trm', currency: 'COP', name: 'Peso colombiano', article: 'el peso colombiano', source: 'BCV y TRM · por 1.000', symbol: 'COP', per: 1000, color: '--coin-cop', keywords: ['colombia', 'pesos'], en: { name: 'Colombian peso', article: 'the Colombian peso', source: 'BCV and TRM · per 1.000', keywords: ['colombia'] } },
		],
	},
]

export function findCountry(code: string): CountryEntry | undefined {
	return COUNTRIES.find(country => country.code === code.toLowerCase())
}

export function findProvider(countryCode: string, slug: string): ProviderEntry | undefined {
	return findCountry(countryCode)?.providers.find(provider => provider.slug === slug.toLowerCase())
}
