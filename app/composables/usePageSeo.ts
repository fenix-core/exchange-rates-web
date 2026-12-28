/** Title, description and addresses of a page, linked to its other language. */
export function usePageSeo(page: { title: MaybeRefOrGetter<string>, description: MaybeRefOrGetter<string> }) {
	const { siteUrl } = useRuntimeConfig().public
	const { locale } = useI18n()
	const switchLocalePath = useSwitchLocalePath()
	const urlIn = (code: AppLocale) => siteUrl.replace(/\/$/, '') + switchLocalePath(code)
	// Fixed on creation: while leaving, the route is already the next page's.
	const url = urlIn(locale.value)
	const alternates = [['es', urlIn('es')], ['en', urlIn('en')], ['x-default', urlIn('es')]] as const

	useSeoMeta({
		title: page.title,
		description: page.description,
		ogTitle: page.title,
		ogDescription: page.description,
		ogType: 'website',
		ogUrl: url,
		ogLocale: locale.value,
		twitterCard: 'summary',
	})
	useHead({
		link: [
			{ rel: 'canonical', href: url },
			...alternates.map(([hreflang, href]) => ({ rel: 'alternate' as const, hreflang, href })),
		],
	})
}
