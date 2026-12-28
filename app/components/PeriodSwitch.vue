<script setup lang="ts">
const props = defineProps<{ nextStartsAt: number }>()
const { t } = useI18n()
const { formatDay } = useLocalDates()
const period = defineModel<Period>({ required: true })

// Whatever changed the period (this control or a card), say it once. The orange
// marks stay for as long as the next rate is on screen.
const TOAST_ID = 'next-rate'
const toast = useToast()
watch(period, (value) => {
	if (value === 'next') {
		toast.add({
			id: TOAST_ID,
			title: t('period.toastTitle', { day: formatDay(props.nextStartsAt) }),
			description: t('period.toastText'),
			icon: 'i-lucide-calendar-clock',
			color: 'warning',
		})
	}
	else {
		toast.remove(TOAST_ID)
	}
})
</script>

<template>
	<SegmentedControl
		v-model="period"
		:label="$t('period.label')"
		:options="[
			{ value: 'current', label: $t('period.current') },
			{ value: 'next', label: $t('period.next'), hint: formatDay(nextStartsAt), activeClass: 'text-next-text' },
		]"
	/>
</template>
