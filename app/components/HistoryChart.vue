<script setup lang="ts">
import type { DayRange } from '#shared/utils/days'

export interface ChartSeries {
	code: string
	name: string
	/** What the rate is for: `1 $`, `1.000 COP`. */
	unit: string
	/** CSS custom property with its colour. */
	color: string
	/** Worked out from other rates: its line is dashed. */
	isDerived: boolean
	/** Already multiplied by the units the rate is shown for. */
	points: HistoryPoint[]
}

/**
 * Lines in bolivars or, for rates of very different sizes, in how much each one
 * has changed since its first point. The same data is in the table of the page.
 */
const props = defineProps<{ series: ChartSeries[], range: DayRange, label: string, isRelative?: boolean }>()

const { formatDayTitle, formatShortDay } = useLocalDates()
const { copied, copy } = useCopy()

// Drawn in the browser, at its real width; the space is kept from the start.
const HEIGHT = 260
const TOP = 12
const BOTTOM = HEIGHT - 26
const LABEL_GAP = 15
const box = useTemplateRef<HTMLElement>('box')
const width = ref(0)
onMounted(() => {
	width.value = box.value!.clientWidth
	const observer = new ResizeObserver(([entry]) => (width.value = Math.round(entry!.contentRect.width)))
	observer.observe(box.value!)
	onBeforeUnmount(() => observer.disconnect())
})

/** Where a rate goes on the axis. */
function valueOf(rate: Decimal, [first]: HistoryPoint[]): number {
	return Number(props.isRelative ? compareRates(first!.rate, rate).percent ?? 0 : rate)
}

const drawn = computed(() => {
	const visible = props.series.filter(({ points }) => points.length)
	if (!width.value || !visible.length) {
		return null
	}
	const scale = valueScale(visible.flatMap(({ points }) => points.map(({ rate }) => valueOf(rate, points))))
	const ticks = scale.ticks.map(value => ({ value, text: props.isRelative
		? `${formatSigned(new Decimal(value.toFixed(scale.decimals)), scale.decimals)} %`
		: formatAmount(new Decimal(value.toFixed(scale.decimals)), scale.decimals) }))
	const left = Math.max(...ticks.map(({ text }) => text.length)) * 6.5 + 10
	const besideNames = width.value - Math.max(...visible.map(({ name }) => name.length)) * 6.6 - 16
	// Long names would leave no room for the lines on a phone: the legend has them.
	const hasNames = besideNames - left > width.value * 0.45
	const right = hasNames ? besideNames : width.value - 18
	const start = Date.parse(props.range.from)
	const span = Date.parse(props.range.to) - start || 1
	const x = (day: string) => left + ((Date.parse(day) - start) / span) * (right - left)
	const y = (value: number) => BOTTOM - ((value - scale.low) / (scale.high - scale.low)) * (BOTTOM - TOP)

	const lines = visible.map(({ points, ...entry }) => {
		const spots = points.map(({ day, rate }) => ({ day, x: x(day), y: y(valueOf(rate, points)) }))
		return { ...entry, path: spots.map((spot, index) => `${index ? 'L' : 'M'}${spot.x.toFixed(1)} ${spot.y.toFixed(1)}`).join(''), end: spots.at(-1)! }
	})
	const labels = spreadLabels(lines.map(({ end }) => end.y), LABEL_GAP, TOP, BOTTOM)
	return {
		left,
		right,
		hasNames,
		x,
		y,
		ticks: ticks.map(tick => ({ ...tick, y: y(tick.value) })),
		days: dayTicks(props.range.from, props.range.to, Math.max(2, Math.min(7, Math.floor((right - left) / 90) + 1))),
		lines: lines.map((line, index) => ({ ...line, labelY: labels[index]! })),
	}
})

// --- Guide: the value of every series on a day ------------------------------------

