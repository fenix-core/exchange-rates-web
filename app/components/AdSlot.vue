<script setup lang="ts">
// One AdSense unit. The space is reserved up front (min-height) so the ad
// loading late never shifts the rates around (CLS hurts Lighthouse and
// AdSense penalizes accidental clicks caused by layout jumps).
type SlotName = 'inFeed' | 'bottom'

const props = defineProps<{ name: SlotName }>()

declare global {
	interface Window { adsbygoogle?: unknown[] }
}

const config = useRuntimeConfig().public
const client = config.adsenseClient
const slotId = computed(() => config.adSlots[props.name])
const enabled = computed(() => Boolean(client && slotId.value))
const showPlaceholder = import.meta.dev && !enabled.value

onMounted(() => {
	if (!enabled.value) {
		return
	}
	try {
		(window.adsbygoogle = window.adsbygoogle || []).push({})
	}
	catch {
		// Ad blockers throw here; the page must keep working without ads.
	}
})
</script>

<template>
	<aside v-if="enabled || showPlaceholder" class="my-4 flex min-h-[100px] w-full items-center justify-center overflow-hidden sm:min-h-[120px]" :aria-label="$t('common.ad')">
		<ins
			v-if="enabled"
			class="adsbygoogle block w-full"
			:data-ad-client="client"
			:data-ad-slot="slotId"
			data-ad-format="auto"
			data-full-width-responsive="true"
		/>
		<div v-else class="flex h-[100px] w-full items-center justify-center rounded-md border border-dashed border-default text-xs text-dimmed">
			{{ $t('common.adPlaceholder', { name }) }}
		</div>
	</aside>
</template>
