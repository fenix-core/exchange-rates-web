<script setup lang="ts" generic="T extends string">
// Compact with a mouse, 44 px tall for fingers.
defineProps<{ label: string, options: Array<{ value: T, label: string, hint?: string, activeClass?: string }> }>()
const model = defineModel<T>({ required: true })
</script>

<template>
	<div class="flex gap-0.5 rounded-xl bg-accented p-0.5" role="group" :aria-label="label">
		<button
			v-for="option in options"
			:key="option.value"
			type="button"
			class="min-h-8 flex-1 cursor-pointer rounded-[10px] px-2 text-[13px] leading-tight whitespace-nowrap sm:px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11"
			:class="model === option.value ? ['bg-default font-semibold shadow-sm', option.activeClass ?? 'text-highlighted'] : 'text-toned'"
			:aria-pressed="model === option.value"
			@click="model = option.value"
		>
			{{ option.label }}
			<!-- Under the label on phones, beside it when there is room. -->
			<span v-if="option.hint" class="block text-xs leading-none font-normal text-muted sm:ml-0.5 sm:inline">{{ option.hint }}</span>
		</button>
	</div>
</template>
