<script setup lang="ts">
import { findCountry } from '#shared/utils/catalog'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const { t } = useI18n()
const { country, quotes, pairOf, nextStartsAt, period, status, refresh } = useRateBoard(useActiveCountryCode())

const rates = computed(() => [...country.featured, ...country.otherCurrencies].map(rate => ({ rate, pair: pairOf(rate) })))

// Owned by the calculator, which remembers it; the list beside follows.
const format = ref<NumberFormat>(DEFAULT_NUMBER_FORMAT)

usePageSeo({ title: () => t('calculator.title'), description: () => t('calculator.description') })
</script>

<template>
	<!-- On phones, the screen of the app: it fills the height between the header and the bottom bar. -->
	<div class="flex flex-col gap-2 pt-2 short:gap-1 short:pt-1 max-md:min-h-[min(calc(100dvh-7.5rem),44rem)] md:gap-3 md:pt-4">
		<div class="flex min-h-11 items-center gap-2">
			<!-- No room for it on the narrowest phones; the bottom bar names the page. -->
			<h1 class="min-w-0 flex-1 text-base font-bold max-[345px]:sr-only min-[400px]:text-lg sm:text-2xl">
				{{ $t('nav.calculator') }}
			</h1>
			<PeriodSwitch v-if="nextStartsAt !== null" v-model="period" :next-starts-at="nextStartsAt" class="max-[345px]:flex-1" />
			<RefreshButton :loading="status === 'pending'" class="-ml-1 max-md:-mr-2 max-[345px]:ml-auto" @refresh="refresh()" />
		</div>
		<div class="flex flex-1 items-start gap-6 lg:gap-8">
			<CalculatorPanel v-model:format="format" :country="country" :quotes="quotes" :period="period" :next-starts-at="nextStartsAt" class="mx-auto w-full max-w-[430px] min-w-0 self-stretch md:mx-0 md:min-h-[38rem] md:max-w-none" />
			<RateList :rates="rates" :period="period" :format="format" class="w-72 shrink-0 max-md:hidden lg:w-88" />
		</div>
	</div>
</template>
