<script setup lang="ts">
const siteName = useRuntimeConfig().public.siteName
const localePath = useLocalePath()
const params = { country: useActiveCountryCode() }
</script>

<template>
	<header class="sticky top-0 z-30 border-b border-default bg-default/80 backdrop-blur">
		<div class="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4 sm:px-6">
			<!-- Only on phones. Next to the menu, the name reads like its first section and the logo like a swap button. -->
			<NuxtLink :to="localePath({ name: 'country', params })" class="flex min-h-11 items-center gap-2 font-semibold md:hidden" exact-active-class="">
				<UIcon name="i-lucide-arrow-left-right" class="size-5 text-primary" />
				<span class="whitespace-nowrap">{{ siteName }}</span>
			</NuxtLink>
			<!-- On phones the sections are in the bottom bar. -->
			<nav class="-ml-3 hidden h-full gap-1 md:flex" :aria-label="$t('nav.sections')">
				<NuxtLink
					v-for="section in SECTIONS"
					:key="section.route"
					:to="localePath({ name: section.route, params })"
					class="flex items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium text-muted hover:text-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
					exact-active-class="!border-primary !font-semibold !text-primary"
				>
					<!-- On a tablet the five sections only fit without icons. -->
					<UIcon :name="section.icon" class="size-4 max-lg:hidden" />
					{{ $t(section.label) }}
				</NuxtLink>
			</nav>
			<div class="ml-auto flex items-center gap-1">
				<UBadge color="neutral" variant="subtle" class="max-[380px]:hidden">
					🇻🇪 <span class="max-[400px]:sr-only">Venezuela</span>
				</UBadge>
				<LanguageSwitch />
				<ThemeSwitch />
			</div>
		</div>
	</header>
</template>
