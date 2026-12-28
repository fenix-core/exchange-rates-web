<script setup lang="ts">
// Solves the bot check once per session so client-side refreshes of the BFF
// are allowed (see server/utils/captcha.ts). Turnstile runs in
// "interaction-only" mode and reCAPTCHA v3 is invisible, so most visitors
// never see anything; the card only shows up if Turnstile asks for a click.

interface TurnstileApi {
	render: (element: HTMLElement, options: Record<string, unknown>) => string
	remove: (widgetId: string) => void
}
interface RecaptchaApi {
	ready: (callback: () => void) => void
	execute: (siteKey: string, options: { action: string }) => Promise<string>
}

declare global {
	interface Window {
		turnstile?: TurnstileApi
		grecaptcha?: RecaptchaApi
	}
}

const CAPTCHA_ACTION = 'rates'

const { locale } = useI18n()
const config = useRuntimeConfig().public
const provider = config.captchaProvider
const siteKey = config.captchaSiteKey
const captchaRequired = useCaptchaRequired()
const container = useTemplateRef<HTMLElement>('container')
const visible = ref(false)
const failed = ref(false)
let running = false
let turnstileWidgetId: string | null = null

function loadScript(src: string): Promise<void> {
	return new Promise((resolve, reject) => {
		if (document.querySelector(`script[src="${src}"]`)) {
			resolve()
			return
		}
		const script = document.createElement('script')
		script.src = src
		script.async = true
		script.defer = true
		script.onload = () => resolve()
		script.onerror = () => reject(new Error(`Failed to load ${src}`))
		document.head.appendChild(script)
	})
}

async function submitToken(token: string) {
	try {
		await $fetch('/api/captcha/verify', { method: 'POST', body: { token } })
		captchaRequired.value = false
		visible.value = false
		await refreshNuxtData()
	}
	catch {
		failed.value = true
	}
}

async function runTurnstile() {
	await loadScript('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit')
	// With render=explicit the global appears shortly after `onload`.
	for (let attempt = 0; attempt < 20 && !window.turnstile; attempt++) {
		await new Promise(resolve => setTimeout(resolve, 250))
	}
	if (!window.turnstile || !container.value) {
		throw new Error('Turnstile unavailable')
	}
	if (turnstileWidgetId) {
		window.turnstile.remove(turnstileWidgetId)
	}
	turnstileWidgetId = window.turnstile.render(container.value, {
		'sitekey': siteKey,
		'action': CAPTCHA_ACTION,
		'appearance': 'interaction-only',
		'language': locale.value,
		'callback': (token: string) => submitToken(token),
		'before-interactive-callback': () => (visible.value = true),
		'error-callback': () => (failed.value = true),
	})
}

async function runRecaptcha() {
	await loadScript(`https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`)
	const recaptcha = window.grecaptcha
	if (!recaptcha) {
		throw new Error('reCAPTCHA unavailable')
	}
	await new Promise<void>(resolve => recaptcha.ready(resolve))
	await submitToken(await recaptcha.execute(siteKey, { action: CAPTCHA_ACTION }))
}

async function challenge() {
	if (running || !provider || !siteKey) {
		return
	}
	running = true
	failed.value = false
	try {
		await (provider === 'recaptcha' ? runRecaptcha() : runTurnstile())
	}
	catch {
		failed.value = true
	}
	finally {
		running = false
	}
}

onMounted(async () => {
	if (!provider || !siteKey) {
		return
	}
	const status = await $fetch<{ enabled: boolean, human: boolean }>('/api/captcha/status').catch(() => null)
	if (status?.enabled && !status.human) {
		await challenge()
	}
})

watch(captchaRequired, (required) => {
	if (required) {
		challenge()
	}
})
</script>

<template>
	<div
		v-if="provider"
		v-show="visible || failed"
		class="fixed bottom-20 left-4 z-50 max-w-[calc(100vw-2rem)] rounded-lg border border-default bg-default p-3 shadow-lg sm:bottom-6"
		role="dialog"
		:aria-label="$t('captcha.label')"
	>
		<p class="mb-2 text-xs text-muted">
			{{ $t('captcha.text') }}
		</p>
		<div ref="container" />
		<UButton
			v-if="failed"
			class="mt-2"
			size="xs"
			:label="$t('common.retry')"
			icon="i-lucide-refresh-cw"
			@click="challenge"
		/>
	</div>
</template>
