<script setup lang="ts">
// Search engines find the other language by the `hreflang` of each page.
const { locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const LANGUAGES = [{ code: 'es', name: 'Español' }, { code: 'en', name: 'English' }] as const
const current = computed(() => LANGUAGES.find(({ code }) => code === locale.value)!)

// Not `to`: Nuxt UI would turn the address into the one of the current language.
const items = computed(() => LANGUAGES.map(({ code, name }) => ({
	label: name,
	lang: code,
	type: 'checkbox' as const,
	checked: code === locale.value,
	class: 'min-h-11 items-center',
	onSelect: () => navigateTo(switchLocalePath(code)),
})))
</script>

<template>
	<UDropdownMenu :items="items" :content="{ align: 'end', collisionPadding: 12 }" :modal="false" :ui="{ content: 'min-w-40' }">
		<UButton
			icon="i-lucide-languages"
			trailing-icon="i-lucide-chevron-down"
			color="neutral"
			variant="ghost"
			class="min-h-11 gap-1 px-1.5 text-xs font-semibold uppercase"
			:ui="{ leadingIcon: 'size-4.5', trailingIcon: 'size-3.5 text-muted max-[380px]:hidden' }"
			:label="current.code"
			:aria-label="`${$t('nav.language')}: ${current.name}`"
			:title="`${$t('nav.language')}: ${current.name}`"
		/>
	</UDropdownMenu>
</template>
