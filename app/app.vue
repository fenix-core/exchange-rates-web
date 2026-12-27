<script setup lang="ts">
const config = useRuntimeConfig().public

useRateClock(useActiveCountryCode())

// The calculator carries no ads, so not even their script.
const route = useRoute()
const loadsAds = computed(() => Boolean(config.adsenseClient) && !route.path.endsWith('/calculadora'))

useHead({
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
	<UApp :toaster="null">
		<div class="flex min-h-dvh flex-col">
			<AppHeader />
			<main class="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 sm:px-6">
				<NuxtPage />
			</main>
			<AppFooter />
		</div>
		<CalculatorButton />
		<CaptchaGate />
	</UApp>
</template>
