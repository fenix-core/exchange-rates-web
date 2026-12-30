<script setup lang="ts">
import { findCountry } from '#shared/utils/catalog'
import { addDays, monthOf, type DayRange } from '#shared/utils/days'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const { t } = useI18n()
const { formatDayTitle, formatFullDay } = useLocalDates()
const { copied, copy } = useCopy()
const route = useRoute()
const router = useRouter()
const { country, clock, pairOf } = useRateBoard(useActiveCountryCode())
const today = computed(() => dayKey(clock.value))

// --- Currency ---------------------------------------------------------------------

const { rates, options, codeOf } = useRateChoices(country, pairOf)

const code = ref(rates.map(codeOf).find(known => known === route.query.moneda) ?? codeOf(rates[0]!))
const rate = computed(() => rates.find(entry => codeOf(entry) === code.value)!)
const per = computed(() => new Decimal(rate.value.per ?? 1))
const unit = computed(() => unitText(rate.value))

// --- Days, also in the address, so a query can be linked -----------------------------

const initial = parseSelection(route.query, today.value, quickRange('last30', today.value))
const mode = ref(initial.mode)
const days = ref(initial.days)
const range = ref(initial.range)
const month = ref(initial.mode === 'range' ? initial.range.to : initial.days.at(-1)!)
const amountText = ref(typeof route.query.monto === 'string' ? route.query.monto : '')
const amount = computed(() => parseAmount(amountText.value))

watch(mode, (value) => {
	if (value === 'day') {
		days.value = [days.value.at(-1) ?? today.value]
	}
	month.value = value === 'range' ? range.value.to : days.value.at(-1) ?? today.value
})

const query = computed(() => ({
	moneda: code.value,
	...selectionQuery({ mode: mode.value, days: days.value, range: range.value }),
	...(amount.value ? { monto: amountText.value.trim() } : {}),
}))
watch(query, value => router.replace({ query: value }))

const next = computed(() => {
	const quote = pairOf(rate.value).next
	return quote?.startsAt ? { day: dayKey(quote.startsAt) } : null
})

// --- Rates --------------------------------------------------------------------------

const ranges = computed<DayRange[]>(() => (mode.value === 'range' ? [range.value] : rangesOf(days.value.filter(day => day <= today.value))))
const { rates: history, status, refresh } = useRateHistory('dates', country, rate, ranges, clock)

// The last publication before today, for its shortcut.
const yesterday = computed(() => addDays(today.value, -1))
const { rates: recent } = useRateHistory('recent', country, rate, computed(() => [{ from: yesterday.value, to: yesterday.value }]), clock)
const lastPublished = computed(() => (recent.value && rateOn(recent.value, yesterday.value)?.day) ?? null)

const visibleMonth = computed<DayRange[]>(() => {
	const { from, to } = monthOf(month.value)
	return from > today.value ? [] : [{ from, to: to < today.value ? to : today.value }]
})
const { rates: monthRates } = useRateHistory('month', country, rate, visibleMonth, clock, { server: false })
const publishedDays = computed(() => monthRates.value && new Set(monthRates.value.map(({ day }) => day)))

/** Oldest first. On the day of a change, both the one in force and the next. */
const results = computed<DayResult[]>(() => {
	const known = history.value ?? []
	if (mode.value === 'range') {
		return resultsBetween(known, range.value)
	}
	return days.value.flatMap((day) => {
		const found = day <= today.value ? resultOn(known, day) : null
		const upcoming = nextOn(pairOf(rate.value), day)
		return [found, upcoming].filter(result => result !== null)
	})
})
const missing = computed(() => (mode.value === 'days' ? days.value.filter(day => !results.value.some(result => result.day === day)) : []))

const SHOWN = 10
const showsAll = ref(false)
watch([code, mode, range], () => (showsAll.value = false))
const newest = computed(() => [...results.value].reverse())
const shown = computed(() => (showsAll.value ? newest.value : newest.value.slice(0, SHOWN)))

