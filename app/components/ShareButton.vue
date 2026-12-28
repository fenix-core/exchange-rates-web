<script setup lang="ts">
/** `null` while there is nothing to share. */
defineProps<{ message: SharedMessage | null }>()

const { share } = useShare()
</script>

<template>
	<UButton
		icon="i-lucide-share-2"
		color="neutral"
		variant="ghost"
		class="size-11 justify-center"
		:aria-label="$t('share.button')"
		:disabled="!message"
		@click="message && share(message)"
	/>
</template>
