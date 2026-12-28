<script setup lang="ts">
// Same screen as the calculator of the mobile app (its spec 06 and mockup).
import type { CountryEntry } from '#shared/utils/catalog'

const props = defineProps<{
	country: CountryEntry
	quotes: CountryQuotes
	period: Period
	nextStartsAt: number | null
}>()

const format = defineModel<NumberFormat>('format', { required: true })

const { currencies, baseCurrency } = props.country
const mainCurrencies = currencies.filter(currency => !currency.isExtra)
const currencyOf = (code: string) => currencies.find(currency => currency.code === code)!

// --- State, remembered on the device ------------------------------------------

const state = reactive(defaultCalculatorState(props.country))

onMounted(() => {
	try {
		Object.assign(state, parseCalculatorState(localStorage.getItem(CALCULATOR_STORAGE_KEY), props.country))
		write(state.expression)
	}
	catch {
		// Private mode / blocked storage: start empty.
	}
	watch(state, () => {
		try {
			localStorage.setItem(CALCULATOR_STORAGE_KEY, serializeCalculatorState(state))
		}
		catch {
			// Not critical.
		}
	})
})

watch(() => ({ ...state.format }), chosen => (format.value = chosen))
const decimals = computed({
	get: () => (state.format.decimals === 4 ? '4' : '2'),
	set: value => (state.format.decimals = value === '4' ? 4 : 2),
})
/** Everything below works with `1.234,56`; this writes it as chosen. */
const localized = (text: string) => swapSeparators(text, state.format.separator)
const typed = computed({
	get: () => localized(state.expression),
	set: text => (state.expression = localized(text)),
})

// --- Result -------------------------------------------------------------------

const rates = computed(() => buildCalculatorRates(props.country, props.quotes, state.dollarProvider, props.period))

const context = computed(() => ({ baseCurrency, defaultCurrency: state.defaultCurrency, currencies, rates: rates.value }))
function evaluate(text: string): CalculatorResult {
	return evaluateExpression(toGrammar(text), context.value)
}

const outcome = computed<{ result?: CalculatorResult, error?: string }>(() => {
	if (!state.expression.trim()) {
		return {}
	}
	try {
		return { result: evaluate(state.expression) }
	}
	catch (error) {
		return { error: error instanceof CalculatorError ? error.message : 'No se pudo calcular' }
	}
})

// While an expression is being written, the last total stays, dimmed.
const lastValid = ref('')
watch(() => state.expression, (text) => {
	if (!text.trim() || outcome.value.result) {
		lastValid.value = text
	}
})
const shown = computed(() => {
	if (outcome.value.result || !lastValid.value.trim()) {
		return outcome.value.result
	}
	try {
		return evaluate(lastValid.value)
	}
	catch {
		return undefined
	}
})

const currency = computed(() => (state.currency === baseCurrency || rates.value[state.currency] ? state.currency : baseCurrency))
const hasRate = (code: string) => code === baseCurrency || Boolean(rates.value[code])
const isNegative = computed(() => shown.value !== undefined && shown.value.totalBase.isNegative() && !shown.value.totalBase.isZero())

function amountIn(code: string): string {
	if (!hasRate(code)) {
		return 'No disponible'
	}
	return localized(formatMoney(shown.value?.totals[code] ?? new Decimal(0), state.format.decimals))
}
const withSymbol = (code: string) => `${amountIn(code)} ${currencyOf(code).symbol}`
const total = computed(() => withSymbol(currency.value))
const totalSize = computed(() => {
	const { length } = total.value
	return length > 22 ? 'text-[17px]' : length > 19 ? 'text-[22px]' : length > 14 ? 'text-[27px]' : 'text-[34px]'
})

// --- Messages -----------------------------------------------------------------

const notice = ref('')
const showError = ref(false)
const announcement = ref('')
let settleTimer: ReturnType<typeof setTimeout> | undefined
watch(() => [state.expression, props.period, state.dollarProvider, state.currency], () => {
	showError.value = false
	clearTimeout(settleTimer)
	settleTimer = setTimeout(() => {
		showError.value = true
		announcement.value = outcome.value.result ? `Total: ${total.value}` : ''
	}, 800)
})
onBeforeUnmount(() => clearTimeout(settleTimer))

