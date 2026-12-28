<script setup lang="ts">
defineProps<{ loading: boolean }>()
defineEmits<{ refresh: [] }>()
</script>

<template>
	<UButton
		icon="i-lucide-refresh-cw"
		color="neutral"
		variant="ghost"
		class="size-11 justify-center"
		:aria-label="$t('common.refresh')"
		:loading="loading"
		@click="$emit('refresh')"
	/>
</template>
