<script setup lang="ts">
import type { CountryEntry } from '#shared/utils/catalog'

const props = defineProps<{
	country: CountryEntry
	quotes: CountryQuotes
	period: Period
}>()

const localePath = useLocalePath()

const gap = computed(() => {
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
		change: compareRates(officialRate, parallelRate),
	}
})
</script>

<template>
	<NuxtLink
		v-if="gap"
		:to="localePath({ name: 'country-diferencias', params: { country: country.code } })"
		class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-default p-4 ring ring-default hover:bg-elevated/50 focus-visible:outline-2 focus-visible:outline-primary"
	>
		<div>
			<h2 class="font-semibold">
				{{ $t('rates.gap') }}
			</h2>
			<p class="text-xs text-muted">
				{{ $t('rates.gapText', { parallel: gap.parallel.name, official: gap.official.name }) }}
			</p>
		</div>
		<div class="ml-auto flex flex-col items-end">
			<RateChange :change="gap.change" class="text-lg font-bold" />
			<span class="flex items-center gap-0.5 text-xs font-medium text-teal-700 dark:text-primary">
				{{ $t('comparison.seeAll') }}
				<UIcon name="i-lucide-chevron-right" class="size-3.5" />
			</span>
		</div>
	</NuxtLink>
</template>