const reading = computed<{ text: string, isError?: boolean }>(() => {
	if (notice.value) {
		return { text: notice.value, isError: Boolean(outcome.value.error) }
	}
	if (outcome.value.result) {
		const { interpretation } = outcome.value.result
		return { text: hasDoubtfulNumber(state.expression, interpretation) ? localized(`Se lee ${interpretation.replaceAll('-', '−')}`) : '' }
	}
	if (!outcome.value.error) {
		return { text: 'Por ejemplo: 100$ + 3000Bs o 50USD' }
	}
	return showError.value && !isIncomplete(state.expression, currencies)
		? { text: localized(outcome.value.error), isError: true }
		: { text: '…' }
})

// An amount without currency takes the default one. Without a rate for it there
// is no result, so the choice has to stay in sight.
const isDefaultUsed = computed(() => !notice.value && (outcome.value.result
	? usesDefaultCurrency(toGrammar(state.expression), context.value)
	: Boolean(state.expression.trim()) && !hasRate(state.defaultCurrency)))

const dollarProvider = computed(() => props.country.providers.find(provider => provider.slug === state.dollarProvider)!)
/** "Dólar BCV", "Euro BCV", "USDT": as in the list of rates. */
function rateName(code: string): string {
	return code === 'USD'
		? `Dólar ${dollarProvider.value.name.replace('Dólar ', '').replace(' P2P', '')}`
		: props.country.featured.find(rate => rate.currency === code)?.name ?? currencyOf(code).name
}
const ratesUsed = computed(() => {
	const used = currencies.filter(({ code }) => rates.value[code] && (code === currency.value || shown.value?.usedCurrencies.includes(code)))
	const list = (used.length ? used : currencies.filter(({ code }) => code === 'USD' && rates.value[code]))
		.map(({ code }) => `${rateName(code)} ${localized(formatRate(rates.value[code]!, state.format.decimals))}`)
	if (props.period === 'current' && props.nextStartsAt !== null && !rates.value.EUR) {
		return 'Sin tasa vigente del BCV. Puedes calcular con la Próxima.'
	}
	const prefix = props.period === 'next' && props.nextStartsAt !== null ? `Próxima, ${formatDay(props.nextStartsAt)}` : 'Vigentes'
	return [prefix, ...list].join(' · ')
})

// Only when the dollar is not the official one.
const dollarSource = computed(() => (dollarProvider.value.kind === 'official'
	? undefined
	: props.country.featured.find(rate => rate.provider === state.dollarProvider)?.source))

/** Same words as the search box of the rates page, plus what the calculator accepts. */
const keywordsOf = (code: string) => [
	...currencyOf(code).aliases,
	...[...props.country.featured, ...props.country.otherCurrencies].filter(rate => rate.currency === code && !currencyOf(code).provider).flatMap(rate => rate.keywords ?? []),
]
const rateText = (code: string) => (code === baseCurrency ? '' : `${localized(formatRate(rates.value[code]!, state.format.decimals))} ${currencyOf(baseCurrency).symbol}`)
const options = computed(() => currencies.filter(({ code }) => hasRate(code)).map(({ code, symbol, icon, color, plural, source }) => ({
	code,
	symbol: icon ?? symbol,
	color,
	name: code === 'USD' ? `${plural} ${dollarProvider.value.name.replace('Dólar ', '')}` : plural,
	source: (code === 'USD' && dollarSource.value) || source,
	value: amountIn(code),
	keywords: keywordsOf(code),
})))

const defaultOptions = computed(() => options.value.map(option => ({ ...option, value: rateText(option.code) })))
const defaultName = computed(() => options.value.find(({ code }) => code === state.defaultCurrency)?.name ?? currencyOf(state.defaultCurrency).plural)

// --- Input --------------------------------------------------------------------

const input = useTemplateRef<HTMLInputElement>('input')
/** Exact result left by `=`, until something else is typed or the rates change. */
const settled = shallowRef<Decimal | null>(null)
const isSettled = ref(false)
watch(rates, () => (settled.value = null))

