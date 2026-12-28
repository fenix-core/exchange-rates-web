<script setup lang="ts">
const year = new Date().getFullYear()
const localePath = useLocalePath()
const siteName = useRuntimeConfig().public.siteName
</script>

<template>
	<footer class="border-t border-default py-6 text-xs text-muted">
		<div class="mx-auto flex max-w-5xl flex-col gap-2 px-4 sm:flex-row sm:justify-between sm:px-6">
			<p>© {{ year }} {{ siteName }}. {{ $t('nav.disclaimer') }}</p>
			<nav class="flex gap-4">
				<NuxtLink :to="localePath('privacidad')" class="hover:text-default">
					{{ $t('nav.privacy') }}
				</NuxtLink>
			</nav>
		</div>
	</footer>
</template>
