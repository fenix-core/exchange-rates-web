<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

/** Two rates face to face: first one unit of each, then the quantity written in the default slot. */
const props = defineProps<{
	rate: FeaturedRate
	pair: QuotePair
	base: FeaturedRate
	basePair: QuotePair
	quantity: Decimal
	period: Period
	official: boolean
	baseOfficial: boolean
}>()

const { validityLine } = useValidity()
const { sentenceOf, convertedText, equivalenceOf } = useComparison()

const view = computed(() => {
	const quote = quoteFor(props.pair, props.period)
	const baseQuote = quoteFor(props.basePair, props.period)
	if (!quote || !baseQuote) {
		return null
	}
	const change = compareRates(baseQuote.rate, quote.rate)
	const sides = [
		{ rate: props.rate, quote, pair: props.pair, official: props.official, other: props.base, otherQuote: baseQuote },
		{ rate: props.base, quote: baseQuote, pair: props.basePair, official: props.baseOfficial, other: props.rate, otherQuote: quote },
	]
	return {
		change,
		equivalence: equivalenceOf(new Decimal(props.rate.per ?? 1), props.rate, quote, props.base, baseQuote),
		inverse: equivalenceOf(new Decimal(props.base.per ?? 1), props.base, baseQuote, props.rate, quote),
		sentence: sentenceOf(props.rate, props.base, change),
		sides: sides.map(({ rate, quote, pair, official, other, otherQuote }) => ({
			rate,
			value: formatRate(quote.rate),
			validity: validityLine(pair, props.period, official),
			isNext: props.period === 'next' && pair.next !== null,
			quantity: `${formatQuantity(props.quantity)} ${rate.symbol}`,
			total: formatMoney(quote.rate.times(props.quantity)),
			converted: convertedText(props.quantity, rate, quote, other, otherQuote),
			other: other.name,
		})),
		difference: formatSigned(change.amount.times(props.quantity)),
		tone: { more: 'text-green-800 dark:text-green-400', less: 'text-red-700 dark:text-red-400', same: '' }[directionOf(change.amount)],
	}
})
</script>

<template>
	<UCard as="article" class="relative" :ui="{ body: 'flex flex-col gap-4 p-4 sm:p-4' }">
		<span v-if="view?.sides.some(({ isNext }) => isNext)" class="absolute inset-y-0 left-0 w-1 bg-next" aria-hidden="true" />
		<template v-if="view">
			<section class="flex flex-col gap-3">
				<!-- The answer first, between two lines: what one is worth in the other. -->
				<div v-if="view.equivalence" class="tabular flex items-center gap-3 text-center">
					<span class="h-px flex-1 bg-accented" aria-hidden="true" />
					<p>
						<span class="block text-xl font-bold sm:text-2xl">{{ view.equivalence }}</span>
						<span class="block text-sm text-muted">{{ view.inverse }}</span>
					</p>
					<span class="h-px flex-1 bg-accented" aria-hidden="true" />
				</div>
				<h2 class="leading-snug font-semibold">
					{{ view.sentence }}
				</h2>
				<dl class="tabular flex flex-col gap-2">
					<div v-for="side in view.sides" :key="side.rate.name" class="flex items-center gap-2.5">
						<CoinIcon :symbol="side.rate.icon ?? side.rate.symbol" :color="side.rate.color" small />
						<dt class="min-w-0 flex-1 leading-tight">
							<span class="block font-medium">{{ side.rate.name }}</span>
							<span class="block text-xs" :class="side.isNext ? 'font-semibold text-next-text' : 'text-muted'">{{ side.validity }}</span>
						</dt>
						<dd class="font-semibold whitespace-nowrap">
							{{ side.value }} Bs
						</dd>
					</div>
					<div class="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-default pt-2 font-semibold">
						<dt>{{ $t('comparison.difference') }}</dt>
						<dd class="ml-auto">
							<RateChange :change="view.change" unit="Bs" />
						</dd>
					</div>
				</dl>
			</section>
			<section class="flex flex-col gap-3 rounded-lg bg-elevated/60 p-3">
				<h3 class="font-semibold">
					{{ $t('comparison.withQuantity') }}
				</h3>
				<slot />
				<dl class="tabular flex flex-col gap-2">
					<div v-for="side in view.sides" :key="side.rate.name" class="flex flex-wrap items-baseline justify-between gap-x-4">
						<dt>
							<span class="font-medium">{{ side.quantity }}</span> <span class="text-sm text-muted">{{ side.rate.name }}</span>
						</dt>
						<dd class="ml-auto font-semibold whitespace-nowrap">
							{{ side.total }} Bs
						</dd>
						<dd v-if="side.converted" class="w-full text-right text-sm text-muted">
							{{ $t('comparison.equals', { amount: side.converted, rate: side.other }) }}
						</dd>
					</div>
					<div class="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-accented pt-2 font-semibold">
						<dt>{{ $t('comparison.difference') }}</dt>
						<dd class="ml-auto" :class="view.tone">
							{{ view.difference }} Bs
						</dd>
					</div>
				</dl>
			</section>
		</template>
		<p v-else class="flex items-center gap-3">
			<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" />
			<span class="flex-1 font-semibold">{{ rate.name }}</span>
			<span class="text-sm text-muted">{{ $t('common.unavailable') }}</span>
		</p>
	</UCard>
</template>
