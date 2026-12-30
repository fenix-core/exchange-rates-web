<script setup lang="ts">
import { findCountry } from '#shared/utils/catalog'
import type { DayRange } from '#shared/utils/days'

definePageMeta({
	validate: route => typeof route.params.country === 'string' && Boolean(findCountry(route.params.country)),
})

const { t } = useI18n()
const { formatDayTitle, formatFullDay, formatShortDay } = useLocalDates()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const toast = useToast()
const countryCode = useActiveCountryCode()
const { country, clock, pairOf } = useRateBoard(countryCode)
const { rates, options, kindOf, codeOf } = useRateChoices(country, pairOf)
const today = computed(() => dayKey(clock.value))

// --- What is shown, also in the address --------------------------------------------

const comparable = country.featured.map(codeOf)
const others = computed(() => options.value.filter(({ code }) => !comparable.includes(code)))
const initial = parseHistoryView(route.query, today.value, rates.map(codeOf), comparable, comparable.slice(0, 2))
const codes = ref(initial.codes)
const chosenRange = ref(initial.range)
const grouping = ref(initial.grouping)
const range = computed<DayRange>(() => (typeof chosenRange.value === 'string' ? quickRange(chosenRange.value, today.value) : chosenRange.value))

const query = computed(() => historyViewQuery({ codes: codes.value, range: chosenRange.value, grouping: grouping.value }))
watch(query, value => router.replace({ query: value }))

const otherShown = computed(() => others.value.find(({ code }) => codes.value.includes(code)))

function toggle(code: string) {
	const changed = toggleCode(codes.value, code, comparable)
	if (changed === codes.value && !codes.value.includes(code)) {
		toast.add({ id: 'series', title: t('history.tooMany', { max: MAX_SERIES }), icon: 'i-lucide-info' })
	}
	codes.value = changed
}

const RANGES = computed(() => [
	{ name: 'last7', label: t('dates.sevenDays') },
	{ name: 'last30', label: t('dates.thirtyDays') },
	{ name: 'last90', label: t('dates.ninetyDays') },
	{ name: 'thisWeek', label: t('dates.thisWeek') },
	{ name: 'previousWeek', label: t('dates.previousWeek') },
	{ name: 'thisMonth', label: t('dates.thisMonth') },
	{ name: 'previousMonth', label: t('dates.previousMonth') },
] as const)
const rangeText = computed(() => `${formatShortDay(range.value.from)} – ${formatShortDay(range.value.to)}`)

const isCalendarOpen = ref(false)
const month = ref(range.value.to)
watch(isCalendarOpen, () => (month.value = range.value.to))
function chooseDays(value: DayRange) {
	chosenRange.value = value
	isCalendarOpen.value = false
}

// --- Rates: one request per rate, so a source that fails only affects its own ----------

const slots = Array.from({ length: MAX_SERIES }, (_, index) => {
	const rate = computed(() => rates.find(entry => codeOf(entry) === codes.value[index]))
	const ranges = computed(() => (rate.value ? [range.value] : []))
	return { rate, ...useRateHistory(`series-${index}`, country, computed(() => rate.value ?? rates[0]!), ranges, clock) }
})
const isPending = computed(() => slots.some(({ rate, rates: read, status }) => rate.value && !read.value && status.value !== 'error'))
const failed = computed(() => slots.filter(({ rate, status }) => rate.value && status.value === 'error'))

function read() {
	return {
		range: range.value,
		series: slots.flatMap(({ rate: { value: rate }, rates: { value: found } }) => {
			if (!rate || !found) {
				return []
			}
			const per = new Decimal(rate.per ?? 1)
			const shown = found.map(entry => ({ ...entry, rate: entry.rate.times(per) }))
			const points = historyPoints(shown, range.value, grouping.value)
			return [{
				code: codeOf(rate),
				name: rate.name,
				symbol: rate.icon ?? rate.symbol,
				color: rate.color,
				unit: unitText(rate),
				isDerived: kindOf(rate) === 'average',
				points,
				summary: summarize(points),
				since: missingUntil(shown, range.value),
			}]
		}),
	}
}
/** While something else loads, what was on screen stays. */
const view = computed<ReturnType<typeof read>>(previous => (isPending.value && previous ? previous : read()))
const hasPoints = computed(() => view.value.series.some(({ points }) => points.length))
/** Names of the rates whose data starts within the period, by that day. */
const starts = computed(() => {
	const byDay = new Map<string, string[]>()
	for (const { name, since } of view.value.series) {
		if (since) {
			byDay.set(since, [...(byDay.get(since) ?? []), name])
		}
	}
	return [...byDay].map(([day, names]) => t('history.since', { rate: names.join(', '), day: formatFullDay(day) }))
})

// --- Table, newest first -----------------------------------------------------------------

