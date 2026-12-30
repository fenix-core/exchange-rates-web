<script setup lang="ts">
import { parseDate, type DateValue } from '@internationalized/date'
import { isRangeAllowed, type DayRange } from '#shared/utils/days'

/** Month to choose a day, several or a range. Days travel as `2026-12-28`. */
const props = defineProps<{
	mode: DateMode
	today: string
	/** Day of a published rate that is not in force yet. */
	nextDay: string | null
	/** Days of the month on screen with a rate of their own, once known. */
	publishedDays: Set<string> | null
}>()
const days = defineModel<string[]>('days', { required: true })
const range = defineModel<DayRange>('range', { required: true })
/** Any day of the month on screen. */
const month = defineModel<string>('month', { required: true })

// With several days, the calendar jumps to the last one whenever they change.
// Bring it back to the month being looked at: more of its days may follow. It
// keeps its own month, so the jump has to be followed before it is undone.
const jump = shallowRef<DateValue | null>(null)
let isUpdatingDays = false
watch(days, () => (isUpdatingDays = true), { flush: 'sync' })
watch(days, () => (isUpdatingDays = false), { flush: 'post' })

const placeholder = computed({
	get: () => jump.value ?? parseDate(month.value),
	set: (value: DateValue) => {
		if (props.mode === 'days' && isUpdatingDays) {
			jump.value = value
			nextTick(() => (jump.value = null))
		} else {
			month.value = dayOf(value)
		}
	},
})
const lastDay = computed(() => (props.mode !== 'range' && props.nextDay && props.nextDay > props.today ? props.nextDay : props.today))

function dayOf(date: DateValue): string {
	return date.toString().slice(0, 10)
}

// --- Range: it is passed on once it has both ends -------------------------------

type Draft = { start: DateValue | undefined, end: DateValue | undefined }
const draft = shallowRef<Draft>({ start: undefined, end: undefined })
watch(range, ({ from, to }) => (draft.value = { start: parseDate(from), end: parseDate(to) }), { immediate: true })
/** First day chosen, while the last one is missing. */
const anchor = computed(() => (draft.value.start && !draft.value.end ? dayOf(draft.value.start) : null))

function updateRange(value: Partial<Draft> | null | undefined) {
	draft.value = { start: value?.start, end: value?.end }
	if (value?.start && value.end) {
		range.value = { from: dayOf(value.start), to: dayOf(value.end) }
	}
}

// --- Days ------------------------------------------------------------------------

function isDisabled(date: DateValue): boolean {
	const day = dayOf(date)
	if (day > props.today && day !== lastDay.value) {
		return true
	}
	if (props.mode === 'days') {
		return days.value.length >= MAX_DAYS && !days.value.includes(day)
	}
	if (props.mode === 'range' && anchor.value) {
		const [from, to] = [anchor.value, day].sort() as [string, string]
		return !isRangeAllowed({ from, to }, props.today)
	}
	return false
}

function isSelected(day: string): boolean {
	return props.mode === 'range' ? day >= range.value.from && day <= range.value.to : days.value.includes(day)
}

/** Only a hint: a day without its own rate can be chosen too. */
function toneOf(date: DateValue): string {
	const day = dayOf(date)
	if (isSelected(day) || anchor.value) {
		return ''
	}
	if (day === props.nextDay && day > props.today) {
		return 'font-bold text-next-text underline underline-offset-4'
	}
	const isKnown = props.publishedDays && day.slice(0, 7) === month.value.slice(0, 7) && day <= props.today
	return isKnown ? (props.publishedDays!.has(day) ? 'font-semibold' : 'text-muted') : ''
}

const common = computed(() => ({
	weekStartsOn: 1 as const,
	fixedWeeks: false,
	yearControls: false,
	maxValue: parseDate(lastDay.value),
	isDateDisabled: isDisabled,
	ui: { root: 'w-full max-w-sm', cellTrigger: 'size-11 text-sm', heading: 'text-base font-semibold [&_[data-slot=label]]:first-letter:uppercase' },
}))
</script>

<template>
	<div class="flex flex-col items-center gap-2">
		<UCalendar
			v-if="mode === 'range'"
			v-model:placeholder="placeholder"
			range
			v-bind="common"
			:model-value="draft"
			@update:model-value="updateRange"
		>
			<template #day="{ day }">
				<span :class="toneOf(day)">{{ day.day }}</span>
			</template>
		</UCalendar>
		<UCalendar
			v-else-if="mode === 'days'"
			v-model:placeholder="placeholder"
			multiple
			v-bind="common"
			:model-value="days.map(day => parseDate(day))"
			@update:model-value="days = ([$event ?? []].flat() as DateValue[]).map(dayOf).sort()"
		>
			<template #day="{ day }">
				<span :class="toneOf(day)">{{ day.day }}</span>
			</template>
		</UCalendar>
		<UCalendar
			v-else
			v-model:placeholder="placeholder"
			prevent-deselect
			v-bind="common"
			:model-value="days[0] ? parseDate(days[0]) : undefined"
			@update:model-value="$event && (days = [dayOf($event as DateValue)])"
		>
			<template #day="{ day }">
				<span :class="toneOf(day)">{{ day.day }}</span>
			</template>
		</UCalendar>
		<p class="text-xs text-muted" role="status">
			{{ anchor ? $t('dates.chooseLast') : mode === 'range' ? $t('dates.rangeHint') : mode === 'days' ? $t('dates.daysHint', { count: days.length, max: MAX_DAYS }) : $t('dates.dayHint') }}
		</p>
	</div>
</template>
