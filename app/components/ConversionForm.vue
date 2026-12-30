<script setup lang="ts">
const text = defineModel<string>('text', { required: true })
const direction = defineModel<Direction>('direction', { required: true })
defineProps<{ invalid: boolean }>()
</script>

<template>
	<div>
		<div class="flex flex-wrap items-center gap-2">
			<UInput
				v-model="text"
				size="lg"
				inputmode="decimal"
				autocomplete="off"
				:placeholder="$t('conversion.amount')"
				:aria-label="$t('conversion.label')"
				:aria-invalid="invalid"
				:aria-describedby="invalid ? 'conversion-error' : undefined"
				:color="invalid ? 'error' : 'primary'"
				:highlight="invalid"
				class="min-w-48 flex-1"
				:ui="{ base: ['tabular min-h-11 text-right text-base', text ? 'pe-11' : 'pe-3'], trailing: 'pe-1' }"
			>
				<template v-if="text" #trailing>
					<UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" :aria-label="$t('conversion.clear')" @click="text = ''" />
				</template>
			</UInput>
			<SegmentedControl
				v-model="direction"
				:label="$t('conversion.direction')"
				class="max-sm:grow"
				:options="[
					{ value: 'toBase', label: $t('conversion.toBase') },
					{ value: 'fromBase', label: $t('conversion.fromBase') },
				]"
			/>
		</div>
		<p v-if="invalid" id="conversion-error" class="mt-1 text-sm text-error" role="alert">
			{{ $t('conversion.invalid') }}
		</p>
	</div>
</template>
