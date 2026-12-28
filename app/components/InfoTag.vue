<script setup lang="ts">
/** Pill that opens an explanation. The slot is its text. */
defineProps<{
	label: string
	/** Next to a long name: the label is only read aloud. */
	iconOnly?: boolean
}>()
</script>

<template>
	<UPopover :content="{ align: 'end', collisionPadding: 12 }" arrow>
		<button
			type="button"
			class="-my-2 inline-flex min-h-11 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-primary"
			:class="{ '-mr-2.5 min-w-11': iconOnly }"
		>
			<span
				class="inline-flex items-center gap-1 rounded-full bg-primary/10 text-xs font-semibold whitespace-nowrap text-teal-800 dark:text-primary"
				:class="iconOnly ? 'p-1' : 'px-2 py-0.5'"
			>
				<span :class="{ 'sr-only': iconOnly }">{{ label }}</span>
				<UIcon name="i-lucide-info" class="size-3.5" />
			</span>
		</button>
		<template #content>
			<div class="flex max-w-[min(20rem,calc(100vw-1.5rem))] flex-col gap-2 p-4 text-sm">
				<slot />
			</div>
		</template>
	</UPopover>
</template>
