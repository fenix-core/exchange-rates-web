<script setup lang="ts">
// Collapsed on arrival. The content stays in the HTML, so search engines and
// the first paint have it.
defineProps<{ title: string, count: number, summary: string }>()
const open = ref(false)
</script>

<template>
	<section class="flex flex-col gap-3">
		<div class="flex flex-wrap items-center gap-x-3 rounded-lg px-4 ring ring-default">
			<h2 class="min-w-0 flex-1">
				<button
					type="button"
					class="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded text-left focus-visible:outline-2 focus-visible:outline-primary"
					:aria-expanded="open"
					aria-controls="other-rates"
					@click="open = !open"
				>
					<UIcon name="i-lucide-chevron-down" class="size-5 shrink-0 text-primary transition-transform" :class="{ 'rotate-180': open }" />
					<span class="min-w-0">
						<span class="block font-semibold">{{ title }} ({{ count }})</span>
						<span class="block truncate text-xs text-muted">{{ summary }}</span>
					</span>
				</button>
			</h2>
			<!-- What must be seen even when collapsed. -->
			<slot v-if="!open" name="collapsed" />
		</div>
		<div v-show="open" id="other-rates" class="grid auto-rows-fr grid-cols-1 gap-2 md:grid-cols-2 md:gap-3 lg:grid-cols-3">
			<slot />
		</div>
	</section>
</template>