const days = computed(() => [...new Set(props.series.flatMap(({ points }) => points.map(({ day }) => day)))].sort())
const active = ref<string | null>(null)
/** Stays open after a click, to select or copy what it says. */
const isPinned = ref(false)
function close() {
	active.value = null
	isPinned.value = false
}
function leave() {
	if (!isPinned.value) {
		active.value = null
	}
}
// The rates refresh by themselves: only a day that is gone closes it.
watch(days, (list) => {
	if (active.value && !list.includes(active.value)) {
		close()
	}
})
onMounted(() => {
	const closeFromOutside = ({ target }: PointerEvent) => {
		if (isPinned.value && !box.value?.contains(target as Node)) {
			close()
		}
	}
	document.addEventListener('pointerdown', closeFromOutside)
	onBeforeUnmount(() => document.removeEventListener('pointerdown', closeFromOutside))
})

const guide = computed(() => {
	if (!drawn.value || !active.value || !days.value.includes(active.value)) {
		return null
	}
	const day = active.value
	const x = drawn.value.x(day)
	return {
		day,
		x,
		onLeft: x > width.value / 2,
		values: props.series.map(({ code, name, unit, color, isDerived, points }) => {
			const found = rateOn(points, day)
			return { code, name, unit, color, isDerived, text: found ? `${formatRate(found.rate)} Bs` : '—', change: points.find(point => point.day === day)?.change ?? null, y: found ? drawn.value!.y(valueOf(found.rate, points)) : null }
		}),
	}
})

const guideText = computed(() => (guide.value
	? [formatDayTitle(guide.value.day), ...guide.value.values.map(({ name, unit, text, change }) => {
			const percent = change?.percent ? ` (${formatSigned(change.percent)} %)` : ''
			return `${name} (${unit}): ${text}${change ? ` · ${formatSigned(change.amount)}${percent}` : ''}`
		})].join('\n')
	: ''))

function dayAt(event: MouseEvent): string | null {
	if (!drawn.value || !days.value.length) {
		return null
	}
	const { x } = drawn.value
	const pointer = event.clientX - box.value!.getBoundingClientRect().left
	return days.value.reduce((nearest, day) => (Math.abs(x(day) - pointer) < Math.abs(x(nearest) - pointer) ? day : nearest))
}

function follow(event: PointerEvent) {
	if (!isPinned.value) {
		active.value = dayAt(event)
	}
}

/** Pins the day; on the pinned one, lets it go. */
function pin(event: MouseEvent) {
	// The end of selecting text, released over the chart.
	if (isPinned.value && getSelection()?.toString()) {
		return
	}
	const day = dayAt(event)
	if (isPinned.value && day === active.value) {
		close()
	}
	else if (day) {
		active.value = day
		isPinned.value = true
	}
}

function step(event: KeyboardEvent) {
	const last = days.value.length - 1
	const index = active.value ? days.value.indexOf(active.value) : last + 1
	const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[event.key]
	if (event.key === 'Escape') {
		close()
		box.value?.focus()
	}
	// Not on the buttons inside.
	if (event.key === 'Enter' && event.target === box.value && active.value) {
		isPinned.value = !isPinned.value
	}
	if (target !== undefined && last >= 0) {
		event.preventDefault()
		active.value = days.value[Math.max(0, Math.min(last, target))]!
	}
}
</script>

