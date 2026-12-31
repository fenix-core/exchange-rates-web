<script setup lang="ts">
// Same screen as the calculator of the mobile app (its spec 06 and mockup).
import type { CountryEntry } from '#shared/utils/catalog'

const props = defineProps<{
	country: CountryEntry
	quotes: CountryQuotes
	period: Period
	nextStartsAt: number | null
}>()

const { t } = useI18n()
const { formatDay } = useLocalDates()
const { validityOf } = useValidity()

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
		return { error: error instanceof CalculatorError ? t(`calculator.errors.${error.code}`, { detail: localized(error.detail) }) : t('calculator.errors.failed') }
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
		return t('common.unavailable')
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
		announcement.value = outcome.value.result ? t('calculator.totalIs', { total: total.value }) : ''
	}, 800)
})
onBeforeUnmount(() => clearTimeout(settleTimer))

const reading = computed<{ text: string, isError?: boolean }>(() => {
	if (notice.value) {
		return { text: notice.value, isError: Boolean(outcome.value.error) }
	}
	if (outcome.value.result) {
		const { interpretation } = outcome.value.result
		return { text: hasDoubtfulNumber(state.expression, interpretation) ? t('calculator.readAs', { text: localized(interpretation.replaceAll('-', '−')) }) : '' }
	}
	if (!outcome.value.error) {
		return { text: t('calculator.example') }
	}
	return showError.value && !isIncomplete(state.expression, currencies)
		? { text: outcome.value.error, isError: true }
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
	const entry = currencyOf(code)
	if (entry.per) {
		return `${entry.name} (${localized(unitText(entry))})`
	}
	return code === 'USD'
		? t('calculator.dollar', { provider: dollarProvider.value.shortName })
		: props.country.featured.find(rate => rate.currency === code)?.name ?? entry.name
}
/** Of one unit, or of those its rate is shown for. */
const shownRate = (code: string) => localized(formatRate(rates.value[code]!.times(currencyOf(code).per ?? 1), state.format.decimals))
const ratesUsed = computed(() => {
	const used = currencies.filter(({ code }) => rates.value[code] && (code === currency.value || shown.value?.usedCurrencies.includes(code)))
	const list = (used.length ? used : currencies.filter(({ code }) => code === 'USD' && rates.value[code]))
		.map(({ code }) => `${rateName(code)} ${shownRate(code)}`)
	if (props.period === 'current' && props.nextStartsAt !== null && !rates.value.EUR) {
		return t('calculator.noCurrentRate')
	}
	const prefix = props.period === 'next' && props.nextStartsAt !== null ? t('calculator.nextOn', { day: formatDay(props.nextStartsAt) }) : t('calculator.current')
	return [prefix, ...list].join(' · ')
})

// Only when the dollar is not the official one.
const dollarSource = computed(() => (dollarProvider.value.kind === 'official'
	? undefined
	: props.country.featured.find(rate => rate.provider === state.dollarProvider)?.source))

/** Their rates are quoted in dollars, but they are not the dollar. */
const averageSlugs = props.country.providers.filter(({ kind }) => kind === 'average').map(({ slug }) => slug)
/** Same words as the search box of the rates page, plus what the calculator accepts. */
const keywordsOf = (code: string) => [
	...currencyOf(code).aliases,
	...[...props.country.featured, ...props.country.otherCurrencies]
		.filter(rate => (averageSlugs.includes(rate.provider) ? rate.provider === currencyOf(code).provider : rate.currency === code))
		.flatMap(rate => rate.keywords ?? []),
]
const rateText = (code: string) => (code === baseCurrency ? '' : `${shownRate(code)} ${currencyOf(baseCurrency).symbol}`)
const options = computed(() => currencies.filter(({ code }) => hasRate(code)).map(({ code, symbol, icon, color, plural, source }) => ({
	code,
	symbol: icon ?? symbol,
	color,
	name: code === 'USD' ? t('calculator.dollars', { provider: dollarProvider.value.kind === 'average' ? dollarProvider.value.shortName : dollarProvider.value.name }) : plural,
	source: (code === 'USD' && dollarSource.value) || localized(source),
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
		notice.value = state.expression.trim() ? t('calculator.incomplete') : ''
		return
	}
	if (!isSettled.value) {
		state.recents = [state.expression, ...state.recents.filter(recent => recent !== state.expression)].slice(0, MAX_RECENTS)
		settled.value = result.totalBase
	}
	isSettled.value = true
	write(resultText(result.totalBase, currency.value))
	notice.value = t('calculator.saved')
}

function press(key: ExpressionKey) {
	isUntouched.value = false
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
	source: localized(source),
	value: rateText(code),
	keywords: keywordsOf(code),
})))
function pressExtra(code: string) {
	press({ kind: 'currency', symbol: currencyOf(code).symbol })
}
const isTouch = () => window.matchMedia('(pointer: coarse)').matches
/** Back to the expression, to go on typing. */
function focusInput() {
	// Focusing would open the keyboard of the device over the keypad in use.
	if (state.systemKeyboard && isTouch()) {
		return
	}
	input.value?.focus({ preventScroll: true })
}
// Phones do not paint the cursor of a field focused by the page. Until
// something is typed or the field is tapped, one is drawn at the end of the expression, where typing starts.
const isUntouched = ref(true)
onMounted(() => {
	if (isTouch() && document.activeElement === document.body) {
		focusInput()
	}
})
/** Within the tap on the switch: phones only open their keyboard then. */
async function toggleSystemKeyboard(isOn: boolean) {
	state.systemKeyboard = isOn
	await nextTick()
	input.value?.focus({ preventScroll: !isOn })
}
/** After a click or a tap. Enter and Space on a key (`detail` 0) keep the focus there. */
function focusAfterPointer(event: MouseEvent) {
	if (event.detail > 0) {
		focusInput()
	}
}

