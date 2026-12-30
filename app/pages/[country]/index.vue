<script setup lang="ts">
import { findCountry, type FeaturedRate } from '#shared/utils/catalog'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const { t } = useI18n()
const localePath = useLocalePath()
const { formatDayTime } = useLocalDates()
const { validityOf } = useValidity()
const { country, official, quotes, officialQuotes, pairOf, nextStartsAt, period, highest, readAt, status, refresh } = useRateBoard(useActiveCountryCode())

const DIRECTION_KEY = 'conversion:direction'
const amountText = ref('')
const direction = ref<Direction>('toBase')
const amount = computed(() => parseAmount(amountText.value))

// The direction is remembered; the amount is not.
onMounted(() => {
	try {
		if (localStorage.getItem(DIRECTION_KEY) === 'fromBase') {
			direction.value = 'fromBase'
		}
	}
	catch {
		// Blocked storage: keep the default.
	}
	watch(direction, (value) => {
		try {
			localStorage.setItem(DIRECTION_KEY, value)
		}
		catch {
			// Not critical.
		}
	})
})

const empty = computed(() => country.featured.every((rate) => {
	const { current, next } = pairOf(rate)
	return !current && !next
}))

const isHighest = (provider: string, currency: string) => provider === official?.slug && highest.value?.currency === currency

const kindOf = (rate: FeaturedRate) => country.providers.find(provider => provider.slug === rate.provider)?.kind

const sources = country.providers.filter(provider => provider.url)

const otherRates = computed(() => country.otherCurrencies.filter((rate) => {
	const { current, next } = pairOf(rate)
	return current ?? next
}))
const highestOther = computed(() => otherRates.value.find(rate => isHighest(rate.provider, rate.currency)))

const search = ref('')
/** On phones the search box is hidden behind a button. */
const searchOpen = ref(false)
const searchInput = useTemplateRef('searchInput')
const isSearching = computed(() => search.value.trim() !== '')
const shownRates = computed(() => (isSearching.value ? searchRates([...country.featured, ...otherRates.value], search.value) : country.featured))

function toggleSearch() {
	searchOpen.value = !searchOpen.value
	if (searchOpen.value) {
		nextTick(() => searchInput.value?.inputRef?.focus())
	}
	else {
		search.value = ''
	}
}

function cardProps(rate: FeaturedRate) {
	return {
		rate,
		pair: pairOf(rate),
		period: period.value,
		amount: amount.value ?? null,
		direction: direction.value,
		highest: isHighest(rate.provider, rate.currency),
		official: hasValueDate(kindOf(rate)),
		nextStartsAt: nextStartsAt.value,
		loading: status.value === 'pending',
	}
}

// What is on screen: the rates found, and the amount if there is one.
const message = computed<SharedMessage | null>(() => {
	const rates = shownRates.value.flatMap((rate) => {
		const quote = quoteFor(pairOf(rate), period.value)
		if (!quote) {
			return []
		}
		const [from, to] = direction.value === 'toBase' ? [rate.symbol, 'Bs'] : ['Bs', rate.symbol]
		return [{
			name: rate.per ? `${rate.name} (${unitText(rate)})` : rate.name,
			value: `${formatRate(quote.rate.times(rate.per ?? 1), amount.value ? CONVERTING_DECIMALS : undefined)} Bs`,
			validity: validityOf(pairOf(rate), period.value, hasValueDate(kindOf(rate))),
			conversion: amount.value
				? `${formatQuantity(amount.value)} ${from} = ${formatRate(convert(amount.value, quote.rate, direction.value))} ${to}`
				: undefined,
		}]
	})
	return rates.length ? { lines: [t('share.rates')], rates } : null
})

// Title and description always use the rate in force, never the next one.
const dollarText = computed(() => {
	const dollar = official && officialQuotes.value[official.dollarCurrency]?.current
	return dollar ? `${formatAmount(dollar.rate)} Bs` : ''
})
const heading = computed(() => t('rates.heading'))
usePageSeo({
	title: () => (dollarText.value ? t('rates.title', { rate: dollarText.value }) : heading.value),
	description: () => (dollarText.value ? t('rates.description', { rate: dollarText.value }) : t('rates.descriptionEmpty')),
})

useHead({
	script: computed(() => {
		const specifications = Object.values(officialQuotes.value)
			.flatMap(pair => pair.current ?? [])
			.map(quote => ({
				'@type': 'ExchangeRateSpecification',
				'currency': quote.currency,
				'currentExchangeRate': {
					'@type': 'UnitPriceSpecification',
					'price': quote.rate.toString(),
					'priceCurrency': country.baseCurrency,
				},
			}))
		if (!specifications.length) {
			return []
		}
		return [{
			type: 'application/ld+json',
			innerHTML: JSON.stringify({
				'@context': 'https://schema.org',
				'@type': 'WebPage',
				'name': heading.value,
				'about': { '@type': 'Organization', 'name': 'Banco Central de Venezuela' },
				'mainEntity': specifications,
			}),
		}]
	}),
})
</script>

