<script setup lang="ts">
import { findCountry, type FeaturedRate } from '#shared/utils/catalog'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const { t } = useI18n()
const { validityOf } = useValidity()
const { sentenceOf, convertedText, equivalenceOf } = useComparison()
const { country, pairOf, nextStartsAt, period, status, refresh } = useRateBoard(useActiveCountryCode())
const { rates, options, kindOf, codeOf } = useRateChoices(country, pairOf, period)

const known = rates.map(codeOf)
const rateOf = (code: string) => rates.find(rate => codeOf(rate) === code)!
const quoteOf = (rate: FeaturedRate) => quoteFor(pairOf(rate), period.value)
const isOfficial = (rate: FeaturedRate) => hasValueDate(kindOf(rate))

// --- The two rates, remembered on the device ---------------------------------------

const PAIR_KEY = 'comparison:pair'
const parallelRate = country.featured.find(rate => kindOf(rate) === 'parallel') ?? country.featured[1]!
const pair = ref<Pair>({ rate: codeOf(parallelRate), base: codeOf(country.featured[0]!) })
const choose = (side: keyof Pair, code: string) => (pair.value = choosePair(pair.value, side, code))

const rate = computed(() => rateOf(pair.value.rate))
const base = computed(() => rateOf(pair.value.base))
const baseQuote = computed(() => quoteOf(base.value))
const others = computed(() => rates.filter(entry => entry !== base.value).map(entry => ({
	code: codeOf(entry),
	rate: entry,
	pair: pairOf(entry),
	official: isOfficial(entry),
})))

onMounted(() => {
	try {
		pair.value = parsePair(localStorage.getItem(PAIR_KEY), known) ?? pair.value
	}
	catch {
		// Blocked storage: keep the default.
	}
	watch(pair, (value) => {
		try {
			localStorage.setItem(PAIR_KEY, `${value.rate}:${value.base}`)
		}
		catch {
			// Not critical.
		}
	})
})

// --- Two rates, or all of them against one: never both on screen ----------------------

const mode = ref<'pair' | 'all'>('pair')
const pairView = useTemplateRef('pairView')
function openPair(code: string) {
	choose('rate', code)
	mode.value = 'pair'
	// The row pressed is gone: the focus goes to what it opened.
	nextTick(() => {
		pairView.value?.focus({ preventScroll: true })
		window.scrollTo({ top: 0 })
	})
}

// --- Quantity -------------------------------------------------------------------

/** The same in both views. */
const quantity = shallowRef(new Decimal(100))

// --- Share --------------------------------------------------------------------------

const sentenceWithPercent = (entry: FeaturedRate, change: RateChange) =>
	`${sentenceOf(entry, base.value, change)}${change.percent ? ` (${formatSigned(change.percent)} %)` : ''}`

const message = computed<SharedMessage | null>(() => {
	const against = baseQuote.value
	const compared = (mode.value === 'pair' ? [rate.value] : others.value.map(other => other.rate)).flatMap((entry) => {
		const quote = quoteOf(entry)
		return quote ? { entry, quote } : []
	})
	if (!against || !compared.length) {
		return null
	}
	const lines = compared.map(({ entry, quote }) => sentenceWithPercent(entry, compareRates(against.rate, quote.rate)))
	if (mode.value === 'pair') {
		const { entry, quote } = compared[0]!
		lines.push(...[
			equivalenceOf(quantity.value, entry, quote, base.value, against),
			equivalenceOf(quantity.value, base.value, against, entry, quote),
		].filter(line => line !== null))
	}
	if (mode.value === 'all') {
		const worth = compared.map(({ entry, quote }) => `${entry.name}: ${convertedText(quantity.value, base.value, against, entry, quote)}`)
		lines.push('', `${formatQuantity(quantity.value)} ${base.value.symbol} (${base.value.name}) = ${formatMoney(against.rate.times(quantity.value))} Bs`, ...worth)
	}
	return {
		lines,
		rates: [{ entry: base.value, quote: against }, ...compared].map(({ entry, quote }) => ({
			name: entry.name,
			value: `${formatRate(quote.rate)} Bs`,
			validity: validityOf(pairOf(entry), period.value, isOfficial(entry)),
			conversion: mode.value === 'pair' ? `${formatQuantity(quantity.value)} ${entry.symbol} = ${formatMoney(quote.rate.times(quantity.value))} Bs` : undefined,
		})),
	}
})

