<script setup lang="ts">
// AdSense requires a privacy policy that discloses third-party ad cookies.
const config = useRuntimeConfig().public

useSeoMeta({
	title: 'Política de privacidad',
	description: `Cómo ${config.siteName} usa cookies, publicidad y verificación anti-bots.`,
})
</script>

<template>
	<article class="flex max-w-3xl flex-col gap-4 pt-6 text-sm leading-relaxed">
		<h1 class="text-2xl font-bold">
			Política de privacidad
		</h1>

		<p>
			{{ config.siteName }} muestra tasas de cambio de referencia. No pedimos registro ni datos personales para usar
			el sitio. La calculadora funciona en tu navegador. Tu última operación, los cálculos recientes, las opciones y el sentido de la conversión se guardan
			solo en tu dispositivo.
		</p>

		<h2 class="text-lg font-semibold">
			Publicidad
		</h2>
		<p>
			Usamos Google AdSense para mostrar anuncios. Google y sus socios pueden usar cookies para mostrar anuncios
			basados en tus visitas a este y otros sitios. Puedes desactivar la publicidad personalizada en
			<a href="https://adssettings.google.com" class="text-primary underline" rel="noopener" target="_blank">la configuración de anuncios de Google</a>.
			Más información en
			<a href="https://policies.google.com/technologies/ads" class="text-primary underline" rel="noopener" target="_blank">cómo usa Google las cookies en publicidad</a>.
		</p>

		<h2 class="text-lg font-semibold">
			Verificación anti-bots
		</h2>
		<p>
			Para proteger el servicio de tráfico automatizado usamos un servicio de verificación (Cloudflare Turnstile o
			Google reCAPTCHA), que puede procesar datos técnicos de tu navegador. Tras verificarte guardamos una cookie
			técnica, cifrada, válida por unas horas.
		</p>

		<h2 class="text-lg font-semibold">
			Exactitud
		</h2>
		<p>
			Las tasas provienen de fuentes públicas y se muestran solo como referencia. Verifica con la fuente oficial
			antes de realizar operaciones.
		</p>
	</article>
</template>
