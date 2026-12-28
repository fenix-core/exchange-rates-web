<script setup lang="ts">
import { findCountry, type FeaturedRate } from '#shared/utils/catalog'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const { t } = useI18n()
const { validityLine } = useValidity()
const { country, official, pairOf, nextStartsAt, period, status, refresh } = useRateBoard(useActiveCountryCode())

const keyOf = (rate: FeaturedRate) => `${rate.provider}:${rate.currency}`
const isOfficial = (rate: FeaturedRate) => rate.provider === official?.slug
const quoteOf = (rate: FeaturedRate) => quoteFor(pairOf(rate), period.value)

// --- Base, remembered on the device ---------------------------------------------

const BASE_KEY = 'comparison:base'
const baseKey = ref(keyOf(country.featured[0]!))
const base = computed(() => country.featured.find(rate => keyOf(rate) === baseKey.value)!)
const baseQuote = computed(() => quoteOf(base.value))
const others = computed(() => country.featured.filter(rate => rate !== base.value))

onMounted(() => {
	try {
		const stored = localStorage.getItem(BASE_KEY)
		if (stored && country.featured.some(rate => keyOf(rate) === stored)) {
			baseKey.value = stored
		}
	}
	catch {
		// Blocked storage: keep the default.
	}
	watch(baseKey, (value) => {
		try {
			localStorage.setItem(BASE_KEY, value)
		}
		catch {
			// Not critical.
		}
	})
})

const options = computed(() => country.featured.map((rate) => {
	const quote = quoteOf(rate)
	return {
		code: keyOf(rate),
		symbol: rate.icon ?? rate.symbol,
		color: rate.color,
		name: rate.name,
		source: rate.source,
		value: quote ? `${formatRate(quote.rate)} Bs` : t('common.unavailable'),
		keywords: rate.keywords ?? [],
	}
}))

// --- Quantity -------------------------------------------------------------------

const DEFAULT_QUANTITY = '100'
const quantityText = ref(DEFAULT_QUANTITY)
const parsed = computed(() => parseAmount(quantityText.value))
/** While something that is not a number is written, the last one stays. */
const quantity = shallowRef(new Decimal(DEFAULT_QUANTITY))
watch(parsed, (value) => {
	if (value !== undefined) {
		quantity.value = value ?? new Decimal(DEFAULT_QUANTITY)
	}
})
function restoreQuantity() {
	if (parsed.value === null) {
		quantityText.value = DEFAULT_QUANTITY
	}
}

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
		<div class="flex min-h-11 items-center gap-2">
			<!-- No room for it on the narrowest phones; the bottom bar names the page. -->
			<h1 class="min-w-0 flex-1 text-base font-bold max-[345px]:sr-only min-[400px]:text-lg sm:text-2xl">
				{{ $t('comparison.heading') }}
			</h1>
			<PeriodSwitch v-if="nextStartsAt !== null" v-model="period" :next-starts-at="nextStartsAt" class="max-[345px]:flex-1" />
			<RefreshButton :loading="status === 'pending'" class="-ml-1 max-md:-mr-2 max-[345px]:ml-auto" @refresh="refresh()" />
		</div>

		<div class="flex flex-col gap-1">
			<div class="flex flex-wrap items-stretch gap-2">
				<CurrencyPicker v-model="baseKey" :label="$t('comparison.against')" :options="options" />
				<UInput
					v-model="quantityText"
					size="lg"
					inputmode="decimal"
					autocomplete="off"
					:aria-label="$t('comparison.quantity')"
					:aria-invalid="parsed === undefined"
					aria-describedby="quantity-hint"
					:color="parsed === undefined ? 'error' : 'primary'"
					:highlight="parsed === undefined"
					class="min-w-32 flex-1 sm:max-w-56"
					:ui="{ base: 'tabular min-h-11 ps-22 text-right text-base' }"
					@blur="restoreQuantity"
				>
					<template #leading>
						<span class="text-xs text-muted">{{ $t('comparison.quantity') }}</span>
					</template>
				</UInput>
			</div>
			<p id="quantity-hint" class="text-xs" :class="parsed === undefined ? 'text-error' : 'text-muted'" role="status">
				{{ $t(parsed === undefined ? 'conversion.invalid' : 'comparison.quantityHint') }}
			</p>
			<p v-if="baseQuote" class="text-xs" :class="period === 'next' && pairOf(base).next ? 'font-semibold text-next-text' : 'text-muted'">
				{{ base.name }} · {{ validityLine(pairOf(base), period, isOfficial(base)) }}
			</p>
		</div>

		<div v-if="baseQuote" class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
			<ComparisonCard
				v-for="rate in others"
				:key="keyOf(rate)"
				:rate="rate"
				:pair="pairOf(rate)"
				:base="base"
				:base-pair="pairOf(base)"
				:quantity="quantity"
				:period="period"
				:official="isOfficial(rate)"
			/>
		</div>
		<UAlert
			v-else-if="status !== 'pending'"
			color="warning"
			variant="subtle"
			icon="i-lucide-cloud-off"
			:title="$t(nextStartsAt !== null && period === 'current' ? 'comparison.baseMissingNext' : 'comparison.baseMissing', { base: base.article })"
		/>
	</div>
</template>
