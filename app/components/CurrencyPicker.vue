<script setup lang="ts">
import type { CurrencyOption } from './CurrencyList.vue'

const props = defineProps<{ label: string, options: CurrencyOption[], wide?: boolean }>()
const model = defineModel<string>({ required: true })
const current = computed(() => props.options.find(option => option.code === model.value) ?? props.options[0]!)
</script>

<template>
	<CurrencyPopover v-slot="{ open }" :label="label" :options="options" :selected="current.code" @choose="model = $event">
		<button
			type="button"
			class="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-default px-2 text-left focus-visible:outline-2 focus-visible:outline-primary"
			:class="{ 'w-full': wide }"
			:aria-label="$t('common.change', { label, value: current.name })"
		>
			<CoinIcon :symbol="current.symbol" :color="current.color" small />
			<span class="min-w-0 leading-tight" :class="{ 'flex-1': wide }">
				<span class="block text-[11px] text-muted">{{ label }}</span>
				<span class="block truncate text-sm font-semibold">{{ current.name }}</span>
			</span>
			<UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 text-primary transition-transform" :class="{ 'rotate-180': open }" />
		</button>
	</CurrencyPopover>
</template>