<template>
	<div class="flex flex-col gap-3 pt-4">
		<div class="flex flex-wrap items-center gap-x-2">
			<h1 class="min-w-0 flex-1 text-base font-bold min-[400px]:text-lg sm:text-2xl">
				{{ heading }}
			</h1>
			<!-- Next to the title; on phones it wraps to its own line. -->
			<PeriodSwitch v-if="nextStartsAt !== null" v-model="period" :next-starts-at="nextStartsAt" class="order-last w-full sm:order-none sm:w-auto" />
			<UButton
				:icon="searchOpen ? 'i-lucide-x' : 'i-lucide-search'"
				color="neutral"
				variant="ghost"
				class="size-11 justify-center md:hidden"
				:aria-label="$t(searchOpen ? 'rates.closeSearch' : 'rates.openSearch')"
				:aria-expanded="searchOpen"
				@click="toggleSearch"
			/>
			<ShareButton :message="message" />
			<RefreshButton :loading="status === 'pending'" @refresh="refresh()" />
		</div>

		<UAlert
			v-if="empty && status !== 'pending'"
			color="warning"
			variant="subtle"
			icon="i-lucide-cloud-off"
			:title="$t('rates.emptyTitle')"
			:description="$t('rates.emptyText')"
			:actions="[{ label: $t('common.retry'), color: 'neutral', size: 'lg', onClick: () => refresh() }]"
		/>

		<div class="flex flex-col gap-2 md:flex-row md:items-start">
			<UInput
				ref="searchInput"
				v-model="search"
				size="lg"
				icon="i-lucide-search"
				autocomplete="off"
				enterkeyhint="search"
				:placeholder="$t('rates.searchPlaceholder')"
				:aria-label="$t('rates.searchLabel')"
				class="md:w-56"
				:class="{ 'max-md:hidden': !searchOpen }"
				:ui="{ base: 'min-h-11 pe-11 text-base', trailing: 'pe-1' }"
				@keydown.esc="search = ''"
			>
				<template v-if="search" #trailing>
					<UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" :aria-label="$t('common.clearSearch')" @click="search = ''" />
				</template>
			</UInput>
			<ConversionForm v-model:text="amountText" v-model:direction="direction" :invalid="amount === undefined" class="flex-1" />
		</div>

		<section :aria-label="$t('common.rates')">
			<h2 class="sr-only">
				{{ $t('common.rates') }}
			</h2>
			<p class="sr-only" role="status">
				{{ isSearching ? $t('common.results', shownRates.length) : '' }}
			</p>
			<div v-if="shownRates.length" class="grid auto-rows-fr grid-cols-1 gap-2 md:grid-cols-2 md:gap-3">
				<RateCard v-for="rate in shownRates" :key="`${rate.provider}:${rate.currency}`" v-bind="cardProps(rate)" @select-period="period = $event">
					<template v-if="kindOf(rate) === 'average'" #info="{ quote }">
						<AverageTag :quote="quote" :featured="country.featured" />
					</template>
					<template v-else-if="kindOf(rate) === 'cross'" #info="{ quote }">
						<CrossRateTag :quote="quote" :rate="rate" />
					</template>
				</RateCard>
			</div>
			<div v-else class="flex flex-col items-center gap-2 rounded-lg py-8 text-sm text-muted ring ring-default">
				<p>{{ $t('common.noRates', { query: search.trim() }) }}</p>
				<UButton :label="$t('rates.showAll')" variant="soft" class="min-h-11" @click="search = ''" />
			</div>
		</section>

		<template v-if="!isSearching">
			<GapCard :country="country" :quotes="quotes" :period="period" />

			<OtherRates
				v-if="otherRates.length"
				:title="$t('rates.others')"
				:count="otherRates.length"
				:summary="otherRates.map(rate => rate.name).join(' · ')"
			>
				<template v-if="highestOther" #collapsed>
					<HighestValueTag
						:article="highestOther.article"
						:rate="highest!.rate"
						:next-starts-at="period === 'next' ? nextStartsAt : null"
					/>
				</template>
				<RateCard v-for="rate in otherRates" :key="rate.currency" v-bind="cardProps(rate)" @select-period="period = $event">
					<template v-if="kindOf(rate) === 'cross'" #info="{ quote }">
						<CrossRateTag :quote="quote" :rate="rate" />
					</template>
				</RateCard>
			</OtherRates>
		</template>

		<p class="text-xs text-muted">
			<template v-if="readAt !== null">
				{{ $t('rates.readAt', { time: formatDayTime(readAt) }) }}
			</template>
			{{ $t('rates.sources') }}
			<template v-for="(provider, index) in sources" :key="provider.slug">
				<template v-if="index">{{ index === sources.length - 1 ? ` ${$t('rates.and')} ` : ', ' }}</template><a :href="provider.url" class="text-default underline" target="_blank" rel="noopener">{{ provider.name }}</a>
			</template>.
			{{ $t('rates.independent') }}
		</p>

		<AdSlot name="inFeed" />

		<section class="flex flex-col gap-2 text-sm text-muted">
			<h2 class="text-base font-semibold text-default">
				{{ $t('rates.whichTitle') }}
			</h2>
			<i18n-t keypath="rates.whichText" tag="p" scope="global">
				<template #bcv>
					<strong>{{ $t('rates.whichBcv') }}</strong>
				</template>
				<template #binance>
					<strong>Binance P2P</strong>
				</template>
				<template #average>
					<strong>{{ $t('rates.whichAverage') }}</strong>
				</template>
			</i18n-t>
			<i18n-t keypath="rates.calculatorText" tag="p" scope="global">
				<template #calculator>
					<NuxtLink :to="localePath({ name: 'country-calculadora', params: { country: country.code } })" class="text-default underline">{{ $t('rates.calculatorLink') }}</NuxtLink>
				</template>
				<template #example>
					<span class="font-mono">100$ + 1000Bs</span>
				</template>
			</i18n-t>
		</section>

		<AdSlot name="bottom" />
	</div>
</template>
