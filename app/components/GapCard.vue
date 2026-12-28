<script setup lang="ts">
import type { CountryEntry } from '#shared/utils/catalog'

const props = defineProps<{
	country: CountryEntry
	quotes: CountryQuotes
	period: Period
}>()

const comparison = computed(() => {
	const official = props.country.providers.find(provider => provider.kind === 'official')
	const parallel = props.country.providers.find(provider => provider.kind === 'parallel')
	if (!official || !parallel) {
		return null
	}
	const officialRate = quoteFor(props.quotes[official.slug]?.[official.dollarCurrency], props.period)?.rate
	const parallelRate = quoteFor(props.quotes[parallel.slug]?.[parallel.dollarCurrency], props.period)?.rate
	if (!officialRate || !parallelRate || officialRate.isZero()) {
		return null
	}
	return {
		official,
		parallel,
		change: { amount: parallelRate.minus(officialRate), percent: gapPercent(officialRate, parallelRate) },
	}
})
</script>

<template>
	<UCard v-if="comparison" :ui="{ body: 'p-4 sm:p-4' }">
		<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
			<div>
				<h2 class="font-semibold">
					{{ $t('rates.gap') }}
				</h2>
				<p class="text-xs text-muted">
					{{ $t('rates.gapText', { parallel: comparison.parallel.name, official: comparison.official.name }) }}
				</p>
			</div>
			<RateChange :change="comparison.change" class="ml-auto text-lg font-bold" />
		</div>
	</UCard>
</template>
