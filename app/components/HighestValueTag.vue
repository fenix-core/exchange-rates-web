<script setup lang="ts">
defineProps<{ article: string, rate: Decimal, nextStartsAt: number | null }>()
</script>

<template>
	<InfoTag label="Mayor valor">
		<p>
			Es la moneda del BCV con la tasa más alta, llamada <strong>Moneda de Mayor Valor (MMV)</strong>. Su tasa es
			el <strong>Tipo de Cambio de la Moneda de Mayor Valor (TCMMV)</strong>.
		</p>
		<p>
			Sirve de referencia para pagos al Estado, como los tributos de alcaldías y gobernaciones y las multas
			tributarias. Se pagan en bolívares.
		</p>
		<p class="text-muted">
			{{ nextStartsAt === null ? 'Hoy es' : `El ${formatDay(nextStartsAt)} será` }} {{ article }}, con
			{{ formatRate(rate) }} Bs. Se calcula cada vez y puede cambiar de moneda. Este sitio no calcula tributos
			ni multas.
		</p>
	</InfoTag>
</template>