const SHOWN = 10
const showsAll = ref(false)
watch(query, () => (showsAll.value = false))
const single = computed(() => (view.value.series.length === 1 ? view.value.series[0]! : null))
const rows = computed(() => {
	const byDay = view.value.series.map(({ points }) => new Map(points.map(point => [point.day, point])))
	const days = [...new Set(byDay.flatMap(points => [...points.keys()]))].sort().reverse()
	return days.map(day => ({ day, points: byDay.map(points => points.get(day) ?? null) }))
})
const shown = computed(() => (showsAll.value ? rows.value : rows.value.slice(0, SHOWN)))

const message = computed<SharedMessage | null>(() => {
	const lines = view.value.series.flatMap(({ name, unit, summary }) => (summary
		? [`${name} (${unit}): ${formatSigned(summary.change.amount)} Bs${summary.change.percent ? ` (${formatSigned(summary.change.percent)} %)` : ''}. ${extremesOf(summary)}`]
		: []))
	return lines.length
		? { lines: [t('history.shared', { from: formatFullDay(view.value.range.from), to: formatFullDay(view.value.range.to) }), ...lines], rates: [], search: `?${new URLSearchParams(query.value)}` }
		: null
})
function extremesOf({ lowest, highest }: HistorySummary): string {
	return t('history.extremes', { low: formatRate(lowest.rate), lowDay: formatShortDay(lowest.day), high: formatRate(highest.rate), highDay: formatShortDay(highest.day) })
}

usePageSeo({ title: () => t('history.title'), description: () => t('history.description') })
</script>

