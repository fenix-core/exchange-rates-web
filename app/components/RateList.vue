<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

defineProps<{ rates: Array<{ rate: FeaturedRate, pair: QuotePair }>, period: Period }>()
</script>

<template>
	<section class="rounded-2xl border border-default px-4 py-2" aria-labelledby="rate-list">
		<h2 id="rate-list" class="py-2 font-semibold">
			Tasas de cambio
		</h2>
		<ul>
			<li v-for="{ rate, pair } in rates" :key="`${rate.provider}:${rate.currency}`" class="flex min-h-15 items-center gap-3 border-t border-default py-2">
				<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" />
				<div class="min-w-0 flex-1">
					<p class="truncate font-medium">
						{{ rate.name }}
					</p>
					<p class="text-xs" :class="period === 'next' && pair.next ? 'font-semibold text-next-text' : 'text-muted'">
						{{ period === 'next' && pair.next ? `Próxima · ${formatDay(pair.next.startsAt!)}` : rate.source }}
					</p>
				</div>
				<div v-if="quoteFor(pair, period)" class="text-right">
					<p class="tabular font-semibold whitespace-nowrap">
						{{ formatRate(quoteFor(pair, period)!.rate) }} Bs
					</p>
					<RateChange v-if="quoteFor(pair, period)!.change" :change="quoteFor(pair, period)!.change!" class="text-xs" />
				</div>
				<p v-else class="text-sm text-muted">
					No disponible
				</p>
			</li>
		</ul>
	</section>
</template>
