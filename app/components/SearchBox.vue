<script setup lang="ts">
/** Compact filter of a list, with a button to clear it. */
defineProps<{ label: string }>()
const model = defineModel<string>({ required: true })
</script>

<template>
	<UInput
		v-model="model"
		icon="i-lucide-search"
		autocomplete="off"
		enterkeyhint="search"
		placeholder="Buscar"
		:aria-label="label"
		:ui="{ base: 'min-h-9 pe-9 text-base md:text-sm pointer-coarse:min-h-11', trailing: 'pe-0.5' }"
	>
		<template v-if="model" #trailing>
			<UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" class="pointer-coarse:min-h-11" aria-label="Borrar búsqueda" @click="model = ''" />
		</template>
	</UInput>
</template>