<template>
	<div class="flex flex-col gap-3 pt-4">
		<div class="flex items-center gap-2">
			<h1 class="min-w-0 flex-1 text-base font-bold min-[400px]:text-lg sm:text-2xl">
				{{ $t('history.heading') }}
			</h1>
			<ShareButton :message="message" />
		</div>

		<div class="flex flex-wrap gap-2" role="group" :aria-label="$t('history.series', { max: MAX_SERIES })">
			<button
				v-for="rate in country.featured"
				:key="codeOf(rate)"
				type="button"
				class="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11"
				:class="codes.includes(codeOf(rate)) ? 'border-primary bg-primary/10 font-semibold' : 'border-default text-toned'"
				:aria-pressed="codes.includes(codeOf(rate))"
				@click="toggle(codeOf(rate))"
			>
				<span class="w-4 border-t-3" :class="{ 'border-dashed': kindOf(rate) === 'average' }" :style="{ borderColor: `var(${rate.color})` }" aria-hidden="true" />
				{{ rate.name }}
			</button>
			<CurrencyPopover :label="$t('rates.others')" :options="others" :selected="otherShown?.code" @choose="codes = [$event]">
				<button
					type="button"
					class="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11"
					:class="otherShown ? 'border-primary bg-primary/10 font-semibold' : 'border-default text-toned'"
				>
					{{ otherShown?.name ?? $t('rates.others') }}
					<UIcon name="i-lucide-chevron-down" class="size-4" />
				</button>
			</CurrencyPopover>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<!-- One row that slides on phones, so the chart is not pushed down. -->
			<div class="flex gap-2 max-sm:-mx-4 max-sm:-my-1 max-sm:w-screen max-sm:overflow-x-auto max-sm:px-4 max-sm:py-1 max-sm:[scrollbar-width:none] sm:contents">
				<UButton
					v-for="{ name, label } in RANGES"
					:key="name"
					:label="label"
					:color="chosenRange === name ? 'primary' : 'neutral'"
					:variant="chosenRange === name ? 'soft' : 'outline'"
					:aria-pressed="chosenRange === name"
					size="sm"
					class="min-h-8 shrink-0 rounded-full px-3 pointer-coarse:min-h-11"
					@click="chosenRange = name"
				/>
			</div>
			<UPopover v-model:open="isCalendarOpen" :content="{ align: 'end', collisionPadding: 8 }">
				<UButton
					icon="i-lucide-calendar"
					:label="rangeText"
					:aria-label="$t('history.chooseDays', { range: rangeText })"
					:color="typeof chosenRange === 'string' ? 'neutral' : 'primary'"
					:variant="typeof chosenRange === 'string' ? 'outline' : 'soft'"
					size="sm"
					class="tabular min-h-8 rounded-full px-3 pointer-coarse:min-h-11"
				/>
				<template #content>
					<DateCalendar
						v-model:month="month"
						mode="range"
						:days="[]"
						:range="range"
						:today="today"
						:next-day="null"
						:published-days="null"
						class="w-[min(23rem,calc(100vw-1rem))] p-3"
						@update:range="chooseDays"
					/>
				</template>
			</UPopover>
			<SegmentedControl
				v-model="grouping"
				:label="$t('history.grouping')"
				class="max-sm:flex-1 sm:ml-auto"
				:options="[
					{ value: 'day', label: $t('history.day') },
					{ value: 'week', label: $t('history.week') },
					{ value: 'month', label: $t('history.month') },
				]"
			/>
		</div>

		<UAlert
			v-for="{ rate, refresh } in failed"
			:key="rate.value?.name"
			color="warning"
			variant="subtle"
			icon="i-lucide-cloud-off"
			:title="$t('history.failed', { rate: rate.value?.name ?? '' })"
			:actions="[{ label: $t('common.retry'), color: 'neutral', variant: 'outline', onClick: () => refresh() }]"
		/>

		<UCard as="section" :aria-label="$t('history.heading')" :aria-busy="isPending" class="transition-opacity" :class="{ 'opacity-60': isPending }" :ui="{ body: 'flex flex-col gap-4 p-3 sm:p-4' }">
			<dl v-if="view.series.length" class="grid grid-cols-1 gap-3 sm:grid-cols-3">
				<div v-for="entry in view.series" :key="entry.code" class="flex items-start gap-3">
					<CoinIcon :symbol="entry.symbol" :color="entry.color" />
					<div class="min-w-0">
						<dt class="text-sm">
							<span class="font-semibold">{{ entry.name }}</span> <span class="text-xs text-muted">{{ entry.unit }}</span>
						</dt>
						<dd v-if="entry.summary">
							<RateChange :change="entry.summary.change" unit="Bs" class="font-bold" />
							<span class="tabular block text-xs text-muted">{{ extremesOf(entry.summary) }}</span>
						</dd>
						<dd v-else class="text-xs text-muted">
							{{ $t(entry.points.length ? 'history.onePoint' : 'dates.emptyRange') }}
						</dd>
					</div>
				</div>
			</dl>

			<HistoryChart v-if="hasPoints" :series="view.series" :range="view.range" :label="$t('history.chartLabel', { rates: view.series.map(({ name }) => name).join(', ') })" />
			<USkeleton v-else-if="isPending" class="h-65 w-full" />

			<div v-if="hasPoints" class="flex flex-col gap-1 text-xs text-muted">
				<p v-if="starts.length" class="font-semibold">
					{{ starts.join(' ') }}
				</p>
				<p>
					{{ $t('history.note') }} {{ grouping === 'day' ? '' : $t('history.groupNote') }}
				</p>
			</div>
		</UCard>

		<UCard v-if="rows.length" as="section" :aria-label="$t('history.tableOf')" class="transition-opacity" :class="{ 'opacity-60': isPending }" :ui="{ body: 'flex flex-col gap-3 p-3 sm:p-4' }">
			<table class="tabular w-full text-sm">
				<caption class="sr-only">
					{{ $t('history.tableOf') }}
				</caption>
				<thead>
					<tr class="border-b border-default text-xs text-muted">
						<th scope="col" class="py-1.5 text-left font-medium">
							{{ $t('dates.date') }}
						</th>
						<th v-for="entry in view.series" :key="entry.code" scope="col" class="py-1.5 pl-2 text-right font-medium">
							{{ entry.name }}
						</th>
						<th v-if="single" scope="col" class="py-1.5 pl-2 text-right font-medium">
							{{ $t('history.change') }}
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="row in shown" :key="row.day" class="border-b border-default last:border-0">
						<th scope="row" class="py-2 text-left font-normal">
							<!-- With several rates, the full date does not fit on a phone. -->
							<template v-if="single">{{ formatDayTitle(row.day) }}</template>
							<template v-else>
								<span class="sm:hidden">{{ formatShortDay(row.day) }}</span>
								<span class="max-sm:hidden">{{ formatDayTitle(row.day) }}</span>
							</template>
						</th>
						<td v-for="(point, index) in row.points" :key="view.series[index]!.code" class="py-2 pl-2 text-right font-semibold whitespace-nowrap">
							{{ point ? formatRate(point.rate) : '—' }}
							<!-- On a phone it does not fit: it is in the guide of the chart. -->
							<span v-if="!single && point?.change" class="block text-xs font-normal max-sm:hidden"><RateChange :change="point.change" /></span>
						</td>
						<td v-if="single" class="py-2 pl-2 text-right">
							<RateChange v-if="row.points[0]?.change" :change="row.points[0].change" class="max-sm:text-xs" />
							<span v-else>—</span>
						</td>
					</tr>
				</tbody>
			</table>
			<UButton
				v-if="rows.length > shown.length"
				:label="$t('dates.showAll', { count: rows.length })"
				color="neutral"
				variant="outline"
				block
				class="min-h-11"
				@click="showsAll = true"
			/>
		</UCard>

		<UButton
			:to="localePath({ name: 'country-consultar-fecha', params: { country: countryCode }, query: { moneda: codes[0] } })"
			icon="i-lucide-calendar-search"
			:label="$t('history.lookUp')"
			variant="soft"
			block
			class="min-h-11"
		/>
		<AdSlot name="bottom" />
	</div>
</template>
