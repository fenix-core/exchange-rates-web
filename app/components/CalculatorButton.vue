<script setup lang="ts">
// Floating action button available on every page. On phones the modal goes
// fullscreen so the on-screen keyboard does not cover the result.
const open = ref(false)
const isMobile = ref(false)

onMounted(() => {
	const query = window.matchMedia('(max-width: 639px)')
	isMobile.value = query.matches
	query.addEventListener('change', event => (isMobile.value = event.matches))
})

const { country, quotes, period, nextStartsAt } = useRateBoard(useActiveCountryCode())
</script>

<template>
	<UModal
		v-model:open="open"
		title="Calculadora"
		description="Convierte y combina montos en dólares, bolívares y euros."
		:fullscreen="isMobile"
	>
		<UButton
			icon="i-lucide-calculator"
			size="xl"
			class="fixed right-4 bottom-4 z-40 rounded-full shadow-lg sm:right-6 sm:bottom-6"
			aria-label="Abrir calculadora"
			label="Calculadora"
			:ui="{ label: 'hidden sm:inline' }"
		/>

		<template #body>
			<PeriodSwitch v-if="nextStartsAt !== null" v-model="period" :next-starts-at="nextStartsAt" class="mb-4" />
			<CalculatorPanel :country="country" :quotes="quotes" :period="period" />
		</template>
	</UModal>
</template>