const rateText = (result: DayResult) => `${formatRate(result.rate.times(per.value), amount.value ? CONVERTING_DECIMALS : undefined)} Bs`
const totalText = (result: DayResult) => (amount.value ? `${formatMoney(result.rate.times(amount.value))} Bs` : null)
const amountLabel = computed(() => (amount.value ? `${formatQuantity(amount.value)} ${rate.value.symbol}` : ''))
const { noteOf: noteFor } = useDayNote(country)
const noteOf = (result: DayResult, isShort = false) => noteFor(rate.value, result, isShort)

const singleDay = computed(() => (mode.value === 'day' ? days.value[0] ?? null : null))
const dayRates = useDayRates(country, singleDay, clock, pairOf)

// --- Copy and share: every date, not only the ones on screen ---------------------------

function describe(result: DayResult): string {
	const total = totalText(result)
	const note = noteOf(result)
	return `${rateText(result)}${total ? ` · ${amountLabel.value} = ${total}` : ''}${note ? ` (${note})` : ''}`
}
const lines = computed(() => (singleDay.value
	// One day: every rate, the chosen one first.
	? [
			formatDayTitle(singleDay.value),
			...results.value.map(result => `${rate.value.name}: ${unit.value} = ${describe(result)}`),
			...dayRates.value.filter(row => row.value && row.code !== code.value).map(row => `${row.rate.name}: ${unitText(row.rate)} = ${row.value}${row.note ? ` (${row.note})` : ''}`),
		]
	: [`${rate.value.name} · ${unit.value}`, ...newest.value.map(result => `${formatDayTitle(result.day)}: ${describe(result)}`)]))
const copyText = computed(() => lines.value.join('\n'))
const message = computed<SharedMessage | null>(() => (results.value.length
	? { lines: lines.value, rates: [], search: `?${new URLSearchParams(query.value)}` }
	: null))

// --- Shortcuts ---------------------------------------------------------------------------

interface Shortcut { label: string, title?: string, active: boolean, disabled?: boolean, choose: () => void }

/** Paydays of the month on screen. Always the three, so the row does not move. */
const paydays = computed<Shortcut[]>(() => {
	const { from, to } = monthOf(month.value)
	const isSeveral = mode.value === 'days'
	return [
		{ label: t('dates.firstDay'), day: from },
		{ label: t('dates.midMonth'), day: addDays(from, 14) },
		{ label: t('dates.lastDay'), day: to },
	].map(({ label, day }) => {
		const active = days.value.includes(day)
		return {
			label,
			title: formatDayTitle(day),
			active,
			disabled: (day > today.value && day !== next.value?.day) || (isSeveral && !active && days.value.length >= MAX_DAYS),
			choose: () => {
				// Among several, it adds the day or takes it out, as in the calendar.
				const others = isSeveral ? days.value.filter(other => other !== day) : []
				days.value = isSeveral && active ? others : [...others, day].sort()
			},
		}
	})
})

const shortcuts = computed<Shortcut[]>(() => {
	if (mode.value === 'range') {
		const names = { last7: t('dates.sevenDays'), last30: t('dates.thirtyDays'), last90: t('dates.ninetyDays'), thisWeek: t('dates.thisWeek'), previousWeek: t('dates.previousWeek'), thisMonth: t('dates.thisMonth'), previousMonth: t('dates.previousMonth') }
		return (Object.keys(names) as QuickRange[]).map((name) => {
			const { from, to } = quickRange(name, today.value)
			return { label: names[name], active: from === range.value.from && to === range.value.to, choose: () => {
				range.value = { from, to }
				month.value = to
			} }
		})
	}
	if (mode.value === 'days') {
		return [...paydays.value, ...(days.value.length ? [{ label: t('dates.clear'), active: false, choose: () => (days.value = []) }] : [])]
	}
	const candidates = [
		{ label: t('dates.today'), day: today.value },
		{ label: t('dates.yesterday'), day: yesterday.value },
		{ label: t('dates.lastPublished'), day: lastPublished.value },
		{ label: t('dates.nextRate'), day: next.value?.day ?? null },
	]
	const single = candidates.flatMap(({ label, day }, index) => (day && candidates.findIndex(candidate => candidate.day === day) === index
		? [{ label, active: days.value[0] === day, choose: () => {
				days.value = [day]
				month.value = day
			} }]
		: []))
	return [...single, ...paydays.value]
})

