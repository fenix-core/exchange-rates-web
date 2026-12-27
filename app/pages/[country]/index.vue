<script setup lang="ts">
import { findCountry } from '#shared/utils/catalog'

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

const otherCurrencies = computed(() => Object.entries(country.otherCurrencies).flatMap(([code, entry]) => {
	const quote = quoteFor(officialQuotes.value[code], period.value)
	return quote ? [{ code, ...entry, quote }] : []
}))

function showNext() {
	period.value = 'next'
	window.scrollTo({ top: 0 })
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
			<h1 class="min-w-0 flex-1 text-lg font-bold sm:text-2xl">
				{{ heading }}
			</h1>
			<!-- Next to the title; on phones it wraps to its own line. -->
			<PeriodSwitch v-if="nextStartsAt !== null" v-model="period" :next-starts-at="nextStartsAt" class="order-last w-full sm:order-none sm:w-auto" />
			<UButton
				icon="i-lucide-refresh-cw"
				color="neutral"
				variant="ghost"
				class="size-11 justify-center"
				aria-label="Actualizar tasas"
				:loading="status === 'pending'"
				@click="refresh()"
			/>
		</div>

		<p v-if="period === 'next' && nextStartsAt !== null" class="rounded-xl bg-primary/10 px-3 py-2 text-sm" role="status">
			Con la tasa del {{ formatDay(nextStartsAt) }}, que aún no está vigente.
		</p>

		<UAlert
			v-if="empty && status !== 'pending'"
			color="warning"
			variant="subtle"
			icon="i-lucide-cloud-off"
			title="No pudimos obtener las tasas"
			description="Las fuentes no respondieron. Reintentaremos en unos minutos."
			:actions="[{ label: 'Reintentar', color: 'neutral', size: 'lg', onClick: () => refresh() }]"
		/>

		<ConversionForm v-model:text="amountText" v-model:direction="direction" :invalid="amount === undefined" />

		<section class="grid grid-cols-1 items-start gap-3 md:grid-cols-2" aria-label="Tasas de cambio">
			<RateCard
				v-for="rate in country.featured"
				:key="`${rate.provider}:${rate.currency}`"
				:rate="rate"
				:pair="pairOf(rate)"
				:period="period"
				:amount="amount ?? null"
				:direction="direction"
				:highest="isHighest(rate.provider, rate.currency)"
				:official="rate.provider === official?.slug"
				:next-starts-at="nextStartsAt"
				:loading="status === 'pending'"
				@show-next="showNext"
			/>
		</section>

		<GapCard :country="country" :quotes="quotes" :period="period" />

		<UCard v-if="otherCurrencies.length" as="section" aria-labelledby="other-currencies" :ui="{ body: 'p-4 sm:p-4' }">
			<h2 id="other-currencies" class="font-semibold">
				Otras divisas del {{ official?.name }}
			</h2>
			<ul class="mt-1 grid grid-cols-1 gap-x-8 text-sm sm:grid-cols-3">
				<li v-for="entry in otherCurrencies" :key="entry.code" class="flex min-h-9 items-center justify-between gap-2">
					<span class="flex flex-wrap items-center gap-x-2">
						<span>{{ entry.name }} <span class="text-muted">{{ entry.symbol }}</span></span>
						<HighestValueTag
							v-if="official && isHighest(official.slug, entry.code)"
							:article="entry.article"
							:rate="entry.quote.rate"
							:next-starts-at="period === 'next' ? nextStartsAt : null"
						/>
					</span>
					<span class="tabular text-right whitespace-nowrap">{{ formatRate(entry.quote.rate) }} Bs</span>
				</li>
			</ul>
		</UCard>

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
