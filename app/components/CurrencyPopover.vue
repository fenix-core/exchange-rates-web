<script setup lang="ts">
// Dropdown of currencies with a filter. The default slot is its button; keep
// HTML comments out of it, or the popover closes as soon as it opens.
import type { CurrencyOption } from './CurrencyList.vue'

const props = defineProps<{ label: string, options: CurrencyOption[], selected?: string, align?: 'start' | 'end', focusAfter?: () => void }>()
const emit = defineEmits<{ choose: [code: string] }>()
const open = ref(false)

function choose(code: string) {
	open.value = false
	emit('choose', code)
}

const content = computed(() => ({
	align: props.align ?? 'start',
	collisionPadding: 12,
	onOpenAutoFocus: (event: Event) => {
		// With fingers, focusing the filter would open the keyboard over the list.
		if (matchMedia('(pointer: coarse)').matches) {
			event.preventDefault()
		}
	},
	onCloseAutoFocus: (event: Event) => {
		if (props.focusAfter) {
			event.preventDefault()
			props.focusAfter()
		}
	},
}))
</script>

<template>
	<UPopover v-model:open="open" :content="content">
		<slot :open="open" />
		<template #content>
			<CurrencyList :label="label" :options="options" :selected="selected" @choose="choose" />
		</template>
	</UPopover>
</template>
