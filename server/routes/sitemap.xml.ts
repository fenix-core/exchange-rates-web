import { COUNTRIES } from '#shared/utils/catalog'

/** Every page, with its address in each language. */
const PAGES = [
	...COUNTRIES.flatMap(({ code }) => [
		{ es: `/${code}`, en: `/en/${code}`, changefreq: 'hourly' },
		{ es: `/${code}/diferencias`, en: `/en/${code}/differences`, changefreq: 'hourly' },
		{ es: `/${code}/calculadora`, en: `/en/${code}/calculator`, changefreq: 'hourly' },
		{ es: `/${code}/historial`, en: `/en/${code}/history`, changefreq: 'daily' },
		{ es: `/${code}/consultar-fecha`, en: `/en/${code}/rates-by-date`, changefreq: 'daily' },
	]),
	{ es: '/privacidad', en: '/en/privacy', changefreq: 'yearly' },
]

export default defineEventHandler((event) => {
	const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
	const urls = PAGES.flatMap(({ es, en, changefreq }) => {
		const alternates = [['es', es], ['en', en], ['x-default', es]]
			.map(([language, path]) => `<xhtml:link rel="alternate" hreflang="${language}" href="${siteUrl}${path}"/>`)
			.join('')
		return [es, en].map(path => `  <url><loc>${siteUrl}${path}</loc><changefreq>${changefreq}</changefreq>${alternates}</url>`)
	}).join('\n')

	setHeader(event, 'content-type', 'application/xml; charset=utf-8')
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`
})
