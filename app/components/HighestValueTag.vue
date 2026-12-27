<script setup lang="ts">
defineProps<{ article: string, rate: Decimal, nextStartsAt: number | null }>()
</script>

<template>
	<UPopover :content="{ align: 'start' }">
		<button
			type="button"
			class="-my-2 inline-flex min-h-11 cursor-pointer items-center focus-visible:outline-2 focus-visible:outline-primary"
		>
			<span class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-teal-800 dark:text-primary">
				Mayor valor
				<UIcon name="i-lucide-info" class="size-3.5" />
			</span>
		</button>
		<template #content>
			<div class="flex max-w-xs flex-col gap-2 p-4 text-sm">
				<p>
					Es la moneda del BCV con la tasa más alta, llamada <strong>Moneda de Mayor Valor (MMV)</strong>. Su tasa es
					el <strong>Tipo de Cambio de la Moneda de Mayor Valor (TCMMV)</strong> y se usa para expresar multas.
				</p>
				<p class="text-muted">
					{{ nextStartsAt === null ? 'Hoy es' : `El ${formatDay(nextStartsAt)} será` }} {{ article }}, con
					{{ formatRate(rate) }} Bs. Se calcula cada vez y puede cambiar de moneda. Este sitio no calcula multas ni
					impuestos.
				</p>
			</div>
		</template>
	</UPopover>
</template>
