<script setup lang="ts">
defineProps<{ symbol: string, color: string, small?: boolean }>()
</script>

<template>
	<span
		class="grid shrink-0 place-items-center rounded-full border-[1.5px] font-bold"
		:class="[small ? 'size-6.5' : 'size-9', symbol.length > 2 ? (small ? 'text-[9px]' : 'text-xs') : (small ? 'text-xs' : 'text-base')]"
		:style="{
			borderColor: `var(${color})`,
			backgroundColor: `color-mix(in srgb, var(${color}) 20%, var(--ui-bg))`,
		}"
		aria-hidden="true"
	>{{ symbol }}</span>
</template>
