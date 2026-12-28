<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

/** One rate against the base: a sentence, the difference and both totals. */
const props = defineProps<{
	rate: FeaturedRate
	pair: QuotePair
	base: FeaturedRate
	basePair: QuotePair
	quantity: Decimal
	period: Period
}>()

const { t } = useI18n()
const { formatDay } = useLocalDates()
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** One of the two rates is not in force yet. */
const usesNext = computed(() => props.period === 'next' && Boolean(props.pair.next ?? props.basePair.next))

const view = computed(() => {
	const quote = quoteFor(props.pair, props.period)
	const baseQuote = quoteFor(props.basePair, props.period)
	if (!quote || !baseQuote) {
		return null
	}
	const change = compareRates(baseQuote.rate, quote.rate)
	const direction = directionOf(change.amount)
	const quantity = formatAmount(props.quantity, Math.min(props.quantity.decimalPlaces(), 8))
	return {
		change,
		sentence: t(`comparison.${direction}`, { rate: capitalize(props.rate.article), base: props.base.article, amount: formatAmount(change.amount.abs()) }),
		totals: [
			{ label: t('comparison.atRate', { quantity, rate: props.base.name }), value: formatMoney(baseQuote.rate.times(props.quantity)) },
			{ label: t('comparison.atRate', { quantity, rate: props.rate.name }), value: formatMoney(quote.rate.times(props.quantity)) },
		],
		difference: formatSigned(change.amount.times(props.quantity)),
		tone: { more: 'text-green-800 dark:text-green-400', less: 'text-red-700 dark:text-red-400', same: '' }[direction],
	}
})
</script>

<template>
	<UCard as="article" class="relative" :ui="{ body: 'flex h-full flex-col gap-3 p-4 sm:p-4' }">
		<span v-if="view && usesNext" class="absolute inset-y-0 left-0 w-1 bg-next" aria-hidden="true" />
		<div class="flex items-center gap-3">
			<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" />
			<div class="min-w-0 flex-1">
				<h2 class="leading-snug font-semibold">
					{{ view?.sentence ?? rate.name }}
				</h2>
				<p v-if="view && period === 'next'" class="text-xs" :class="pair.next ? 'font-semibold text-next-text' : 'text-muted'">
					{{ pair.next ? $t('period.nextOn', { day: formatDay(pair.next.startsAt!) }) : $t('comparison.usesToday') }}
				</p>
			</div>
			<span v-if="!view" class="text-sm text-muted">{{ $t('common.unavailable') }}</span>
		</div>
		<template v-if="view">
			<RateChange :change="view.change" unit="Bs" class="text-lg font-bold" />
			<dl class="tabular mt-auto flex flex-col gap-1 text-sm">
				<div v-for="{ label, value } in view.totals" :key="label" class="flex flex-wrap justify-between gap-x-4">
					<dt class="text-muted">
						{{ label }}
					</dt>
					<dd class="ml-auto">
						{{ value }} Bs
					</dd>
				</div>
				<div class="flex flex-wrap justify-between gap-x-4 border-t border-default pt-1 font-semibold">
					<dt>{{ $t('comparison.difference') }}</dt>
					<dd class="ml-auto" :class="view.tone">
						{{ view.difference }} Bs
					</dd>
				</div>
			</dl>
		</template>
	</UCard>
</template>
