# Agregar un país o un proveedor

Requisito: la API ya sirve `/v1/{country}/{provider}`. Si no, empezar por el playbook [new-provider](https://github.com/fenix-core/exchange-rates-api/blob/main/.ai/playbooks/new-provider.md) de la API.

1. **Catálogo:** agregar la entrada en `shared/utils/catalog.ts`. `dollarCurrency` es la moneda que hace de dólar en ese proveedor (USD, o USDT en P2P). El BFF y el sitemap la toman de ahí. Los textos van en español, y en inglés en `en`. Las tarjetas salen de `featured`, y su color, de `app/assets/css/main.css`.
   Una moneda que se obtiene dividiendo el dólar oficial entre el de otro país usa un proveedor `cross` con `upstream` ([peso colombiano](../specs/02-portal.md#peso-colombiano-w3)).
2. **Cache de página** (solo país nuevo): agregar `/{country}` y `/en/{country}`, con sus calculadoras, en `routeRules` de `nuxt.config.ts`; no salen del catálogo.
3. **Textos:** los de `i18n/locales/` (título, descripción, "¿Qué tasa usar?") están escritos para Venezuela. Con un segundo país hay que sacarlos del catálogo.
4. **Entrada del sitio:** `/` redirige a `/ve` y el logo de `AppHeader.vue` también. Decidir qué muestran cuando haya más de un país.
5. **Verificar:** `pnpm typecheck && pnpm test && pnpm build`, y abrir la página nueva con `pnpm dev`.
