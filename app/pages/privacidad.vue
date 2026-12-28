<script setup lang="ts">
// AdSense requires a privacy policy that discloses third-party ad cookies.
const site = useRuntimeConfig().public.siteName
const { t } = useI18n()

usePageSeo({ title: () => t('privacy.title'), description: () => t('privacy.description', { site }) })
</script>

<template>
	<article class="flex max-w-3xl flex-col gap-4 pt-6 text-sm leading-relaxed">
		<h1 class="text-2xl font-bold">
			{{ $t('privacy.title') }}
		</h1>
		<p>{{ $t('privacy.intro', { site }) }}</p>

		<h2 class="text-lg font-semibold">
			{{ $t('privacy.adsTitle') }}
		</h2>
		<i18n-t keypath="privacy.adsText" tag="p" scope="global">
			<template #settings>
				<a href="https://adssettings.google.com" class="text-primary underline" rel="noopener" target="_blank">{{ $t('privacy.adsSettings') }}</a>
			</template>
			<template #policy>
				<a href="https://policies.google.com/technologies/ads" class="text-primary underline" rel="noopener" target="_blank">{{ $t('privacy.adsPolicy') }}</a>
			</template>
		</i18n-t>

		<h2 class="text-lg font-semibold">
			{{ $t('privacy.botsTitle') }}
		</h2>
		<p>{{ $t('privacy.botsText') }}</p>

		<h2 class="text-lg font-semibold">
			{{ $t('privacy.accuracyTitle') }}
		</h2>
		<p>{{ $t('privacy.accuracyText') }}</p>
	</article>
</template>
