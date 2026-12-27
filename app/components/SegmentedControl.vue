<script setup lang="ts" generic="T extends string">
defineProps<{ label: string, options: Array<{ value: T, label: string }> }>()
const model = defineModel<T>({ required: true })
</script>

<template>
	<div class="flex gap-1 rounded-xl bg-accented p-1" role="group" :aria-label="label">
		<button
			v-for="option in options"
			:key="option.value"
			type="button"
			class="min-h-11 flex-1 cursor-pointer rounded-lg px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
			:class="model === option.value ? 'bg-default font-semibold text-highlighted shadow-sm' : 'text-toned'"
			:aria-pressed="model === option.value"
			@click="model = option.value"
		>
			{{ option.label }}
		</button>
	</div>
</template>