function onInput() {
	isUntouched.value = false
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
// Whether the other totals are unfolded: what was chosen or, before that, by width.
const isWide = ref<boolean | null>(null)
const showsOthers = computed(() => state.showsOthers ?? isWide.value)
let wideScreen: MediaQueryList | undefined
const updateWidth = () => (isWide.value = wideScreen?.matches ?? null)
onMounted(() => {
	wideScreen = window.matchMedia('(min-width: 48rem)')
	wideScreen.addEventListener('change', updateWidth)
	updateWidth()
})
onBeforeUnmount(() => wideScreen?.removeEventListener('change', updateWidth))

onMounted(() => window.addEventListener('keydown', onWindowKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))

interface PadKey { label: string, name?: string, tone?: 'operator' | 'equals', action: () => void }
const digit = (value: string): PadKey => ({ label: value, action: () => press({ kind: 'digit', value }) })
const operator = (value: Operator, name: string): PadKey => ({ label: value, name, tone: 'operator', action: () => press({ kind: 'operator', value }) })
const other = (label: string, kind: 'comma' | 'open' | 'close' | 'backspace' | 'clear', name = t(`calculator.keys.${kind}`)): PadKey =>
	({ label, name, tone: kind === 'comma' ? undefined : 'operator', action: () => press({ kind }) })
const pad = computed<PadKey[]>(() => [
	digit('7'), digit('8'), digit('9'), other('⌫', 'backspace'), other('C', 'clear'),
	digit('4'), digit('5'), digit('6'), operator('×', t('calculator.keys.times')), operator('÷', t('calculator.keys.dividedBy')),
	digit('1'), digit('2'), digit('3'), operator('+', t('calculator.keys.plus')), operator('−', t('calculator.keys.minus')),
	digit('0'), other(decimalKey.value, 'comma', t(state.format.separator === 'comma' ? 'calculator.keys.comma' : 'calculator.keys.point')), other('(', 'open'), other(')', 'close'),
	{ label: '=', name: t('calculator.keys.equals'), tone: 'equals', action: equals },
])

// --- Copy, share and recents ---------------------------------------------------------

const { copied, copy } = useCopy()

const message = computed<SharedMessage | null>(() => {
	if (!outcome.value.result) {
		return null
	}
	// After `=` the expression is only its result: what led to it says more.
	const source = isSettled.value && settled.value ? state.recents[0] ?? state.expression : state.expression
	let { interpretation, usedCurrencies } = outcome.value.result
	try {
		({ interpretation, usedCurrencies } = evaluate(source))
	}
	catch {
		// Its rate is gone: share the result as written.
	}
	const operation = localized(interpretation.replaceAll('-', '−'))
	// `92.363,65 Bs` alone is already the total.
	const isTotal = !/.[+−×÷]/.test(operation) && usedCurrencies.every(code => code === currency.value)
	return {
		lines: [isTotal ? total.value : `${operation} = ${total.value}`],
		rates: currencies.filter(({ code }) => rates.value[code] && (code === currency.value || usedCurrencies.includes(code))).map(({ code }) => {
			const { provider, currency: quoted } = calculatorSource(props.country, code, state.dollarProvider)
			return {
				name: rateName(code),
				value: rateText(code),
				validity: validityOf(props.quotes[provider.slug]![quoted]!, props.period, hasValueDate(provider.kind)),
			}
		}),
	}
})

const recentsOpen = ref(false)

function openRecent(recent: string) {
	isSettled.value = false
	notice.value = t('calculator.recalculated')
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
	<div class="flex flex-1 flex-col gap-2 short:gap-1">
		<section class="rounded-2xl border border-default py-1 pr-3 pl-1 short:py-0.5" :aria-label="$t('calculator.expression')">
			<div class="flex items-center">
				<UModal v-model:open="recentsOpen" :title="$t('calculator.recents')" :description="$t('calculator.recentsText')" :ui="{ content: 'max-w-sm' }">
					<UButton icon="i-lucide-history" variant="ghost" class="size-11 justify-center" :aria-label="$t('calculator.recents')" />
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
							{{ $t('calculator.recentsEmpty') }}
						</p>
						<UButton v-if="state.recents.length" :label="$t('calculator.clearRecents')" color="neutral" variant="link" class="mt-3 min-h-11" @click="state.recents = []" />
					</template>
				</UModal>

				<UPopover :content="{ align: 'start' }">
					<UButton icon="i-lucide-settings-2" variant="ghost" class="size-11 justify-center" :aria-label="$t('calculator.options')" />
					<template #content>
						<div class="flex max-w-80 flex-col gap-3 p-4 text-sm">
							<div class="flex flex-col gap-1">
								<p class="font-medium">
									{{ $t('calculator.dollarRate') }}
								</p>
								<SegmentedControl
									v-model="state.dollarProvider"
									:label="$t('calculator.dollarRate')"
									:options="country.providers.filter(({ kind }) => kind !== 'cross').map(({ slug, shortName }) => ({ value: slug, label: shortName }))"
								/>
							</div>
						</div>
					</template>
				</UPopover>

				<input
					ref="input"
					v-model="typed"
					class="tabular h-11 min-w-0 flex-1 bg-transparent text-right text-2xl caret-primary outline-none"
					:class="{ 'pointer-coarse:caret-transparent': isUntouched }"
					:aria-label="$t('calculator.expression')"
					aria-describedby="calculator-reading"
					:inputmode="state.systemKeyboard ? 'text' : 'none'"
					enterkeyhint="done"
					autocomplete="off"
					autocorrect="off"
					autocapitalize="off"
					spellcheck="false"
					:maxlength="MAX_EXPRESSION_LENGTH"
					@pointerdown="isUntouched = false"
					@input="onInput"
					@keydown="onKeydown"
				>
				<span v-if="isUntouched" class="pointer-events-none -ml-0.5 hidden h-7 w-0.5 animate-pulse bg-primary motion-reduce:animate-none pointer-coarse:block" aria-hidden="true" />
			</div>
			<div id="calculator-reading" class="tabular flex min-h-5 flex-wrap justify-end gap-x-2 text-right text-[13px]" :class="reading.isError ? 'text-error' : 'text-muted'">
				<span v-if="reading.text">{{ reading.text }}</span>
				<!-- The touch area of its button grows downwards, away from the expression. -->
				<CurrencyPopover
					v-if="isDefaultUsed"
					v-slot="{ open }"
					:label="$t('calculator.noCurrencyList')"
					:options="defaultOptions"
					:selected="state.defaultCurrency"
					align="end"
					:focus-after="focusInput"
					@choose="state.defaultCurrency = $event"
				>
					<button
						type="button"
						class="relative z-10 -mb-6 flex h-11 cursor-pointer items-start gap-1 text-muted focus-visible:outline-2 focus-visible:outline-primary"
						:aria-label="$t('calculator.noCurrencyLabel', { name: defaultName })"
					>
						{{ $t('calculator.noCurrency') }}
						<span class="font-semibold text-teal-700 dark:text-primary">{{ defaultName }}</span>
						<UIcon name="i-lucide-chevron-down" class="mt-0.5 size-4 shrink-0 text-primary transition-transform" :class="{ 'rotate-180': open }" />
					</button>
				</CurrencyPopover>
			</div>
		</section>

		<section class="rounded-2xl border border-default px-3 py-1.5 short:py-1" :aria-label="$t('calculator.total')">
			<div class="flex items-center justify-between gap-2">
				<CurrencyPicker v-model="state.currency" :label="$t('calculator.totalIn')" :options="options" />
				<!-- On phones the other totals start folded: with them, the keypad ends under the bottom bar.
				Until the page is ready the width decides, in CSS: the server does not know it. -->
				<button
					type="button"
					class="-mr-1 flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-1 text-[13px] font-medium text-teal-700 focus-visible:outline-2 focus-visible:outline-primary dark:text-primary"
					:aria-expanded="showsOthers ?? true"
					aria-controls="calculator-others"
					@click="state.showsOthers = !showsOthers"
				>
					{{ $t('calculator.others') }}
					<UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 transition-transform" :class="showsOthers === null ? 'md:rotate-180' : { 'rotate-180': showsOthers }" />
				</button>
			</div>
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
				<ShareButton :message="message" class="-mt-3 -mr-3 -mb-1 md:-my-1.5" />
				<UButton
					:icon="copied === total ? 'i-lucide-check' : 'i-lucide-copy'"
					variant="ghost"
					class="-mt-3 -mr-2 -mb-1 size-11 md:-my-1.5 justify-center"
					:aria-label="$t('common.copy', { value: total })"
					:disabled="!outcome.result"
					@click="copy(total)"
				/>
			</div>
			<ul id="calculator-others" class="mt-1" :class="showsOthers === null ? 'max-md:hidden' : { hidden: !showsOthers }">
				<li v-for="entry in mainCurrencies.filter(({ code }) => code !== currency)" :key="entry.code" class="flex items-center border-t border-default">
					<button
						type="button"
						class="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default"
						:disabled="!hasRate(entry.code)"
						:aria-label="$t('calculator.useAsTotal', { name: entry.plural, value: amountIn(entry.code) })"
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
						:aria-label="$t('common.copy', { value: withSymbol(entry.code) })"
						:disabled="!outcome.result || !hasRate(entry.code)"
						@click="copy(withSymbol(entry.code))"
					/>
				</li>
			</ul>
		</section>

		<!-- `pointerdown.prevent` keeps the focus, and so the cursor, in the expression.
		`touch-manipulation`: on iPhone, two quick taps on a key would zoom the page. -->
		<div class="grid touch-manipulation gap-1.5" :style="{ gridTemplateColumns: `repeat(${mainCurrencies.length + 1}, minmax(0, 1fr))` }" role="group" :aria-label="$t('calculator.currencyKeys')" @pointerdown.prevent>
			<button
				v-for="entry in mainCurrencies"
				:key="entry.code"
				type="button"
				class="min-h-12 short:min-h-11 cursor-pointer rounded-xl border border-default bg-primary/10 leading-none font-bold hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-40"
				:disabled="!hasRate(entry.code)"
				:aria-label="$t('calculator.currencyKey', { name: entry.plural })"
				@click="press({ kind: 'currency', symbol: entry.symbol }); focusAfterPointer($event)"
			>
				{{ entry.symbol }}
				<small class="mt-0.5 block text-[11px] font-semibold">{{ entry.code }}</small>
			</button>
			<CurrencyPopover :label="$t('calculator.moreList')" :options="extras" align="end" :focus-after="focusInput" @choose="pressExtra">
				<button
					type="button"
					class="flex min-h-12 short:min-h-11 cursor-pointer flex-col items-center justify-center rounded-xl border border-default bg-primary/10 leading-none font-bold hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-40"
					:disabled="!extras.length"
					:aria-label="$t('calculator.moreLabel')"
				>
					<UIcon name="i-lucide-ellipsis" class="size-4" />
					<small class="mt-0.5 text-[11px] font-semibold">{{ $t('calculator.more') }}</small>
				</button>
			</CurrencyPopover>
		</div>
		<div class="grid min-h-48 touch-manipulation flex-1 grid-cols-5 grid-rows-4 gap-1.5 short:min-h-47 short:gap-1" role="group" :aria-label="$t('calculator.keypad')" @pointerdown.prevent>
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
				<InfoTag :label="$t('calculator.format')">
					<p>{{ $t('calculator.formatText') }}</p>
					<ul class="flex flex-col gap-1">
						<li><b class="tabular">1.234,56</b>{{ $t('calculator.formatComma') }}</li>
						<li><b class="tabular">1,234.56</b>{{ $t('calculator.formatPoint') }}</li>
					</ul>
					<p><b>{{ $t('calculator.decimals') }}</b>{{ $t('calculator.decimalsText') }}</p>
				</InfoTag>
				<SegmentedControl
					v-model="state.format.separator"
					:label="$t('calculator.separators')"
					class="tabular"
					:options="[{ value: 'comma', label: '1.234,56' }, { value: 'point', label: '1,234.56' }]"
				/>
			</div>
			<div class="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
				<span class="text-xs font-medium text-muted">{{ $t('calculator.decimals') }}</span>
				<SegmentedControl v-model="decimals" :label="$t('calculator.decimalCount')" class="tabular" :options="[{ value: '2', label: '2' }, { value: '4', label: '4' }]" />
			</div>
			<USwitch
				:model-value="state.systemKeyboard"
				:label="$t('calculator.systemKeyboard')"
				class="hidden min-h-11 w-full flex-row-reverse items-center justify-between pointer-coarse:flex"
				:ui="{ label: 'text-xs text-muted', wrapper: 'ms-0' }"
				@update:model-value="toggleSystemKeyboard"
			/>
		</div>
	</div>
</template>
