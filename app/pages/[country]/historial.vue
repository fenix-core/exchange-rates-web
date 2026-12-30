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

const known = rates.map(codeOf)
const featured = country.featured.map(codeOf)
const initial = parseHistoryView(route.query, today.value, known, featured.slice(0, 2))
const codes = ref(initial.codes)
const chosenRange = ref(initial.range)
const grouping = ref(initial.grouping)
const range = computed<DayRange>(() => (typeof chosenRange.value === 'string' ? quickRange(chosenRange.value, today.value) : chosenRange.value))

const query = computed(() => historyViewQuery({ codes: codes.value, range: chosenRange.value, grouping: grouping.value }))
watch(query, value => router.replace({ query: value }))

/** With a button of their own: the featured ones, and the others once chosen. */
const listed = ref([...new Set([...featured, ...initial.codes])])
const buttons = computed(() => rates.filter(rate => listed.value.includes(codeOf(rate))))
const others = computed(() => options.value.filter(({ code }) => !listed.value.includes(code)))

function toggle(code: string) {
	const changed = toggleCode(codes.value, code, known)
	if (changed === codes.value && !codes.value.includes(code)) {
		toast.add({ id: 'series', title: t('history.tooMany', { max: MAX_SERIES }), icon: 'i-lucide-info' })
	}
	codes.value = changed
	if (changed.includes(code) && !listed.value.includes(code)) {
		listed.value.push(code)
	}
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
				isPerSeveral: Boolean(rate.per),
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
/** Rates of other sizes would be flat lines on an axis in bolivars. */
const isRelative = computed(() => view.value.series.length > 1 && view.value.series.some(({ code }) => !featured.includes(code)))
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
/** On a phone, four columns only fit with smaller text and less space. */
const isCrowded = computed(() => view.value.series.length > 3)
const rows = computed(() => {
	const byDay = view.value.series.map(({ points }) => new Map(points.map(point => [point.day, point])))
	const days = [...new Set(byDay.flatMap(points => [...points.keys()]))].sort().reverse()
	return days.map(day => ({ day, points: byDay.map(points => points.get(day) ?? null) }))
})
const shown = computed(() => (showsAll.value ? rows.value : rows.value.slice(0, SHOWN)))

const message = computed<SharedMessage | null>(() => {
	const lines = view.value.series.flatMap(({ name, unit, summary }) => (summary
		? [`${name} (${unit}): ${formatSigned(summary.change.amount)} Bs${summary.change.percent ? ` (${formatSigned(summary.change.percent)} %)` : ''}. ${lowestOf(summary)} · ${highestOf(summary)}`]
		: []))
	return lines.length
		? { lines: [t('history.shared', { from: formatFullDay(view.value.range.from), to: formatFullDay(view.value.range.to) }), ...lines], rates: [], search: `?${new URLSearchParams(query.value)}` }
		: null
})
// Collapsed on phones, or the chart would start below the first screen. Until the
// page is ready the width decides, in CSS: the server does not know it.
const summaryOpen = ref<boolean | null>(null)
onMounted(() => (summaryOpen.value = window.matchMedia('(min-width: 40rem)').matches))

function lowestOf({ lowest }: HistorySummary): string {
	return t('history.lowest', { rate: formatRate(lowest.rate), day: formatShortDay(lowest.day) })
}
function highestOf({ highest }: HistorySummary): string {
	return t('history.highest', { rate: formatRate(highest.rate), day: formatShortDay(highest.day) })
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

		<div class="flex flex-wrap gap-2" role="group" aria-labelledby="series-label">
			<p id="series-label" class="w-full text-xs text-muted">
				{{ $t('history.series', { max: MAX_SERIES }) }}
			</p>
			<button
				v-for="rate in buttons"
				:key="codeOf(rate)"
				type="button"
				class="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11"
				:class="codes.includes(codeOf(rate)) ? 'border-primary bg-primary/10 font-semibold' : 'border-default text-toned'"
				:aria-pressed="codes.includes(codeOf(rate))"
				@click="toggle(codeOf(rate))"
			>
				<!-- A checkbox in the colour of its line: a plain pill did not look like a choice. -->
				<span
					class="flex size-4.5 shrink-0 items-center justify-center rounded border-2"
					:style="{ borderColor: `var(${rate.color})`, backgroundColor: codes.includes(codeOf(rate)) ? `var(${rate.color})` : undefined }"
					aria-hidden="true"
				>
					<UIcon v-if="codes.includes(codeOf(rate))" name="i-lucide-check" class="size-3.5 text-(--ui-bg)" />
				</span>
				{{ rate.name }}
			</button>
			<CurrencyPopover v-if="others.length" :label="$t('rates.others')" :options="others" @choose="toggle">
				<button
					type="button"
					class="flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-default px-3 text-sm text-toned focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11"
				>
					{{ $t('rates.others') }}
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
			<div v-if="view.series.length" class="flex flex-col">
				<h2 class="-mt-2">
					<button
						type="button"
						class="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
						:aria-expanded="summaryOpen ?? true"
						aria-controls="history-summary"
						@click="summaryOpen = !summaryOpen"
					>
						<UIcon name="i-lucide-chevron-down" class="size-5 shrink-0 text-primary transition-transform" :class="summaryOpen === null ? 'sm:rotate-180' : { 'rotate-180': summaryOpen }" />
						{{ $t('history.summary') }}
					</button>
				</h2>
				<!-- What must be seen even when collapsed. -->
				<p class="flex-wrap gap-x-4 gap-y-1 text-xs" :class="summaryOpen === null ? 'flex sm:hidden' : summaryOpen ? 'hidden' : 'flex'">
					<span v-for="entry in view.series" :key="entry.code" class="flex items-center gap-1.5 whitespace-nowrap">
						<span class="series-text font-semibold" :style="{ '--series': `var(${entry.color})` }">{{ entry.name }}</span>
						<RateChange v-if="entry.summary" :change="entry.summary.change" percent-only class="font-semibold" />
						<span v-else>—</span>
					</span>
				</p>
				<dl id="history-summary" class="grid-cols-1 gap-3 pt-1" :class="[summaryOpen === null ? 'hidden sm:grid' : summaryOpen ? 'grid' : 'hidden', isCrowded ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3']">
					<div v-for="entry in view.series" :key="entry.code" class="flex items-start gap-3">
						<CoinIcon :symbol="entry.symbol" :color="entry.color" />
						<div class="min-w-0">
							<dt class="text-sm">
								<span class="font-semibold">{{ entry.name }}</span> <span class="text-xs text-muted">{{ entry.unit }}</span>
							</dt>
							<dd v-if="entry.summary">
								<RateChange :change="entry.summary.change" unit="Bs" class="font-bold" />
								<span class="tabular flex flex-wrap gap-x-3 text-xs text-muted">
									<span class="whitespace-nowrap">{{ lowestOf(entry.summary) }}</span>
									<span class="whitespace-nowrap">{{ highestOf(entry.summary) }}</span>
								</span>
							</dd>
							<dd v-else class="text-xs text-muted">
								{{ $t(entry.points.length ? 'history.onePoint' : 'dates.emptyRange') }}
							</dd>
						</div>
					</div>
				</dl>
			</div>

			<HistoryChart v-if="hasPoints" :series="view.series" :range="view.range" :is-relative="isRelative" :label="$t(isRelative ? 'history.chartLabelRelative' : 'history.chartLabel', { rates: view.series.map(({ name }) => name).join(', ') })" />
			<USkeleton v-else-if="isPending" class="h-65 w-full" />

			<ul v-if="hasPoints" class="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs" :aria-label="$t('history.legend')">
				<li v-for="entry in view.series" :key="entry.code" class="flex items-center gap-2">
					<span class="w-5 border-t-3" :class="{ 'border-dashed': entry.isDerived }" :style="{ borderColor: `var(${entry.color})` }" aria-hidden="true" />
					<span>{{ entry.name }} <span v-if="entry.isPerSeveral" class="text-muted">({{ entry.unit }})</span></span>
				</li>
			</ul>

			<div v-if="hasPoints" class="flex flex-col gap-1 text-xs text-muted">
				<p v-if="starts.length" class="font-semibold">
					{{ starts.join(' ') }}
				</p>
				<p>
					{{ $t(isRelative ? 'history.noteRelative' : 'history.note') }} {{ grouping === 'day' ? '' : $t('history.groupNote') }}
				</p>
			</div>
		</UCard>

		<UCard v-if="rows.length" as="section" :aria-label="$t('history.tableOf')" class="transition-opacity" :class="{ 'opacity-60': isPending }" :ui="{ body: 'flex flex-col gap-3 p-3 sm:p-4' }">
			<!-- Four columns are wider than the narrowest phones. -->
			<div class="overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary" :tabindex="isCrowded ? 0 : undefined" :role="isCrowded ? 'region' : undefined" :aria-label="isCrowded ? $t('history.tableOf') : undefined">
				<table class="tabular w-full" :class="isCrowded ? 'text-xs sm:text-sm' : 'text-sm'">
					<caption class="sr-only">
						{{ $t('history.tableOf') }}
					</caption>
					<thead>
						<tr class="border-b border-default text-xs text-muted">
							<th scope="col" class="py-1.5 text-left align-bottom font-medium">
								{{ $t('dates.date') }}
							</th>
							<th v-for="entry in view.series" :key="entry.code" scope="col" class="py-1.5 text-right align-bottom font-semibold" :class="isCrowded ? 'pl-1 sm:pl-2' : 'pl-2'" :style="{ '--series': `var(${entry.color})` }">
								<span class="series-text inline-flex justify-end" :class="isCrowded ? 'flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-1.5' : 'items-center gap-1.5'">
									<span class="w-3 shrink-0 border-t-3 border-(--series)" :class="{ 'border-dashed': entry.isDerived }" aria-hidden="true" />
									{{ entry.name }}
								</span>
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
							<td v-for="(point, index) in row.points" :key="view.series[index]!.code" class="py-2 text-right font-semibold whitespace-nowrap" :class="isCrowded ? 'pl-1 sm:pl-2' : 'pl-2'">
								{{ point ? formatRate(point.rate) : '—' }}
								<!-- On a phone the amount does not fit: it is in the guide of the chart. -->
								<span v-if="!single && point?.change" class="block text-xs font-normal">
									<RateChange :change="point.change" percent-only class="sm:hidden" :class="{ 'gap-0.5 text-[11px] [&>.iconify]:size-3': isCrowded }" />
									<RateChange :change="point.change" class="max-sm:hidden" />
								</span>
							</td>
							<td v-if="single" class="py-2 pl-2 text-right">
								<RateChange v-if="row.points[0]?.change" :change="row.points[0].change" class="max-sm:text-xs" />
								<span v-else>—</span>
							</td>
						</tr>
					</tbody>
				</table>
			</div>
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