// --- Title, always with the rates in force ----------------------------------------

const gap = computed(() => {
	const [official, parallel] = (['official', 'parallel'] as const).map((kind) => {
		const provider = country.providers.find(entry => entry.kind === kind)
		return provider && pairOf({ provider: provider.slug, currency: provider.dollarCurrency }).current?.rate
	})
	const percent = official && parallel && compareRates(official, parallel).percent
	return percent ? formatMoney(percent) : null
})
usePageSeo({
	title: () => (gap.value ? t('comparison.titleToday', { percent: gap.value }) : t('comparison.title')),
	description: () => t('comparison.description'),
})
</script>

<template>
	<div class="flex flex-col gap-3 pt-4">
		<div class="flex flex-wrap items-center gap-x-2">
			<h1 class="min-w-0 flex-1 text-base font-bold min-[400px]:text-lg sm:text-2xl">
				{{ $t('comparison.heading') }}
			</h1>
			<!-- Next to the title; on phones it wraps to its own line, as on the rates page. -->
			<PeriodSwitch v-if="nextStartsAt !== null" v-model="period" :next-starts-at="nextStartsAt" class="order-last w-full sm:order-none sm:w-auto" />
			<ShareButton :message="message" />
			<RefreshButton :loading="status === 'pending'" @refresh="refresh()" />
		</div>

		<SegmentedControl
			v-model="mode"
			class="sm:self-start"
			:label="$t('comparison.mode')"
			:options="[
				{ value: 'pair', label: $t('comparison.two') },
				{ value: 'all', label: $t('comparison.allOfThem') },
			]"
		/>

		<div v-if="mode === 'pair'" ref="pairView" tabindex="-1" class="flex flex-col gap-3 outline-none">
			<!-- On phones, one above the other: side by side, the names would be cut. -->
			<div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
				<CurrencyPicker :model-value="pair.rate" :label="$t('comparison.compare')" :options="options" wide @update:model-value="choose('rate', $event)" />
				<UButton
					icon="i-lucide-arrow-up-down"
					color="neutral"
					variant="outline"
					class="row-span-2 size-11 justify-center sm:row-span-1 sm:rotate-90"
					:aria-label="$t('comparison.swap')"
					@click="choose('rate', pair.base)"
				/>
				<CurrencyPicker :model-value="pair.base" :label="$t('comparison.against')" :options="options" wide @update:model-value="choose('base', $event)" />
			</div>
			<ComparisonCard
				v-if="baseQuote"
				:rate="rate"
				:pair="pairOf(rate)"
				:base="base"
				:base-pair="pairOf(base)"
				:quantity="quantity"
				:period="period"
				:official="isOfficial(rate)"
				:base-official="isOfficial(base)"
			>
				<QuantityInput v-model="quantity" class="sm:max-w-56" />
			</ComparisonCard>
		</div>

		<template v-else>
			<div class="grid gap-2 sm:grid-cols-2">
				<CurrencyPicker :model-value="pair.base" :label="$t('comparison.allAgainst')" :options="options" wide @update:model-value="choose('base', $event)" />
				<QuantityInput v-model="quantity" />
			</div>
			<ComparisonList v-if="baseQuote" :quantity="quantity" :rates="others" :base="base" :base-quote="baseQuote" :period="period" @choose="openPair" />
		</template>
		<UAlert
			v-if="!baseQuote && status !== 'pending'"
			color="warning"
			variant="subtle"
			icon="i-lucide-cloud-off"
			:title="$t(nextStartsAt !== null && period === 'current' ? 'comparison.baseMissingNext' : 'comparison.baseMissing', { base: base.article })"
		/>
	</div>
</template>
