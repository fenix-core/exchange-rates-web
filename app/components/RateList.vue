<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

const props = defineProps<{ rates: Array<{ rate: FeaturedRate, pair: QuotePair }>, period: Period, format: NumberFormat }>()

const { formatDay } = useLocalDates()
const search = ref('')
const shown = computed(() => {
	const found = searchRates(props.rates.map(({ rate }) => rate), search.value)
	return props.rates.filter(({ rate }) => found.includes(rate))
})
</script>

<template>
	<section class="rounded-2xl border border-default px-4 py-2" aria-labelledby="rate-list">
		<div class="flex items-center gap-3 pb-2">
			<h2 id="rate-list" class="font-semibold whitespace-nowrap">
				{{ $t('common.rates') }}
			</h2>
			<SearchBox v-model="search" :label="$t('common.filter', { label: $t('common.rates') })" class="min-w-0 flex-1" @keydown.esc="search = ''" />
		</div>
		<p class="text-sm text-muted" :class="shown.length ? 'sr-only' : 'border-t border-default py-4'" role="status">
			{{ shown.length ? (search.trim() ? $t('common.results', shown.length) : '') : $t('common.noRates', { query: search.trim() }) }}
		</p>
		<ul>
			<li v-for="{ rate, pair } in shown" :key="`${rate.provider}:${rate.currency}`" class="flex min-h-15 items-center gap-3 border-t border-default py-2">
				<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" />
				<div class="min-w-0 flex-1">
					<p class="truncate font-medium">
						{{ rate.name }}
					</p>
					<p class="text-xs" :class="period === 'next' && pair.next ? 'font-semibold text-next-text' : 'text-muted'">
						{{ period === 'next' && pair.next ? $t('period.nextOn', { day: formatDay(pair.next.startsAt!) }) : rate.source }}
					</p>
				</div>
				<div v-if="quoteFor(pair, period)" class="text-right">
					<p class="tabular font-semibold whitespace-nowrap">
						{{ swapSeparators(formatRate(quoteFor(pair, period)!.rate, format.decimals), format.separator) }} Bs
					</p>
					<RateChange v-if="quoteFor(pair, period)!.change" :change="quoteFor(pair, period)!.change!" :format="format" class="text-xs" />
				</div>
				<p v-else class="text-sm text-muted">
					{{ $t('common.unavailable') }}
				</p>
			</li>
		</ul>
	</section>
</template>
