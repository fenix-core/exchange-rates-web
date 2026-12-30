<script setup lang="ts">
/** A quantity that is never empty: without one, it goes back to 100. */
const quantity = defineModel<Decimal>({ required: true })

const DEFAULT_QUANTITY = '100'
const text = ref(formatQuantity(quantity.value))
const parsed = computed(() => parseAmount(text.value))
const hintId = useId()

/** While something that is not a number is written, the last one stays. */
watch(parsed, (value) => {
	if (value !== undefined) {
		quantity.value = value ?? new Decimal(DEFAULT_QUANTITY)
	}
})
function restore() {
	if (parsed.value === null) {
		text.value = DEFAULT_QUANTITY
	}
}
</script>

<template>
	<div class="flex w-full flex-col gap-1">
		<UInput
			v-model="text"
			size="lg"
			inputmode="decimal"
			autocomplete="off"
			:aria-label="$t('comparison.quantity')"
			:aria-invalid="parsed === undefined"
			:aria-describedby="parsed === undefined ? hintId : undefined"
			:color="parsed === undefined ? 'error' : 'primary'"
			:highlight="parsed === undefined"
			class="w-full"
			:ui="{ base: 'tabular min-h-11 ps-22 text-right text-base' }"
			@blur="restore"
		>
			<template #leading>
				<span class="text-xs text-muted">{{ $t('comparison.quantity') }}</span>
			</template>
		</UInput>
		<p v-if="parsed === undefined" :id="hintId" class="text-xs text-error" role="status">
			{{ $t('conversion.invalid') }}
		</p>
	</div>
</template>
