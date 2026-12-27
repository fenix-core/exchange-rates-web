<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

const props = defineProps<{
	rate: FeaturedRate
	pair: QuotePair
	period: Period
	/** Amount to convert; `null` shows the rate itself. */
	amount: Decimal | null
	direction: Direction
	highest: boolean
	/** Time of the reading, for sources without a value date. */
	official: boolean
	nextStartsAt: number | null
	loading?: boolean
}>()

defineEmits<{ showNext: [] }>()

const quote = computed(() => quoteFor(props.pair, props.period))
const showsNext = computed(() => props.period === 'next' && props.pair.next !== null)
const unit = computed(() => (props.amount && props.direction === 'fromBase' ? props.rate.symbol : 'Bs'))

function valueOf(rate: Decimal): string {
	return formatRate(props.amount ? convert(props.amount, rate, props.direction) : rate)
}

const validity = computed(() => {
	const startsAt = quote.value?.startsAt ?? null
	if (showsNext.value) {
		return props.official ? `Rige desde el ${formatDay(startsAt!)}` : `Con la tasa del ${formatDay(startsAt!)}`
	}
	if (props.period === 'next') {
		return 'Sin próxima: usa la de hoy'
	}
	if (startsAt === null) {
		return 'Sin fecha informada'
	}
	return props.official ? `Vigente desde ${formatDay(startsAt)}` : formatDayTime(startsAt)
})

const { copied, copy } = useCopy()
</script>

<template>
	<UCard as="article" :ui="{ body: 'flex flex-col gap-1 p-4 sm:p-4' }">
		<div class="flex flex-wrap items-center gap-x-3">
			<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" />
			<div class="min-w-24 flex-1">
				<h2 class="font-semibold">
					{{ rate.name }}
				</h2>
				<p class="text-xs text-muted">
					{{ rate.source }}
				</p>
				<HighestValueTag
					v-if="highest && quote"
					:article="rate.article"
					:rate="quote.rate"
					:next-starts-at="showsNext ? nextStartsAt : null"
				/>
			</div>

			<USkeleton v-if="loading && !quote" class="h-9 w-32" />
			<button
				v-else-if="quote"
				type="button"
				class="tabular -mr-1.5 ml-auto min-h-12 cursor-pointer rounded-lg px-1.5 text-right text-2xl font-bold break-all hover:bg-elevated focus-visible:outline-2 focus-visible:outline-primary"
				:aria-label="`Copiar ${rate.name}, ${valueOf(quote.rate)} ${unit}`"
				@click="copy(valueOf(quote.rate))"
			>
				{{ valueOf(quote.rate) }} {{ unit }}
			</button>
			<span v-else class="ml-auto text-sm text-muted">No disponible</span>
		</div>

		<div v-if="quote" class="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted">
			<span>
				{{ validity }}<template v-if="amount"> · Tasa {{ formatRate(quote.rate) }} Bs</template>
			</span>
			<span role="status">
				<template v-if="copied">Copiado</template>
				<RateChange v-else-if="quote.change && (period === 'current' || showsNext)" :change="quote.change" />
			</span>
		</div>

		<button
			v-if="period === 'current' && pair.next"
			type="button"
			class="mt-2 flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-x-2 rounded-lg bg-primary/10 px-2.5 py-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-primary"
			@click="$emit('showNext')"
		>
			<span>Próxima · {{ formatDay(pair.next.startsAt!) }} · <b class="tabular">{{ valueOf(pair.next.rate) }} {{ unit }}</b></span>
			<RateChange v-if="pair.next.change" :change="pair.next.change" />
		</button>
	</UCard>
</template>
