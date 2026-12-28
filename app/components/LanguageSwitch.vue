<script setup lang="ts">
// Links to the same page in the other language, so search engines follow them too.
const { locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const LANGUAGES = [{ code: 'es', name: 'Español' }, { code: 'en', name: 'English' }] as const
</script>

<template>
	<nav class="flex items-center" :aria-label="$t('nav.language')">
		<UIcon name="i-lucide-languages" class="size-4.5 shrink-0 text-muted max-md:hidden" />
		<!-- On phones there is only room for the other language. -->
		<NuxtLink
			v-for="{ code, name } in LANGUAGES"
			:key="code"
			:to="switchLocalePath(code)"
			:lang="code"
			:hreflang="code"
			:title="name"
			:aria-label="name"
			:aria-current="code === locale ? 'true' : undefined"
			class="flex h-11 min-w-9 items-center justify-center gap-1 rounded-lg px-1 text-xs uppercase focus-visible:outline-2 focus-visible:outline-primary"
			:class="code === locale ? 'font-bold text-primary max-md:hidden' : 'font-medium text-muted hover:text-default'"
		>
			<UIcon name="i-lucide-languages" class="size-4.5 md:hidden" />
			{{ code }}
		</NuxtLink>
	</nav>
</template>
