<script setup lang="ts">
defineProps<{ symbol: string, color: string }>()
</script>

<template>
	<span
		class="grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] text-base font-bold"
		:style="{
			borderColor: `var(${color})`,
			backgroundColor: `color-mix(in srgb, var(${color}) 20%, var(--ui-bg))`,
		}"
		aria-hidden="true"
	>{{ symbol }}</span>
</template>
