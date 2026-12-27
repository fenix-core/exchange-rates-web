<script setup lang="ts">
// Way into the calculator from every other page, until the bottom bar exists.
const target = `/${useActiveCountryCode()}/calculadora`
const route = useRoute()
</script>

<template>
	<UButton
		v-if="route.path !== target"
		:to="target"
		icon="i-lucide-calculator"
		size="xl"
		class="fixed right-4 bottom-4 z-40 rounded-full shadow-lg sm:right-6 sm:bottom-6"
		aria-label="Abrir la calculadora"
		label="Calculadora"
		:ui="{ label: 'hidden sm:inline' }"
	/>
</template>
