<script setup lang="ts">
const text = defineModel<string>('text', { required: true })
const direction = defineModel<Direction>('direction', { required: true })
defineProps<{ invalid: boolean }>()
</script>

<template>
	<UCard :ui="{ body: 'flex flex-col gap-3 p-3 sm:p-4' }">
		<SegmentedControl
			v-model="direction"
			label="Sentido de la conversión"
			:options="[
				{ value: 'toBase', label: 'Divisa → Bs' },
				{ value: 'fromBase', label: 'Bs → Divisa' },
			]"
		/>
		<UInput
			v-model="text"
			size="xl"
			inputmode="decimal"
			autocomplete="off"
			placeholder="Escribe un monto"
			aria-label="Monto a convertir"
			:aria-invalid="invalid"
			:aria-describedby="invalid ? 'conversion-error' : undefined"
			:color="invalid ? 'error' : 'primary'"
			:highlight="invalid"
			class="w-full"
			:ui="{ base: 'tabular min-h-12 text-right text-lg' }"
		>
			<template v-if="text" #leading>
				<UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" aria-label="Borrar monto" @click="text = ''" />
			</template>
		</UInput>
		<p v-if="invalid" id="conversion-error" class="text-sm text-error" role="alert">
			Escribe solo un número, por ejemplo 1.234,56.
		</p>
	</UCard>
</template>
