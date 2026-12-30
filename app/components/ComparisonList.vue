<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

/** Every other rate against the base, one per row. Choosing one opens the two face to face. */
const props = defineProps<{
	rates: Array<{ code: string, rate: FeaturedRate, pair: QuotePair, official: boolean }>
	base: FeaturedRate
	baseQuote: Quote
	period: Period
	quantity: Decimal
}>()
defineEmits<{ choose: [code: string] }>()

const { validityLine } = useValidity()
const { convertedText } = useComparison()

const rows = computed(() => props.rates.map(({ code, rate, pair, official }) => {
	const quote = quoteFor(pair, props.period)
	return {
		code,
		rate,
		quote,
		change: quote && compareRates(props.baseQuote.rate, quote.rate),
		converted: quote && convertedText(props.quantity, props.base, props.baseQuote, rate, quote),
		validity: validityLine(pair, props.period, official),
		isNext: props.period === 'next' && pair.next !== null,
	}
}))
</script>

<template>
	<section class="rounded-2xl border border-default px-1.5 py-2" aria-labelledby="comparison-list">
		<div class="px-2 pb-2">
			<h2 id="comparison-list" class="font-semibold">
				{{ $t('comparison.all', { quantity: `${formatQuantity(quantity)} ${base.symbol}`, base: base.name }) }}
			</h2>
			<p class="tabular text-sm">
				{{ $t('comparison.inBolivars', { amount: formatMoney(baseQuote.rate.times(quantity)) }) }}
			</p>
			<p class="text-xs text-muted">
				{{ $t('comparison.allHint') }}
			</p>
		</div>
		<ul>
			<li v-for="{ code, rate, quote, change, converted, validity, isNext } in rows" :key="code" class="border-t border-default py-1">
				<button
					type="button"
					class="flex min-h-15 w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left enabled:cursor-pointer enabled:hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-primary"
					:disabled="!quote"
					@click="$emit('choose', code)"
				>
					<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" small />
					<span class="min-w-0 flex-1">
						<span class="flex flex-wrap items-baseline justify-between gap-x-2">
							<span class="font-medium">{{ rate.name }}</span>
							<span v-if="quote" class="tabular ml-auto font-semibold whitespace-nowrap">{{ converted }}</span>
							<span v-else class="ml-auto text-sm text-muted">{{ $t('common.unavailable') }}</span>
						</span>
						<span v-if="change" class="flex flex-wrap items-center justify-between gap-x-2 text-sm">
							<span class="tabular whitespace-nowrap">1 {{ rate.symbol }} = {{ formatRate(quote!.rate) }} Bs</span>
							<RateChange :change="change" unit="Bs" class="ml-auto" />
						</span>
						<span v-if="quote" class="block text-xs" :class="isNext ? 'font-semibold text-next-text' : 'text-muted'">{{ validity }}</span>
					</span>
					<UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-muted" :class="{ invisible: !quote }" />
				</button>
			</li>
		</ul>
	</section>
</template>
