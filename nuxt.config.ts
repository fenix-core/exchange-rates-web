// Universal rendering: pages are server-rendered (SEO, fast first paint) and
// then hydrate into an SPA. Rate pages use stale-while-revalidate so the
// upstream API is hit at most once per window regardless of traffic.
export default defineNuxtConfig({
	compatibilityDate: '2026-10-01',
	devtools: { enabled: true },

	modules: ['@nuxt/ui', '@nuxtjs/i18n'],

	// Spanish keeps its addresses; English lives under `/en`. The language is
	// always the one of the address: nobody is redirected.
	i18n: {
		defaultLocale: 'es',
		strategy: 'prefix_except_default',
		locales: [
			{ code: 'es', language: 'es', file: 'es.json' },
			{ code: 'en', language: 'en', file: 'en.json' },
		],
		detectBrowserLanguage: false,
		customRoutes: 'config',
		pages: {
			'[country]/diferencias': { en: '/[country]/differences' },
			'[country]/calculadora': { en: '/[country]/calculator' },
			'[country]/historial': { en: '/[country]/history' },
			'[country]/consultar-fecha': { en: '/[country]/rates-by-date' },
			'privacidad': { en: '/privacy' },
		},
	},

	css: ['~/assets/css/main.css'],

	app: {
		head: {
			link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
			meta: [{ name: 'theme-color', content: '#0f766e' }],
		},
	},

	routeRules: {
		// Single country for now; `/` becomes a real landing once there are more.
		'/': { redirect: { to: '/ve', statusCode: 302 } },
		'/en': { redirect: { to: '/en/ve', statusCode: 302 } },
		'/ve': { swr: 120 },
		'/en/ve': { swr: 120 },
		'/ve/diferencias': { swr: 120 },
		'/en/ve/differences': { swr: 120 },
		'/ve/calculadora': { swr: 120 },
		'/en/ve/calculator': { swr: 120 },
		'/privacidad': { swr: 3600 },
		'/en/privacy': { swr: 3600 },
		// Not cached: their address carries the query. The BFF caches the data.
		'/ve/historial': { headers: { 'cache-control': 'no-cache' } },
		'/en/ve/history': { headers: { 'cache-control': 'no-cache' } },
		'/ve/consultar-fecha': { headers: { 'cache-control': 'no-cache' } },
		'/en/ve/rates-by-date': { headers: { 'cache-control': 'no-cache' } },
		'/api/history/**': { cors: false, headers: { 'cache-control': 'no-store' } },
		'/api/rates/**': { cors: false, headers: { 'cache-control': 'no-store' } },
	},

	experimental: {
		// Data inside the HTML: as a separate cached file it could come from
		// another moment and not match the rates already on screen.
		payloadExtraction: false,
	},

	runtimeConfig: {
		// Server-only (NUXT_* env vars override each key).
		apiBaseUrl: 'https://rates-api.jeaninformatico.com',
		// Shared secret the SSR pass sends to our own BFF so it skips the captcha gate.
		internalToken: '',
		// Seals the "human verified" session cookie (≥ 32 chars).
		sessionPassword: '',
		captchaSecretKey: '',
		recaptchaMinScore: 0.5,
		public: {
			siteUrl: 'http://localhost:3000',
			siteName: 'Tasas de Cambio',
			// '' disables the captcha gate; 'turnstile' | 'recaptcha'.
			captchaProvider: '',
			captchaSiteKey: '',
			// AdSense publisher id (ca-pub-XXXXXXXXXXXXXXXX). Empty → placeholders.
			adsenseClient: '',
			adSlots: {
				inFeed: '',
				bottom: '',
			},
			refreshIntervalSeconds: 300,
		},
	},

	icon: {
		serverBundle: { collections: ['lucide'] },
	},

	typescript: {
		strict: true,
	},
})
