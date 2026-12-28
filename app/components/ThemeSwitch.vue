<script setup lang="ts">
// Sun on the left for light, moon on the right for dark.
const colorMode = useColorMode()
const isDark = computed({
	get: () => colorMode.value === 'dark',
	set: dark => (colorMode.preference = dark ? 'dark' : 'light'),
})
</script>

<template>
	<!-- The theme is only known in the browser: keep the space meanwhile. -->
	<ClientOnly>
		<button
			type="button"
			role="switch"
			:aria-checked="isDark"
			aria-label="Modo oscuro"
			:title="isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
			class="flex h-11 cursor-pointer items-center rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-primary"
			@click="isDark = !isDark"
		>
			<span class="relative flex h-7 w-13 items-center justify-between rounded-full bg-accented px-1.5 ring ring-accented">
				<UIcon name="i-lucide-sun" class="size-3.5 text-muted" />
				<UIcon name="i-lucide-moon" class="size-3.5 text-muted" />
				<span
					class="absolute left-0.5 grid size-6 place-items-center rounded-full bg-default shadow transition-transform motion-reduce:transition-none"
					:class="{ 'translate-x-6': isDark }"
				>
					<UIcon :name="isDark ? 'i-lucide-moon' : 'i-lucide-sun'" class="size-4 text-primary" />
				</span>
			</span>
		</button>
		<template #fallback>
			<span class="h-11 w-15" />
		</template>
	</ClientOnly>
</template>
