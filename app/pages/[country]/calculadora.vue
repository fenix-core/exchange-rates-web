<script setup lang="ts">
import { findCountry } from '#shared/utils/catalog'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const config = useRuntimeConfig().public
const { country, quotes, nextStartsAt, period } = useRateBoard(useActiveCountryCode())

const title = 'Calculadora de dólares, euros y bolívares'
const description = 'Suma y resta montos en bolívares, dólares, euros y USDT en una sola operación, con la tasa del BCV o de Binance P2P. Ejemplo: 100$ + 3000Bs.'
const url = `${config.siteUrl}/${country.code}/calculadora`

useSeoMeta({ title, description, ogTitle: title, ogDescription: description, ogType: 'website', ogUrl: url, twitterCard: 'summary' })
useHead({ link: [{ rel: 'canonical', href: url }] })
</script>

<template>
	<!-- One phone-wide column on every screen, as in the app. On phones it fills the height below the header. -->
	<div class="mx-auto flex min-h-[min(calc(100dvh-4.5rem),46rem)] w-full max-w-[430px] flex-col gap-2 pt-2 sm:pt-4">
		<div class="flex min-h-11 items-center gap-1">
			<UButton :to="`/${country.code}`" icon="i-lucide-arrow-left" color="neutral" variant="ghost" class="-ml-2 size-11 justify-center" aria-label="Volver a las tasas" />
			<h1 class="min-w-0 flex-1 text-base font-bold min-[360px]:text-lg sm:text-xl">
				Calculadora
			</h1>
			<PeriodSwitch v-if="nextStartsAt !== null" v-model="period" :next-starts-at="nextStartsAt" />
		</div>
		<CalculatorPanel :country="country" :quotes="quotes" :period="period" :next-starts-at="nextStartsAt" class="flex-1" />
	</div>
</template>
