<script setup lang="ts">
// Red means "down" and green "up", always with an arrow and the same sign on
// the amount and the percentage.
const props = defineProps<{ change: RateChange, format?: NumberFormat }>()

const view = computed(() => {
	const { amount, percent } = props.change
	const { separator, decimals } = props.format ?? DEFAULT_NUMBER_FORMAT
	const signed = formatSigned(amount, decimals)
	const text = swapSeparators(percent ? `${signed} (${formatSigned(percent)} %)` : signed, separator)
	if (!/[1-9]/.test(text)) {
		return { text, tone: 'text-muted', icon: null, label: 'Sin variación' }
	}
	return amount.isNegative()
		? { text, tone: 'text-red-700 dark:text-red-400', icon: 'i-lucide-arrow-down', label: 'Baja' }
		: { text, tone: 'text-green-800 dark:text-green-400', icon: 'i-lucide-arrow-up', label: 'Sube' }
})
</script>

<template>
	<span class="tabular inline-flex items-center gap-1 whitespace-nowrap" :class="view.tone">
		<span class="sr-only">{{ view.label }}</span>
		{{ view.text }}
		<UIcon v-if="view.icon" :name="view.icon" class="size-3.5" />
	</span>
</template>
