<script setup lang="ts">
export interface CurrencyOption {
	code: string
	symbol: string
	name: string
	source: string
	color: string
	/** Text of the right column, already formatted. */
	value: string
}

const props = defineProps<{ label: string, options: CurrencyOption[] }>()
const model = defineModel<string>({ required: true })
const open = ref(false)
const current = computed(() => props.options.find(option => option.code === model.value) ?? props.options[0]!)

function choose(code: string) {
	model.value = code
	open.value = false
}
</script>

<template>
	<UPopover v-model:open="open" :content="{ align: 'start', collisionPadding: 12 }">
		<button
			type="button"
			class="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-default px-2 text-left focus-visible:outline-2 focus-visible:outline-primary"
			:aria-label="`${label}: ${current.name}. Cambiar`"
		>
			<CoinIcon :symbol="current.symbol" :color="current.color" small />
			<span class="min-w-0 leading-tight">
				<span class="block text-[11px] text-muted">{{ label }}</span>
				<span class="block truncate text-sm font-semibold">{{ current.name }}</span>
			</span>
			<UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 text-primary transition-transform" :class="{ 'rotate-180': open }" />
		</button>

		<template #content>
			<ul :aria-label="label" class="w-80 max-w-[calc(100vw-1.5rem)] p-1.5">
				<li v-for="option in options" :key="option.code">
					<button
						type="button"
						class="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg px-2 text-left hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary"
						:class="{ 'bg-primary/10': option.code === current.code }"
						:aria-pressed="option.code === current.code"
						@click="choose(option.code)"
					>
						<CoinIcon :symbol="option.symbol" :color="option.color" />
						<span class="min-w-0 flex-1">
							<span class="block font-semibold">{{ option.name }}</span>
							<span class="block text-xs text-muted">{{ option.source }}</span>
						</span>
						<span class="tabular text-right font-semibold">{{ option.value }}</span>
						<UIcon name="i-lucide-check" class="size-4 shrink-0 text-primary" :class="{ invisible: option.code !== current.code }" />
					</button>
				</li>
			</ul>
		</template>
	</UPopover>
</template>