function write(text: string, cursor = text.length) {
	state.expression = text
	nextTick(() => {
		const element = input.value
		if (element) {
			element.setSelectionRange(cursor, cursor)
			if (cursor === text.length) {
				element.scrollLeft = element.scrollWidth
			}
		}
	})
}

/** The result as an expression, rounded as shown: `92363,65Bs`. */
function resultText(base: Decimal, code: string): string {
	const amount = code === baseCurrency ? base : base.dividedBy(rates.value[code]!)
	return formatMoney(amount, state.format.decimals).replaceAll('.', '').replace(/,0+$/, '').replace(/(,\d\d)00$/, '$1') + currencyOf(code).symbol
}

function equals() {
	const { result } = outcome.value
	if (!result) {
		notice.value = state.expression.trim() ? 'Completa la operación' : ''
		return
	}
	if (!isSettled.value) {
		state.recents = [state.expression, ...state.recents.filter(recent => recent !== state.expression)].slice(0, MAX_RECENTS)
		settled.value = result.totalBase
	}
	isSettled.value = true
	write(resultText(result.totalBase, currency.value))
	notice.value = 'Resultado guardado en recientes'
}

function press(key: ExpressionKey) {
	notice.value = ''
	if (isSettled.value) {
		if (key.kind === 'currency' && outcome.value.result) {
			const { code } = currencies.find(entry => entry.symbol === key.symbol)!
			state.currency = code
			write(resultText(settled.value ?? outcome.value.result.totalBase, code))
			return
		}
		isSettled.value = false
		if (key.kind === 'digit' || key.kind === 'comma' || key.kind === 'open') {
			state.expression = ''
			const { text, cursor } = pressKey({ text: '', start: 0, end: 0 }, key, currencies)
			write(text, cursor)
			return
		}
	}
	const end = state.expression.length
	const { text, cursor } = pressKey({
		text: state.expression,
		start: input.value?.selectionStart ?? end,
		end: input.value?.selectionEnd ?? end,
	}, key, currencies)
	write(text, cursor)
}

// The "Más" key: the other currencies, each with its rate.
const extras = computed(() => currencies.filter(({ code, isExtra }) => isExtra && rates.value[code]).map(({ code, symbol, icon, color, name, source }) => ({
	code,
	symbol: icon ?? symbol,
	color,
	name,
	source,
	value: rateText(code),
	keywords: keywordsOf(code),
})))
function pressExtra(code: string) {
	press({ kind: 'currency', symbol: currencyOf(code).symbol })
}
/** Back to the expression, to go on typing. */
function focusInput() {
	input.value?.focus({ preventScroll: true })
}
/** After a click or a tap. Enter and Space on a key (`detail` 0) keep the focus there. */
function focusAfterPointer(event: MouseEvent) {
	if (event.detail > 0) {
		focusInput()
	}
}

function onInput() {
	isSettled.value = false
	notice.value = ''
}

const PHYSICAL_KEYS: Record<string, ExpressionKey> = {
	'+': { kind: 'operator', value: '+' },
	'-': { kind: 'operator', value: '−' },
	'*': { kind: 'operator', value: '×' },
	'/': { kind: 'operator', value: '÷' },
	'(': { kind: 'open' },
	')': { kind: 'close' },
	'Backspace': { kind: 'backspace' },
	'$': { kind: 'currency', symbol: '$' },
	'€': { kind: 'currency', symbol: '€' },
}

// Names (`usdt`, `bs`) are typed freely and validated by the grammar.
function onKeydown(event: KeyboardEvent) {
	if (event.ctrlKey || event.metaKey || (event.altKey && event.key !== '€') || event.isComposing) {
		return
	}
	if (event.key === 'Enter' || event.key === '=') {
		event.preventDefault()
		equals()
		return
	}
	// Operators bring their own spaces.
	if (event.key === ' ' && /(^|\s)$/.test(state.expression.slice(0, input.value?.selectionStart ?? 0))) {
		event.preventDefault()
		return
	}
	const key = /^\d$/.test(event.key)
		? { kind: 'digit', value: event.key } as const
		: event.key === decimalKey.value ? { kind: 'comma' } as const : PHYSICAL_KEYS[event.key]
	if (key) {
		event.preventDefault()
		press(key)
	}
}

