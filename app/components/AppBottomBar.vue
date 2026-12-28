<script setup lang="ts">
const localePath = useLocalePath()
const params = { country: useActiveCountryCode() }
</script>

<template>
	<nav class="fixed inset-x-0 bottom-0 z-30 flex border-t border-default bg-default pb-[env(safe-area-inset-bottom)] md:hidden" :aria-label="$t('nav.sections')">
		<NuxtLink
			v-for="section in SECTIONS"
			:key="section.route"
			:to="localePath({ name: section.route, params })"
			class="flex h-14 flex-1 flex-col items-center justify-center gap-0.5 border-t-2 border-transparent text-xs text-muted max-[375px]:text-[10px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
			exact-active-class="!border-primary !font-semibold !text-primary"
		>
			<UIcon :name="section.icon" class="size-5" />
			{{ $t(section.label) }}
		</NuxtLink>
	</nav>
</template>
