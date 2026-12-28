<script setup lang="ts">
/** Currencies to choose from, with a filter, inside a popover. */
export interface CurrencyOption {
	code: string
	symbol: string
	name: string
	source: string
	color: string
	/** Text of the right column, already formatted. */
	value: string
	/** More words that find it. */
	keywords: string[]
}

const props = defineProps<{ label: string, options: CurrencyOption[], selected?: string }>()
const emit = defineEmits<{ choose: [code: string] }>()

const search = ref('')
const shown = computed(() => props.options.filter(({ name, code, source, keywords }) => matchesSearch([name, code, source, ...keywords], search.value)))

function chooseFirst() {
	if (search.value.trim() && shown.value[0]) {
		emit('choose', shown.value[0].code)
	}
}
</script>

<template>
	<div class="flex max-h-(--reka-popover-content-available-height) w-80 max-w-[calc(100vw-1.5rem)] flex-col gap-1 p-1.5">
		<SearchBox v-model="search" :label="`Filtrar: ${label}`" class="shrink-0" @keydown.enter.prevent="chooseFirst" />
		<ul v-if="shown.length" :aria-label="label" class="min-h-0 overflow-y-auto">
			<li v-for="option in shown" :key="option.code">
				<button
					type="button"
					class="flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-lg px-2 text-left hover:bg-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
					:class="{ 'bg-primary/10': option.code === selected }"
					:aria-pressed="option.code === selected"
					@click="$emit('choose', option.code)"
				>
					<CoinIcon :symbol="option.symbol" :color="option.color" />
					<span class="min-w-0 flex-1">
						<span class="block font-semibold">{{ option.name }}</span>
						<span class="block text-xs text-muted">{{ option.source }}</span>
					</span>
					<span class="tabular text-right font-semibold">{{ option.value }}</span>
					<UIcon v-if="selected" name="i-lucide-check" class="size-4 shrink-0 text-primary" :class="{ invisible: option.code !== selected }" />
				</button>
			</li>
		</ul>
		<p class="px-2 text-sm text-muted" :class="shown.length ? 'sr-only' : 'py-3'" role="status">
			{{ shown.length ? (search.trim() ? `${shown.length} ${shown.length === 1 ? 'resultado' : 'resultados'}` : '') : `No hay monedas para «${search.trim()}».` }}
		</p>
	</div>
</template>
