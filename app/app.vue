<script setup lang="ts">
import { en, es } from '@nuxt/ui/locale'

const config = useRuntimeConfig().public
const { locale } = useI18n()

useRateClock(useActiveCountryCode())

// These pages carry no ads, so not even their script.
const PAGES_WITHOUT_ADS = ['country-calculadora', 'country-consultar-fecha']
const route = useRoute()
const routeBaseName = useRouteBaseName()
const loadsAds = computed(() => Boolean(config.adsenseClient) && !PAGES_WITHOUT_ADS.includes(String(routeBaseName(route))))

useHead({
	htmlAttrs: { lang: locale },
	titleTemplate: title => (title ? `${title} · ${config.siteName}` : config.siteName),
	// AdSense: the loader script and account meta must be in the server HTML
	// so Google can verify the site; nothing is injected when unconfigured.
	meta: config.adsenseClient ? [{ name: 'google-adsense-account', content: config.adsenseClient }] : [],
	script: () => loadsAds.value
		? [{
				src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.adsenseClient}`,
				async: true,
				crossorigin: 'anonymous',
			}]
		: [],
})
</script>

<template>
	<UApp :locale="locale === 'en' ? en : es" :toaster="{ position: 'top-center', duration: 4000 }">
		<div class="flex min-h-dvh flex-col max-md:pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
			<AppHeader />
			<main class="mx-auto w-full max-w-5xl flex-1 px-4 pb-8 sm:px-6">
				<NuxtPage />
			</main>
			<AppFooter />
		</div>
		<AppBottomBar />
		<CaptchaGate />
	</UApp>
</template>