usePageSeo({ title: () => t('dates.title'), description: () => t('dates.description') })
</script>

<template>
	<div class="flex flex-col gap-3 pt-4">
		<div class="flex items-center gap-2">
			<h1 class="min-w-0 flex-1 text-base font-bold min-[400px]:text-lg sm:text-2xl">
				{{ $t('dates.heading') }}
			</h1>
			<ShareButton :message="message" />
		</div>

		<div class="flex flex-wrap items-stretch gap-2">
			<CurrencyPicker v-model="code" :label="$t('dates.currency')" :options="options" />
			<UInput
				v-model="amountText"
				size="lg"
				inputmode="decimal"
				autocomplete="off"
				:placeholder="$t('dates.optional')"
				:aria-label="$t('dates.amount', { symbol: rate.symbol })"
				:aria-invalid="amount === undefined"
				:aria-describedby="amount === undefined ? 'amount-error' : undefined"
				:color="amount === undefined ? 'error' : 'primary'"
				:highlight="amount === undefined"
				class="min-w-40 flex-1 sm:max-w-64"
				:ui="{ base: 'tabular min-h-11 ps-24 text-right text-base' }"
			>
				<template #leading>
					<span class="text-xs text-muted">{{ $t('dates.amount', { symbol: rate.symbol }) }}</span>
				</template>
			</UInput>
		</div>
		<p v-if="amount === undefined" id="amount-error" class="text-sm text-error" role="alert">
			{{ $t('conversion.invalid') }}
		</p>

		<div class="grid grid-cols-1 items-start gap-3 md:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
			<div class="flex flex-col gap-3">
				<SegmentedControl
					v-model="mode"
					:label="$t('dates.mode')"
					:options="[
						{ value: 'day', label: $t('dates.oneDay') },
						{ value: 'days', label: $t('dates.severalDays') },
						{ value: 'range', label: $t('dates.range') },
					]"
				/>
				<div v-if="shortcuts.length" class="flex flex-wrap gap-2">
					<UButton
						v-for="shortcut in shortcuts"
						:key="shortcut.label"
						:label="shortcut.label"
						:color="shortcut.active ? 'primary' : 'neutral'"
						:variant="shortcut.active ? 'soft' : 'outline'"
						:aria-pressed="shortcut.active"
						:title="shortcut.title"
						:disabled="shortcut.disabled"
						size="sm"
						class="min-h-8 rounded-full px-3 pointer-coarse:min-h-11"
						@click="shortcut.choose()"
					/>
				</div>
				<UCard :ui="{ body: 'p-2 sm:p-3' }">
					<DateCalendar
						v-model:days="days"
						v-model:range="range"
						v-model:month="month"
						:mode="mode"
						:today="today"
						:next-day="next?.day ?? null"
						:published-days="publishedDays"
					/>
				</UCard>
			</div>

			<div class="flex min-w-0 flex-col gap-3">
				<UCard as="section" class="@container" :aria-label="rate.name" :aria-busy="status === 'pending'" :ui="{ body: 'flex flex-col gap-3 p-4 sm:p-4' }">
					<div class="flex items-center gap-3">
						<CoinIcon :symbol="rate.icon ?? rate.symbol" :color="rate.color" />
						<div class="min-w-0 flex-1">
							<h2 class="font-semibold">
								{{ rate.name }}
							</h2>
							<p class="text-xs text-muted">
								{{ rate.source }}
							</p>
						</div>
						<UButton
							v-if="results.length"
							:icon="copied === copyText ? 'i-lucide-check' : 'i-lucide-copy'"
							:label="copied === copyText ? $t('common.copied') : $t('dates.copy')"
							color="neutral"
							variant="outline"
							class="min-h-11"
							@click="copy(copyText)"
						/>
					</div>

					<UAlert
						v-if="status === 'error'"
						color="warning"
						variant="subtle"
						icon="i-lucide-cloud-off"
						:title="$t('dates.failed')"
						:actions="[{ label: $t('common.retry'), color: 'neutral', variant: 'outline', onClick: () => refresh() }]"
					/>
					<USkeleton v-else-if="!history" class="h-20 w-full" />
					<p v-else-if="mode === 'days' && !days.length" class="text-sm text-muted">
						{{ $t('dates.chooseDays') }}
					</p>
					<p v-else-if="!results.length" class="text-sm text-muted">
						{{ $t(mode === 'range' ? 'dates.emptyRange' : 'dates.emptyDay') }}
					</p>
					<ul v-else-if="mode === 'day'" class="flex flex-col gap-3">
						<li v-for="result in results" :key="`${result.day}:${result.isNext}`" :class="{ 'border-l-4 border-next pl-3': result.isNext }">
							<!-- Beside the date, so the card keeps its height from one day to another. -->
							<p class="flex flex-wrap items-center gap-x-1 @[17rem]:gap-x-2 text-sm">
								{{ formatDayTitle(result.day) }}
								<span
									v-if="noteOf(result)"
									class="rounded-full px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap @max-[17rem]:text-[11px] @sm:px-2"
									:class="result.isNext ? 'bg-next/10 text-next-text' : 'bg-primary/10 text-teal-800 dark:text-primary'"
								>
									<span class="@sm:hidden">{{ noteOf(result, true) }}</span>
									<span class="@max-sm:hidden">{{ noteOf(result) }}</span>
								</span>
							</p>
							<p class="tabular text-2xl font-bold">
								{{ totalText(result) ?? rateText(result) }}
							</p>
							<p class="tabular text-sm text-muted">
								{{ amount ? `${amountLabel} · ` : '' }}{{ unit }} = {{ rateText(result) }}
							</p>
							<p v-if="result.before" class="flex flex-wrap items-center gap-x-2 text-sm">
								<RateChange :change="changeOf(result, per)!" unit="Bs" class="font-semibold" />
								<span class="text-muted">{{ $t('dates.versus', { day: formatFullDay(result.before.day) }) }}</span>
							</p>
						</li>
					</ul>
					<template v-else>
						<table class="tabular w-full text-sm">
							<caption class="sr-only">
								{{ $t('dates.tableOf', { rate: rate.name }) }}
							</caption>
							<thead>
								<tr class="border-b border-default text-xs text-muted">
									<th scope="col" class="py-1.5 text-left font-medium">
										{{ $t('dates.date') }}
									</th>
									<th scope="col" class="py-1.5 pl-3 text-right font-medium">
										{{ unit }}
										<span v-if="amount" class="block @sm:hidden">{{ amountLabel }}</span>
									</th>
									<th v-if="amount" scope="col" class="py-1.5 pl-3 text-right font-medium @max-sm:hidden">
										{{ amountLabel }}
									</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="result in shown" :key="`${result.day}:${result.isNext}`" class="border-b border-default last:border-0">
									<th scope="row" class="py-2 text-left font-normal">
										{{ formatDayTitle(result.day) }}
										<span v-if="noteOf(result)" class="block text-xs" :class="result.isNext ? 'font-semibold text-next-text' : 'text-muted'">{{ noteOf(result) }}</span>
									</th>
									<td class="py-2 pl-3 text-right font-semibold whitespace-nowrap">
										{{ rateText(result) }}
										<!-- In a narrow card there is no room for its own column. -->
										<span v-if="amount" class="block font-normal @sm:hidden">{{ totalText(result) }}</span>
										<span v-if="result.before" class="block text-xs font-normal"><RateChange :change="changeOf(result, per)!" /></span>
									</td>
									<td v-if="amount" class="py-2 pl-3 text-right whitespace-nowrap @max-sm:hidden">
										{{ totalText(result) }}
									</td>
								</tr>
							</tbody>
						</table>
						<UButton
							v-if="results.length > shown.length"
							:label="$t('dates.showAll', { count: results.length })"
							color="neutral"
							variant="outline"
							block
							class="min-h-11"
							@click="showsAll = true"
						/>
					</template>
					<p v-if="history && missing.length && days.length && results.length" class="text-xs text-muted">
						{{ $t('dates.missing', { days: missing.map(formatFullDay).join(' · ') }) }}
					</p>
				</UCard>
				<DayRates v-if="singleDay" v-model="code" :day="singleDay" :rows="dayRates" />
			</div>
		</div>
		<p class="text-xs text-muted">
			{{ $t('dates.note') }}
		</p>
	</div>
</template>