<template>
	<div
		ref="box"
		class="relative cursor-pointer touch-pan-y rounded-lg select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
		:style="{ height: `${HEIGHT}px` }"
		tabindex="0"
		role="group"
		:aria-label="$t('history.chartKeys')"
		@pointermove="follow"
		@pointerdown="follow"
		@pointerleave="leave"
		@click="pin"
		@keydown="step"
		@blur="leave"
	>
		<svg v-if="drawn" :width="width" :height="HEIGHT" role="img" :aria-label="label" class="block text-[11px]">
			<g class="fill-(--ui-text-muted)">
				<template v-for="tick in drawn.ticks" :key="tick.value">
					<line :x1="drawn.left" :x2="drawn.right" :y1="tick.y" :y2="tick.y" stroke="var(--ui-border)" />
					<text class="tabular" :x="drawn.left - 6" :y="tick.y + 4" text-anchor="end">{{ tick.text }}</text>
				</template>
				<text v-for="(day, index) in drawn.days" :key="day" :x="drawn.x(day)" :y="HEIGHT - 6" :text-anchor="index === 0 ? 'start' : 'middle'">{{ formatShortDay(day) }}</text>
			</g>
			<line v-if="guide" :x1="guide.x" :x2="guide.x" :y1="TOP" :y2="BOTTOM" stroke="var(--ui-text-muted)" />
			<g v-for="line in drawn.lines" :key="line.code">
				<path
					:d="line.path"
					fill="none"
					:stroke="`var(${line.color})`"
					stroke-width="2"
					stroke-linejoin="round"
					stroke-linecap="round"
					:stroke-dasharray="line.isDerived ? '5 5' : undefined"
				/>
				<!-- Ties the name to its line when they are apart. -->
				<line v-if="drawn.hasNames && (Math.abs(line.labelY - line.end.y) > 3 || drawn.right - line.end.x > 12)" :x1="line.end.x + 5" :y1="line.end.y" :x2="drawn.right + 9" :y2="line.labelY" stroke="var(--ui-border-accented)" />
				<circle :cx="line.end.x" :cy="line.end.y" r="4" :fill="`var(${line.color})`" stroke="var(--ui-bg)" stroke-width="2" />
				<text v-if="drawn.hasNames" class="fill-(--ui-text) font-semibold" :x="drawn.right + 11" :y="line.labelY + 4">{{ line.name }}</text>
			</g>
			<template v-if="guide">
				<template v-for="value in guide.values" :key="value.code">
					<circle v-if="value.y !== null" :cx="guide.x" :cy="value.y" r="5" :fill="`var(${value.color})`" stroke="var(--ui-bg)" stroke-width="2" />
				</template>
			</template>
		</svg>
		<!-- Read aloud only when moving with the keyboard. -->
		<div
			class="absolute top-0 z-10 rounded-lg border bg-default px-3 py-2 text-xs shadow-md"
			:class="[guide ? '' : 'sr-only', guide?.onLeft ? 'left-0' : 'right-0', isPinned ? 'cursor-auto border-primary select-text' : 'pointer-events-none border-default']"
			@click.stop
		>
			<div role="status">
				<template v-if="guide">
					<p class="text-muted">
						{{ formatDayTitle(guide.day) }}
					</p>
					<div v-for="value in guide.values" :key="value.code" class="sm:flex sm:items-center sm:justify-between sm:gap-3">
						<p class="flex items-center gap-2">
							<span class="w-3 border-t-2" :class="{ 'border-dashed': value.isDerived }" :style="{ borderColor: `var(${value.color})` }" aria-hidden="true" />
							<span class="tabular font-semibold">{{ value.text }}</span>
							<span class="text-muted">{{ value.name }}</span>
						</p>
						<!-- Only on the days its rate changes. -->
						<RateChange v-if="value.change" :change="value.change" class="max-sm:ml-5" />
					</div>
				</template>
			</div>
			<div v-if="guide && isPinned" class="mt-2 flex gap-2 select-none">
				<UButton
					:icon="copied === guideText ? 'i-lucide-check' : 'i-lucide-copy'"
					:label="copied === guideText ? $t('common.copied') : $t('dates.copy')"
					color="neutral"
					variant="outline"
					size="xs"
					class="pointer-coarse:min-h-11"
					@click="copy(guideText)"
				/>
				<UButton icon="i-lucide-x" :aria-label="$t('history.closeDetails')" color="neutral" variant="ghost" size="xs" class="ml-auto pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:justify-center" @click="close" />
			</div>
		</div>
	</div>
</template>
