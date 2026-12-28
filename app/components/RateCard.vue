<script setup lang="ts">
import type { FeaturedRate } from '#shared/utils/catalog'

// Every card has the same rows in both periods, so they are all equally tall
// and nothing moves when switching or typing an amount.
const props = defineProps<{
	rate: FeaturedRate
	pair: QuotePair
	period: Period
	/** Amount to convert; `null` shows the rate itself. */
	amount: Decimal | null
	direction: Direction
	highest: boolean
	/** Official rates have a value date; the others, the time of the reading. */
	official: boolean
	nextStartsAt: number | null
	loading?: boolean
}>()

defineEmits<{ selectPeriod: [period: Period] }>()

const { t } = useI18n()
const { formatDay, formatDayTime } = useLocalDates()

const quote = computed(() => quoteFor(props.pair, props.period))
const showsNext = computed(() => props.period === 'next' && props.pair.next !== null)
const unit = computed(() => (props.amount && props.direction === 'fromBase' ? props.rate.symbol : 'Bs'))

function textOf(rate: Decimal): string {
	return formatRate(props.amount ? convert(props.amount, rate, props.direction) : rate)
}

const value = computed(() => (quote.value ? `${textOf(quote.value.rate)} ${unit.value}` : ''))

const validity = computed(() => {
	if (!quote.value) {
		return ''
	}
	const { startsAt } = quote.value
	if (startsAt === null) {
		return t('period.noDate')
	}
	if (showsNext.value) {
		return t('period.nextOn', { day: formatDay(startsAt) })
	}
	return props.official ? t('period.since', { day: formatDay(startsAt) }) : formatDayTime(startsAt)
})

/** The rate of the other period, to compare and to switch. */
const other = computed(() => {
	const { current, next } = props.pair
	if (!next) {
		return null
	}
	return showsNext.value
		? { period: 'current' as const, label: t('period.currentToday'), quote: current }
		: { period: 'next' as const, label: t('period.nextOn', { day: formatDay(next.startsAt!) }), quote: next }
})

const { copied, copy } = useCopy()
</script>

<template>
	<UCard
		as="article"
		class="relative"
		:data-period="showsNext ? 'next' : 'current'"
		:ui="{ body: 'flex h-full flex-col gap-1 p-4 sm:p-4' }"
	>
		<span v-if="showsNext" class="absolute inset-y-0 left-0 w-1 bg-next" aria-hidden="true" />

		<div class="flex items-center gap-3">
			<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" />
			<div class="min-w-0 flex-1">
				<h3 class="truncate font-semibold">
					{{ rate.name }}
				</h3>
				<p class="truncate text-xs text-muted">
					{{ rate.source }}
				</p>
			</div>
			<HighestValueTag
				v-if="highest && quote"
				:article="rate.article"
				:rate="quote.rate"
				:next-starts-at="showsNext ? nextStartsAt : null"
			/>
			<slot v-if="quote" name="info" :quote="quote" />
		</div>

		<div class="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
			<!-- The rate stays in sight while an amount is converted. -->
			<span class="tabular text-sm text-toned">
				<template v-if="quote">1 {{ rate.symbol }} = <b v-if="amount" class="font-semibold">{{ formatRate(quote.rate) }} Bs</b></template>
			</span>
			<USkeleton v-if="loading && !quote" class="h-8 w-32" />
			<button
				v-else-if="quote"
				type="button"
				class="tabular -mr-1.5 ml-auto flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-1.5 text-right leading-tight font-bold break-all hover:bg-elevated focus-visible:outline-2 focus-visible:outline-primary"
				:class="value.length > 15 ? 'text-lg' : value.length > 11 ? 'text-xl sm:text-2xl' : 'text-2xl'"
				:aria-label="$t('common.copyRate', { name: rate.name, value })"
				@click="copy(textOf(quote.rate))"
			>
				{{ value }}
				<UIcon :name="copied ? 'i-lucide-check' : 'i-lucide-copy'" class="size-4.5 shrink-0 text-primary" />
			</button>
			<span v-else class="ml-auto text-sm text-muted">{{ $t('common.unavailable') }}</span>
		</div>

		<div class="flex min-h-5 flex-wrap items-center justify-between gap-x-3 text-xs text-muted">
			<span :class="{ 'font-semibold text-next-text': showsNext }">{{ validity }}</span>
			<span role="status">
				<template v-if="copied">{{ $t('common.copied') }}</template>
				<RateChange v-else-if="quote?.change" :change="quote.change" />
			</span>
		</div>

		<template v-if="nextStartsAt !== null">
			<button
				v-if="other?.quote"
				type="button"
				class="mt-auto flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs focus-visible:outline-2 focus-visible:outline-primary"
				:class="other.period === 'next' ? 'bg-next/10 hover:bg-next/15' : 'bg-elevated hover:bg-accented'"
				@click="$emit('selectPeriod', other.period)"
			>
				<span>
					<span :class="{ 'font-semibold text-next-text': other.period === 'next' }">{{ other.label }}</span>
					· <b class="tabular whitespace-nowrap">{{ textOf(other.quote.rate) }} {{ unit }}</b>
				</span>
				<UIcon name="i-lucide-arrow-left-right" class="size-3.5 shrink-0 text-muted" />
			</button>
			<p v-else class="mt-auto flex min-h-11 items-center rounded-lg bg-elevated/60 px-2.5 text-xs text-muted">
				{{ $t(other ? 'period.currentTodayUnavailable' : quote ? 'period.noNextUsesToday' : 'period.noNext') }}
			</p>
		</template>
	</UCard>
</template>
