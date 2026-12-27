import { COUNTRIES } from '#shared/utils/catalog'

export default defineEventHandler((event) => {
	const siteUrl = useRuntimeConfig().public.siteUrl.replace(/\/$/, '')
	const paths = [...COUNTRIES.flatMap(country => [`/${country.code}`, `/${country.code}/calculadora`]), '/privacidad']
	const urls = paths
		.map(path => `  <url><loc>${siteUrl}${path}</loc><changefreq>${path === '/privacidad' ? 'yearly' : 'hourly'}</changefreq></url>`)
		.join('\n')

	setHeader(event, 'content-type', 'application/xml; charset=utf-8')
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
})
