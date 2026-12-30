<script setup lang="ts">
// Red means "down" and green "up", always with an arrow and the same sign on
// the amount and the percentage.
const props = defineProps<{ change: RateChange, format?: NumberFormat, unit?: string, percentOnly?: boolean, per?: number }>()

const { t } = useI18n()
const view = computed(() => {
	const { percent } = props.change
	const amount = props.change.amount.times(props.per ?? 1)
	const { separator, decimals } = props.format ?? DEFAULT_NUMBER_FORMAT
	const signed = [formatSigned(amount, decimals), props.unit].filter(Boolean).join(' ')
	const share = percent && `${formatSigned(percent)} %`
	const text = swapSeparators(share ? (props.percentOnly ? share : `${signed} (${share})`) : signed, separator)
	if (!/[1-9]/.test(text)) {
		return { text, tone: 'text-muted', icon: null, label: t('change.none') }
	}
	return amount.isNegative()
		? { text, tone: 'text-red-700 dark:text-red-400', icon: 'i-lucide-arrow-down', label: t('change.down') }
		: { text, tone: 'text-green-800 dark:text-green-400', icon: 'i-lucide-arrow-up', label: t('change.up') }
})
</script>

<template>
	<span class="tabular inline-flex items-center gap-1 whitespace-nowrap" :class="view.tone">
		<span class="sr-only">{{ view.label }}</span>
		{{ view.text }}
		<UIcon v-if="view.icon" :name="view.icon" class="size-3.5" />
	</span>
</template>
