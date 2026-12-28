<script setup lang="ts">
const props = defineProps<{ nextStartsAt: number }>()
const period = defineModel<Period>({ required: true })

// Whatever changed the period (this control or a card), say it once. The orange
// marks stay for as long as the next rate is on screen.
const TOAST_ID = 'next-rate'
const toast = useToast()
watch(period, (value) => {
	if (value === 'next') {
		toast.add({
			id: TOAST_ID,
			title: `Tasas del ${formatDay(props.nextStartsAt)}`,
			description: 'Aún no están vigentes.',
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
		label="Tasas a usar"
		:options="[
			{ value: 'current', label: 'Vigente' },
			{ value: 'next', label: 'Próxima', hint: formatDay(nextStartsAt), activeClass: 'text-next-text' },
		]"
	/>
</template>
