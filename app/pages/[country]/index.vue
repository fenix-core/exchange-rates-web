<script setup lang="ts">
import { findCountry, type FeaturedRate } from '#shared/utils/catalog'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const config = useRuntimeConfig().public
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

const isAverage = (rate: FeaturedRate) => country.providers.some(provider => provider.slug === rate.provider && provider.kind === 'average')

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
		official: rate.provider === official?.slug,
		nextStartsAt: nextStartsAt.value,
		loading: status.value === 'pending',
	}
}

// Title and description always use the rate in force, never the next one.
const dollarText = computed(() => {
	const dollar = official && officialQuotes.value[official.dollarCurrency]?.current
	return dollar ? `${formatAmount(dollar.rate)} Bs` : ''
})
const heading = 'Dólar BCV hoy en Venezuela'
const title = computed(() => (dollarText.value ? `Dólar BCV hoy: ${dollarText.value}` : heading))
const description = computed(() => dollarText.value
	? `Dólar BCV hoy: ${dollarText.value}. Compara con el euro BCV, Binance P2P y el dólar promedio, y calcula montos en dólares, euros y bolívares.`
	: 'Tasa oficial del BCV, dólar Binance P2P y dólar promedio en Venezuela, con calculadora de dólares, euros y bolívares.')

useSeoMeta({
	title,
	description,
	ogTitle: title,
	ogDescription: description,
	ogType: 'website',
	ogUrl: `${config.siteUrl}/${country.code}`,
	twitterCard: 'summary',
})

useHead({
	link: [{ rel: 'canonical', href: `${config.siteUrl}/${country.code}` }],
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
				'name': heading,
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
				:aria-label="searchOpen ? 'Cerrar el buscador' : 'Buscar una divisa'"
				:aria-expanded="searchOpen"
				@click="toggleSearch"
			/>
			<RefreshButton :loading="status === 'pending'" @refresh="refresh()" />
		</div>

		<UAlert
			v-if="empty && status !== 'pending'"
			color="warning"
			variant="subtle"
			icon="i-lucide-cloud-off"
			title="No pudimos obtener las tasas"
			description="Las fuentes no respondieron. Reintentaremos en unos minutos."
			:actions="[{ label: 'Reintentar', color: 'neutral', size: 'lg', onClick: () => refresh() }]"
		/>

		<div class="flex flex-col gap-2 md:flex-row md:items-start">
			<UInput
				ref="searchInput"
				v-model="search"
				size="lg"
				icon="i-lucide-search"
				autocomplete="off"
				enterkeyhint="search"
				placeholder="Buscar divisa"
				aria-label="Buscar una divisa por nombre, código o fuente"
				class="md:w-56"
				:class="{ 'max-md:hidden': !searchOpen }"
				:ui="{ base: 'min-h-11 pe-11 text-base', trailing: 'pe-1' }"
				@keydown.esc="search = ''"
			>
				<template v-if="search" #trailing>
					<UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" aria-label="Borrar búsqueda" @click="search = ''" />
				</template>
			</UInput>
			<ConversionForm v-model:text="amountText" v-model:direction="direction" :invalid="amount === undefined" class="flex-1" />
		</div>

		<section aria-label="Tasas de cambio">
			<h2 class="sr-only">
				Tasas de cambio
			</h2>
			<p class="sr-only" role="status">
				{{ isSearching ? `${shownRates.length} ${shownRates.length === 1 ? 'resultado' : 'resultados'}` : '' }}
			</p>
			<div v-if="shownRates.length" class="grid auto-rows-fr grid-cols-1 gap-3 md:grid-cols-2">
				<RateCard v-for="rate in shownRates" :key="`${rate.provider}:${rate.currency}`" v-bind="cardProps(rate)" @select-period="period = $event">
					<template v-if="isAverage(rate)" #info="{ quote }">
						<AverageTag :quote="quote" :featured="country.featured" />
					</template>
				</RateCard>
			</div>
			<div v-else class="flex flex-col items-center gap-2 rounded-lg py-8 text-sm text-muted ring ring-default">
				<p>No hay tasas para «{{ search.trim() }}».</p>
				<UButton label="Ver todas" variant="soft" class="min-h-11" @click="search = ''" />
			</div>
		</section>

		<template v-if="!isSearching">
			<GapCard :country="country" :quotes="quotes" :period="period" />

			<OtherRates
				v-if="otherRates.length"
				:title="`Otras divisas del ${official?.name}`"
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
				<RateCard v-for="rate in otherRates" :key="rate.currency" v-bind="cardProps(rate)" @select-period="period = $event" />
			</OtherRates>
		</template>

		<p class="text-xs text-muted">
			<template v-if="readAt !== null">
				Leído el {{ formatDayTime(readAt) }}, hora de Caracas.
			</template>
			Fuentes:
			<template v-for="(provider, index) in country.providers.filter(entry => entry.url)" :key="provider.slug">
				<template v-if="index"> y </template><a :href="provider.url" class="text-default underline" target="_blank" rel="noopener">{{ provider.name }}</a>
			</template>.
			Sitio independiente, sin afiliación con el BCV, organismos públicos ni Binance.
		</p>

		<AdSlot name="inFeed" />

		<section class="flex flex-col gap-2 text-sm text-muted">
			<h2 class="text-base font-semibold text-default">
				¿Qué tasa usar?
			</h2>
			<p>
				La <strong>tasa BCV</strong> es la oficial publicada por el Banco Central de Venezuela y es la referencia
				legal para precios y facturación. <strong>Binance P2P</strong> refleja el precio del USDT entre particulares
				(mercado paralelo) y el <strong>dólar promedio</strong> es la media simple de ambas.
			</p>
			<p>
				Usa la <NuxtLink :to="`/${country.code}/calculadora`" class="text-default underline">calculadora</NuxtLink> para combinar montos, por ejemplo
				<span class="font-mono">100$ + 1000Bs</span>, y obtener el total en la moneda que elijas.
			</p>
		</section>

		<AdSlot name="bottom" />
	</div>
</template>