const decimalKey = computed(() => localized(','))

// Typing with nothing focused goes to the expression.
function onWindowKeydown(event: KeyboardEvent) {
	const isText = event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey
	if (!isText || event.defaultPrevented || document.activeElement !== document.body || document.querySelector('[role="dialog"]')) {
		return
	}
	focusInput()
	// Letters are left to the browser, which writes them in the field now focused.
	onKeydown(event)
}
onMounted(() => window.addEventListener('keydown', onWindowKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))

interface PadKey { label: string, name?: string, tone?: 'operator' | 'equals', action: () => void }
const digit = (value: string): PadKey => ({ label: value, action: () => press({ kind: 'digit', value }) })
const operator = (value: Operator, name: string): PadKey => ({ label: value, name, tone: 'operator', action: () => press({ kind: 'operator', value }) })
const other = (label: string, name: string, kind: 'comma' | 'open' | 'close' | 'backspace' | 'clear'): PadKey =>
	({ label, name, tone: kind === 'comma' ? undefined : 'operator', action: () => press({ kind }) })
const pad = computed<PadKey[]>(() => [
	digit('7'), digit('8'), digit('9'), other('⌫', 'Borrar', 'backspace'), other('C', 'Limpiar', 'clear'),
	digit('4'), digit('5'), digit('6'), operator('×', 'Por'), operator('÷', 'Entre'),
	digit('1'), digit('2'), digit('3'), operator('+', 'Más'), operator('−', 'Menos'),
	digit('0'), other(decimalKey.value, state.format.separator === 'comma' ? 'Coma decimal' : 'Punto decimal', 'comma'), other('(', 'Abrir paréntesis', 'open'), other(')', 'Cerrar paréntesis', 'close'),
	{ label: '=', name: 'Igual: guardar y seguir con el resultado', tone: 'equals', action: equals },
])

// --- Copy and recents ---------------------------------------------------------

const { copied, copy } = useCopy()
const recentsOpen = ref(false)

function openRecent(recent: string) {
	isSettled.value = false
	notice.value = 'Calculado con las tasas actuales'
	write(recent)
	recentsOpen.value = false
}
function recentTotal(recent: string): string {
	try {
		const { totals } = evaluate(recent)
		return `${localized(formatMoney(totals[currency.value]!, state.format.decimals))} ${currencyOf(currency.value).symbol}`
	}
	catch {
		return '—'
	}
}
</script>

