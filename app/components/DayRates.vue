<script setup lang="ts">
/** Every rate on one day. Choosing one makes it the main result. */
defineProps<{ day: string, rows: DayRate[] }>()
const code = defineModel<string>({ required: true })

const { formatDayTitle } = useLocalDates()
</script>

<template>
	<UCard as="section" :aria-label="$t('dates.allRates')" :ui="{ body: 'p-2 sm:p-2' }">
		<h2 class="px-2 pt-2 pb-1 font-semibold">
			{{ $t('dates.allRates') }}
			<span class="block text-xs font-normal text-muted">{{ formatDayTitle(day) }}</span>
		</h2>
		<ul>
			<li v-for="row in rows" :key="row.code">
				<button
					type="button"
					class="flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-primary/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
					:class="{ 'bg-primary/10': row.code === code }"
					:aria-pressed="row.code === code"
					@click="code = row.code"
				>
					<CoinIcon :symbol="row.rate.icon ?? row.rate.symbol" :color="row.rate.color" />
					<span class="min-w-0 flex-1">
						<span class="block text-sm font-semibold">{{ row.rate.name }} <span class="text-xs font-normal whitespace-nowrap text-muted">{{ unitText(row.rate) }}</span></span>
						<span v-if="row.note" class="block text-xs" :class="row.isNext ? 'font-semibold text-next-text' : 'text-muted'">{{ row.note }}</span>
					</span>
					<USkeleton v-if="row.isPending" class="h-5 w-20" />
					<span v-else-if="row.value" class="tabular text-right font-semibold whitespace-nowrap">
						{{ row.value }}
						<span v-if="row.change" class="block text-xs font-normal"><RateChange :change="row.change" /></span>
					</span>
					<span v-else class="text-right text-sm text-muted">{{ $t('dates.noData') }}</span>
				</button>
			</li>
		</ul>
	</UCard>
</template>
