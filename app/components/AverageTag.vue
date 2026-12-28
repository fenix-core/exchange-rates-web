<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

const props = defineProps<{ quote: Quote, featured: FeaturedRate[] }>()

/** The very rates the API averaged, not the ones on the other cards. */
const parts = computed(() => (props.quote.sources ?? []).map(source => ({
	...source,
	name: props.featured.find(rate => rate.currency === source.currency)?.name ?? source.currency,
})))
</script>

<template>
	<InfoTag label="Cálculo">
		<p>
			Es la <strong>media simple</strong> entre el dólar oficial del BCV y el USDT de Binance P2P: se suman las
			dos tasas y se divide entre dos.
		</p>
		<dl v-if="parts.length" class="tabular flex flex-col gap-1 rounded-lg bg-elevated px-3 py-2">
			<div v-for="part in parts" :key="part.currency" class="flex justify-between gap-4">
				<dt>{{ part.name }}</dt>
				<dd>{{ formatRate(part.rate) }} Bs</dd>
			</div>
			<div class="flex justify-between gap-4 border-t border-accented pt-1 font-semibold">
				<dt>Suma ÷ {{ parts.length }}</dt>
				<dd>{{ formatRate(quote.rate) }} Bs</dd>
			</div>
		</dl>
		<p class="text-muted">
			Usa la tasa vigente del BCV, también si eliges Próxima. Es una referencia, no una tasa oficial.
		</p>
	</InfoTag>
</template>