<template>
	<div class="flex flex-1 flex-col gap-2">
		<section class="rounded-2xl border border-default py-1 pr-3 pl-1" aria-label="Operación">
			<div class="flex items-center">
				<UModal v-model:open="recentsOpen" title="Cálculos recientes" description="Se recalculan con las tasas actuales." :ui="{ content: 'max-w-sm' }">
					<UButton icon="i-lucide-history" variant="ghost" class="size-11 justify-center" aria-label="Cálculos recientes" />
					<template #body>
						<ul v-if="state.recents.length" class="flex flex-col gap-2">
							<li v-for="recent in state.recents" :key="recent">
								<button
									type="button"
									class="flex min-h-12 w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 rounded-lg border border-default px-3 py-1 text-left hover:bg-elevated focus-visible:outline-2 focus-visible:outline-primary"
									@click="openRecent(recent)"
								>
									<span class="break-all">{{ localized(recent) }}</span>
									<span class="tabular ml-auto text-sm text-muted">{{ recentTotal(recent) }}</span>
								</button>
							</li>
						</ul>
						<p v-else class="text-sm text-muted">
							Aún no hay cálculos. Se guardan al pulsar =.
						</p>
						<UButton v-if="state.recents.length" label="Borrar recientes" color="neutral" variant="link" class="mt-3 min-h-11" @click="state.recents = []" />
					</template>
				</UModal>

				<UPopover :content="{ align: 'start' }">
					<UButton icon="i-lucide-settings-2" variant="ghost" class="size-11 justify-center" aria-label="Opciones" />
					<template #content>
						<div class="flex max-w-80 flex-col gap-3 p-4 text-sm">
							<div class="flex flex-col gap-1">
								<p class="font-medium">
									Tasa del dólar
								</p>
								<SegmentedControl
									v-model="state.dollarProvider"
									label="Tasa del dólar"
									:options="country.providers.map(({ slug, name }) => ({ value: slug, label: name.replace('Dólar ', '').replace(' P2P', '') }))"
								/>
							</div>
						</div>
					</template>
				</UPopover>

				<input
					ref="input"
					v-model="typed"
					class="tabular h-11 min-w-0 flex-1 bg-transparent text-right text-2xl outline-none"
					aria-label="Operación"
					aria-describedby="calculator-reading"
					inputmode="none"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
					:maxlength="MAX_EXPRESSION_LENGTH"
					@input="onInput"
					@keydown="onKeydown"
				>
			</div>
			<div id="calculator-reading" class="tabular flex min-h-5 flex-wrap justify-end gap-x-2 text-right text-[13px]" :class="reading.isError ? 'text-error' : 'text-muted'">
				<span v-if="reading.text">{{ reading.text }}</span>
				<!-- The touch area of its button grows downwards, away from the expression. -->
				<CurrencyPopover
					v-if="isDefaultUsed"
					v-slot="{ open }"
					label="Moneda de los montos sin moneda"
					:options="defaultOptions"
					:selected="state.defaultCurrency"
					align="end"
					:focus-after="focusInput"
					@choose="state.defaultCurrency = $event"
				>
					<button
						type="button"
						class="relative z-10 -mb-6 flex h-11 cursor-pointer items-start gap-1 text-muted focus-visible:outline-2 focus-visible:outline-primary"
						:aria-label="`Montos sin moneda: ${defaultName}. Cambiar`"
					>
						Sin moneda:
						<span class="font-semibold text-teal-700 dark:text-primary">{{ defaultName }}</span>
						<UIcon name="i-lucide-chevron-down" class="mt-0.5 size-4 shrink-0 text-primary transition-transform" :class="{ 'rotate-180': open }" />
					</button>
				</CurrencyPopover>
			</div>
		</section>

		<section class="rounded-2xl border border-default px-3 py-1.5" aria-label="Total">
			<CurrencyPicker v-model="state.currency" label="Total en" :options="options" />
			<p
				class="tabular flex min-h-9 items-center justify-end leading-none font-bold md:min-h-11 whitespace-nowrap"
				:class="[totalSize, isNegative ? 'text-red-700 dark:text-red-400' : '', { 'opacity-45': !outcome.result && shown }]"
			>
				{{ total }}
			</p>
			<p class="sr-only" role="status">
				{{ announcement }}
			</p>
			<div class="flex min-h-7 items-center gap-2 md:min-h-8">
				<p class="min-w-0 flex-1 text-xs" :class="period === 'next' ? 'font-medium text-next-text' : 'text-muted'">
					{{ ratesUsed }}
				</p>
				<UButton
					:icon="copied === total ? 'i-lucide-check' : 'i-lucide-copy'"
					variant="ghost"
					class="-mt-3 -mr-2 -mb-1 size-11 md:-my-1.5 justify-center"
					:aria-label="`Copiar ${total}`"
					:disabled="!outcome.result"
					@click="copy(total)"
				/>
			</div>
			<ul class="mt-1">
				<li v-for="entry in mainCurrencies.filter(({ code }) => code !== currency)" :key="entry.code" class="flex items-center border-t border-default">
					<button
						type="button"
						class="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default"
						:disabled="!hasRate(entry.code)"
						:aria-label="`${entry.plural}: ${amountIn(entry.code)}. Usar como total`"
						@click="state.currency = entry.code"
					>
						<CoinIcon :symbol="entry.symbol" :color="entry.color" small />
						{{ entry.code === baseCurrency ? entry.symbol : entry.code }}
						<span
							class="tabular ml-auto truncate"
							:class="[hasRate(entry.code) ? 'text-[17px] font-semibold' : 'text-muted', isNegative && hasRate(entry.code) ? 'text-red-700 dark:text-red-400' : '', { 'opacity-45': !outcome.result && shown }]"
						>{{ amountIn(entry.code) }}</span>
					</button>
					<UButton
						:icon="copied === withSymbol(entry.code) ? 'i-lucide-check' : 'i-lucide-copy'"
						variant="ghost"
						class="-mr-2 size-11 justify-center"
						:aria-label="`Copiar ${withSymbol(entry.code)}`"
						:disabled="!outcome.result || !hasRate(entry.code)"
						@click="copy(withSymbol(entry.code))"
					/>
				</li>
			</ul>
		</section>

		<!-- `pointerdown.prevent` keeps the focus, and so the cursor, in the expression. -->
		<div class="grid gap-1.5" :style="{ gridTemplateColumns: `repeat(${mainCurrencies.length + 1}, minmax(0, 1fr))` }" role="group" aria-label="Moneda del monto" @pointerdown.prevent>
			<button
				v-for="entry in mainCurrencies"
				:key="entry.code"
				type="button"
				class="min-h-12 cursor-pointer rounded-xl border border-default bg-primary/10 leading-none font-bold hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-40"
				:disabled="!hasRate(entry.code)"
				:aria-label="`Moneda del monto: ${entry.plural}`"
				@click="press({ kind: 'currency', symbol: entry.symbol }); focusAfterPointer($event)"
			>
				{{ entry.symbol }}
				<small class="mt-0.5 block text-[11px] font-semibold">{{ entry.code }}</small>
			</button>
			<CurrencyPopover label="Más monedas" :options="extras" align="end" :focus-after="focusInput" @choose="pressExtra">
				<button
					type="button"
					class="flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-xl border border-default bg-primary/10 leading-none font-bold hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-40"
					:disabled="!extras.length"
					aria-label="Más monedas para el monto"
				>
					<UIcon name="i-lucide-ellipsis" class="size-4" />
					<small class="mt-0.5 text-[11px] font-semibold">Más</small>
				</button>
			</CurrencyPopover>
		</div>
		<div class="grid min-h-48 flex-1 grid-cols-5 grid-rows-4 gap-1.5" role="group" aria-label="Teclado" @pointerdown.prevent>
			<button
				v-for="key in pad"
				:key="key.label"
				type="button"
				class="min-h-11 cursor-pointer rounded-xl border text-xl focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
				:class="key.tone === 'equals'
					? 'border-primary bg-primary font-bold text-inverted hover:bg-primary/85'
					: ['border-default bg-default hover:bg-elevated', key.tone === 'operator' ? 'font-bold text-teal-700 dark:text-primary' : '']"
				:aria-label="key.name"
				@click="key.action(); focusAfterPointer($event)"
			>
				{{ key.label }}
			</button>
		</div>
		<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
			<div class="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
				<InfoTag label="Formato">
					<p>Cómo se ven y se escriben los montos en la calculadora y en la lista de tasas.</p>
					<ul class="flex flex-col gap-1">
						<li><b class="tabular">1.234,56</b>: punto para los miles y coma para los decimales.</li>
						<li><b class="tabular">1,234.56</b>: coma para los miles y punto para los decimales.</li>
					</ul>
					<p><b>Decimales:</b> cuántos se muestran y se copian, 2 o 4. Por dentro se calcula siempre con la tasa completa.</p>
				</InfoTag>
				<SegmentedControl
					v-model="state.format.separator"
					label="Separadores de miles y decimales"
					class="tabular"
					:options="[{ value: 'comma', label: '1.234,56' }, { value: 'point', label: '1,234.56' }]"
				/>
			</div>
			<div class="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
				<span class="text-xs font-medium text-muted">Decimales</span>
				<SegmentedControl v-model="decimals" label="Cantidad de decimales" class="tabular" :options="[{ value: '2', label: '2' }, { value: '4', label: '4' }]" />
			</div>
		</div>
	</div>
</template>
