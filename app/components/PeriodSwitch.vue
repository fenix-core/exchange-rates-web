<script setup lang="ts">
defineProps<{ nextStartsAt: number }>()
const period = defineModel<Period>({ required: true })
</script>

<template>
	<SegmentedControl
		v-model="period"
		label="Tasas a usar"
		:options="[
			{ value: 'current', label: 'Vigente' },
			{ value: 'next', label: `Próxima · ${formatDay(nextStartsAt)}` },
		]"
	/>
</template>
