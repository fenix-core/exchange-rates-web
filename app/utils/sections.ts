/** Sections of a country, in menu order. The header and the bottom bar share it. */
export const SECTIONS = [
	{ route: 'country', label: 'nav.rates', icon: 'i-lucide-coins' },
	{ route: 'country-diferencias', label: 'nav.differences', icon: 'i-lucide-scale' },
	{ route: 'country-calculadora', label: 'nav.calculator', icon: 'i-lucide-calculator' },
	{ route: 'country-historial', label: 'nav.history', icon: 'i-lucide-chart-line' },
	{ route: 'country-consultar-fecha', label: 'nav.dates', icon: 'i-lucide-calendar-search' },
] as const
