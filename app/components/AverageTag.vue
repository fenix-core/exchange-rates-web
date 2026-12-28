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
	<InfoTag :label="$t('average.label')">
		<i18n-t keypath="average.text" tag="p" scope="global">
			<template #mean>
				<strong>{{ $t('average.mean') }}</strong>
			</template>
		</i18n-t>
		<dl v-if="parts.length" class="tabular flex flex-col gap-1 rounded-lg bg-elevated px-3 py-2">
			<div v-for="part in parts" :key="part.currency" class="flex justify-between gap-4">
				<dt>{{ part.name }}</dt>
				<dd>{{ formatRate(part.rate) }} Bs</dd>
			</div>
			<div class="flex justify-between gap-4 border-t border-accented pt-1 font-semibold">
				<dt>{{ $t('average.sum', { count: parts.length }) }}</dt>
				<dd>{{ formatRate(quote.rate) }} Bs</dd>
			</div>
		</dl>
		<p class="text-muted">
			{{ $t('average.note') }}
		</p>
	</InfoTag>
</template>
