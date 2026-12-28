<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

/** How the rate of a currency without an official one in bolívares is worked out. */
const props = defineProps<{ quote: Quote, rate: FeaturedRate }>()

const dollar = computed(() => props.quote.sources?.find(source => source.currency === 'USD'))
const perDollar = computed(() => props.quote.sources?.find(source => source.currency === props.rate.currency))
</script>

<template>
	<InfoTag :label="$t('average.label')" icon-only>
		<p>{{ $t('cross.text') }}</p>
		<dl v-if="dollar && perDollar" class="tabular flex flex-col gap-1 rounded-lg bg-elevated px-3 py-2">
			<div class="flex justify-between gap-4">
				<dt>{{ $t('cross.dollar') }}</dt>
				<dd class="whitespace-nowrap">{{ formatRate(dollar.rate) }} Bs</dd>
			</div>
			<div class="flex justify-between gap-4">
				<dt>{{ $t('cross.perDollar') }}</dt>
				<dd class="whitespace-nowrap">{{ formatRate(perDollar.rate) }} {{ rate.symbol }}</dd>
			</div>
			<div class="flex justify-between gap-4 border-t border-accented pt-1 font-semibold">
				<dt>{{ unitText(rate) }}</dt>
				<dd class="whitespace-nowrap">{{ formatRate(quote.rate.times(rate.per ?? 1)) }} Bs</dd>
			</div>
		</dl>
		<p class="text-muted">
			{{ $t('cross.note') }}
		</p>
	</InfoTag>
</template>
