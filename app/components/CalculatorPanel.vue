<script setup lang="ts">
import type { CountryEntry } from '#shared/utils/catalog'
import type { ProviderRates } from '~/composables/useCountryRates'

const props = defineProps<{
	country: CountryEntry
	rates: ProviderRates | null | undefined
}>()

const STORAGE_KEY = 'calculator:last'

const expression = ref('')
const dollarProvider = ref(props.country.providers[0]?.slug ?? '')
const defaultCurrency = ref('USD')
const input = useTemplateRef<{ inputRef?: HTMLInputElement }>('input')
const copied = ref(false)

onMounted(() => {
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
		if (saved) {
			expression.value = saved.expression ?? ''
			dollarProvider.value = saved.dollarProvider ?? dollarProvider.value
			defaultCurrency.value = saved.defaultCurrency ?? defaultCurrency.value
		}
	}
	catch {
		// Private mode / blocked storage: start empty.
	}
})

watch([expression, dollarProvider, defaultCurrency], () => {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify({
			expression: expression.value,
			dollarProvider: dollarProvider.value,
			defaultCurrency: defaultCurrency.value,
		}))
	}
	catch {
		// Not critical.
	}
})

const calculatorRates = computed(() => buildCalculatorRates(props.country, props.rates ?? {}, dollarProvider.value))

const outcome = computed(() => {
	if (!expression.value.trim()) {
		return null
	}
	try {
		return {
			result: evaluateExpression(expression.value, {
				baseCurrency: props.country.baseCurrency,
				defaultCurrency: defaultCurrency.value,
				currencies: props.country.currencies,
				rates: calculatorRates.value,
			}),
			error: null,
		}
	}
	catch (error) {
		return { result: null, error: error instanceof CalculatorError ? error.message : 'No se pudo calcular' }
	}
})

const currencyByCode = computed(() => Object.fromEntries(props.country.currencies.map(currency => [currency.code, currency])))

// Headline: dollars = bolívares, plus any other currency the user typed.
const lines = computed(() => {
	const result = outcome.value?.result
	if (!result) {
		return []
	}
	const order = ['USD', props.country.baseCurrency, ...result.usedCurrencies, ...Object.keys(result.totals)]
	const seen = new Set<string>()
	return order
		.filter(code => result.totals[code] && !seen.has(code) && seen.add(code))
		.map(code => ({
			code,
			symbol: currencyByCode.value[code]?.symbol ?? code,
			amount: formatAmount(result.totals[code]!),
			primary: code === 'USD' || code === props.country.baseCurrency,
		}))
})

const headline = computed(() => {
	const primary = lines.value.filter(line => line.primary)
	return primary.map(line => `${line.amount} ${line.symbol}`).join(' = ')
})

const QUICK_KEYS = ['$', 'Bs', '€', '+', '-', '×', '÷', '(', ')']

function insert(text: string) {
	const element = input.value?.inputRef
	const value = expression.value
	const start = element?.selectionStart ?? value.length
	const end = element?.selectionEnd ?? value.length
	expression.value = value.slice(0, start) + text + value.slice(end)
	nextTick(() => {
		element?.focus()
		element?.setSelectionRange(start + text.length, start + text.length)
	})
}

async function copyResult() {
	if (!headline.value) {
		return
	}
	try {
		await navigator.clipboard.writeText(headline.value)
		copied.value = true
		setTimeout(() => (copied.value = false), 1500)
	}
	catch {
		// Clipboard denied: nothing else to do.
	}
}

const dollarOptions = computed(() => props.country.providers)
</script>

<template>
	<div class="flex flex-col gap-4">
		<UInput
			ref="input"
			v-model="expression"
			size="xl"
			autofocus
			inputmode="text"
			autocomplete="off"
			spellcheck="false"
			placeholder="Ej: 100$ + 1000Bs"
			aria-label="Operación"
			class="w-full"
			:ui="{ base: 'tabular font-mono' }"
		>
			<template v-if="expression" #trailing>
				<UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" aria-label="Borrar" @click="expression = ''" />
			</template>
		</UInput>

		<div class="grid grid-cols-5 gap-1 sm:grid-cols-9">
			<UButton
				v-for="key in QUICK_KEYS"
				:key="key"
				:label="key"
				color="neutral"
				variant="soft"
				size="lg"
				class="justify-center"
				@click="insert(key === 'Bs' ? 'Bs' : key)"
			/>
		</div>

		<div class="rounded-lg bg-elevated p-4" aria-live="polite">
			<template v-if="outcome?.result">
				<div class="flex items-start justify-between gap-2">
					<p class="tabular text-2xl font-bold break-words">
						{{ headline }}
					</p>
					<UButton
						:icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
						color="neutral"
						variant="ghost"
						aria-label="Copiar resultado"
						@click="copyResult"
					/>
				</div>
				<ul class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
					<li v-for="line in lines.filter(entry => !entry.primary)" :key="line.code" class="tabular">
						{{ line.amount }} {{ line.symbol }}
					</li>
				</ul>
				<p class="mt-2 text-xs text-dimmed">
					Interpretado como: <span class="font-mono">{{ outcome.result.interpretation }}</span>
				</p>
			</template>
			<p v-else-if="outcome?.error" class="text-sm text-error">
				{{ outcome.error }}
			</p>
			<p v-else class="text-sm text-muted">
				Suma, resta, multiplica o divide montos en distintas monedas: <span class="font-mono">100$ + 1000Bs</span>,
				<span class="font-mono">3 × 25$</span>, <span class="font-mono">(50€ + 20$) / 2</span>.
			</p>
		</div>

		<div class="flex flex-col gap-2">
			<p class="text-xs font-medium text-muted">
				Tasa del dólar
			</p>
			<div class="flex flex-wrap gap-1">
				<UButton
					v-for="provider in dollarOptions"
					:key="provider.slug"
					:label="provider.name"
					size="sm"
					:color="dollarProvider === provider.slug ? 'primary' : 'neutral'"
					:variant="dollarProvider === provider.slug ? 'solid' : 'outline'"
					@click="dollarProvider = provider.slug"
				/>
			</div>
		</div>

		<div class="flex flex-col gap-2">
			<p class="text-xs font-medium text-muted">
				Números sin moneda se leen como
			</p>
			<div class="flex gap-1">
				<UButton
					v-for="code in ['USD', country.baseCurrency]"
					:key="code"
					:label="currencyByCode[code]?.name ?? code"
					size="sm"
					:color="defaultCurrency === code ? 'primary' : 'neutral'"
					:variant="defaultCurrency === code ? 'solid' : 'outline'"
					@click="defaultCurrency = code"
				/>
			</div>
		</div>

		<p class="text-xs text-dimmed">
			El euro y demás divisas usan la tasa oficial; el USDT, la de Binance P2P. Resultado referencial.
		</p>
	</div>
</template>
