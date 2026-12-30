Español | [English](./README.md)

# exchange-rates-web

Portal web de [exchange-rates-api](https://github.com/fenix-core/exchange-rates-api): tasas del día por país (Venezuela primero: BCV, Binance P2P, dólar promedio), la brecha entre el oficial y el paralelo, y una calculadora de monedas mixtas (`100$ + 1000Bs` → `101 $ = 101.000,00 Bs`). Se monetiza con AdSense y se protege con un captcha.

Hecho con Nuxt 4 (SSR + hidratación SPA) y Nuxt UI. Decisión: [`.ai/decisions/0001-nuxt-ssr.md`](.ai/decisions/0001-nuxt-ssr.md).

## Preparación

```bash
nvm use                               # Node 26.15.1 (.nvmrc)
git config core.hooksPath .githooks   # bloquea los pushes directos a main
pnpm install
cp .env.example .env                  # todo es opcional en desarrollo local
pnpm dev                              # http://localhost:3000
```

O `./start.sh`: versión correcta de Node (nvm), dependencias y `pnpm dev` en un solo paso.

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo con HMR |
| `pnpm test` | Tests unitarios (calculadora, vigencia de tasas, conversión, cachés) |
| `pnpm typecheck` | `vue-tsc` sobre app + servidor |
| `pnpm build` | Build de producción → `.output/` |
| `docker build -t exchange-rates-web .` | Imagen de ejecución (`node .output/server/index.mjs`, puerto 3000) |

## Estructura

```
app/
  pages/[country]/index.vue   panel de tasas (SSR, swr 120s)
  pages/[country]/diferencias.vue  dos tasas frente a frente, y todas contra una
  pages/[country]/calculadora.vue  calculadora de monedas mixtas, igual a la de la app móvil
  pages/privacidad.vue        política de privacidad (la exige AdSense)
  components/                 RateCard, RateList, OtherRates, GapCard, ComparisonCard, CalculatorPanel, AppHeader, AppBottomBar, AdSlot, CaptchaGate
  composables/useCountryRates todos los proveedores de un país vía el BFF
  composables/useRateBoard    tasas vigentes y próximas, con refresco periódico
  utils/validity.ts           qué tasa está vigente (pura, con tests)
  utils/calculator.ts         parser/evaluador de expresiones (Decimal, sin floats)
  utils/comparison.ts         diferencia entre dos tasas (pura, con tests)
  utils/share-text.ts         texto para compartir, con tasas y fechas (pura, con tests)
  utils/rate-search.ts        buscador (pura, con tests)
  utils/number-format.ts      1.234,56 o 1,234.56 en la calculadora (pura, con tests)
  utils/calculator-reading.ts ayuda debajo de la expresión (pura, con tests)
  utils/sections.ts           secciones del menú
  utils/localize-catalog.ts   textos del catálogo en el idioma de la página (pura, con tests)
  utils/expression-input.ts   teclado de la calculadora (pura, con tests)
i18n/locales/{es,en}.json     textos de UI; español en `/ve`, inglés en `/en/ve`
server/
  api/rates/[country]/[provider].get.ts   proxy BFF, solo pares del catálogo, caché de 60s
  api/captcha/{status,verify}             cookie de sesión humana
  routes/{ads.txt,robots.txt,sitemap.xml} generados desde la configuración de ejecución
  routes/version{,.json}                  release desde el que se construyó la imagen en uso
shared/utils/catalog.ts       países, proveedores y alias de monedas
```

## Imagen Docker

Publicar un **Release** de GitHub corre la CI y luego sube la imagen al registry configurado, con el mismo contrato que el resto del ecosistema (`exchange-rates-api`, `optibienestar-360-*`): un registry definido por variables del repo:

| Nombre | Tipo | Default | Uso |
|---|---|---|---|
| `DOCKER_HUB_REGISTRY` | variable | `docker.io` | Endpoint de login (p. ej. `ghcr.io` para el registry de GitHub) |
| `DOCKER_HUB_REPOSITORY` | variable | `<DOCKER_HUB_USERNAME>/exchange-rates-web` | Nombre de la imagen; incluir el host si el registry no es Docker Hub (`ghcr.io/fenix-core/exchange-rates-web`) |
| `DOCKER_HUB_USERNAME` | variable | — | Usuario del registry |
| `DOCKER_HUB_TOKEN` | secret | — | Token de acceso al registry |

Los tags siguen el esquema de la API: siempre `<tag del release>-alpine` (p. ej. `0.0.001-alpine`), más `alpine` y `latest` en los releases que no son prerelease. El workflow falla si el registry no está configurado. Los PR que tocan el `Dockerfile` o las dependencias construyen la imagen sin subirla (`docker.yaml`).

```bash
gh release create 0.0.001 --generate-notes        # dispara publish.yaml
docker run --rm -p 3000:3000 --env-file .env fenixcoreenterprises/exchange-rates-web:0.0.001-alpine
curl http://localhost:3000/version                # {"version":"0.0.001","buildDate":"…"}
```

## Anuncios y captcha

Ambos están apagados hasta configurarlos (ver `.env.example`):

- **AdSense:** definir `NUXT_PUBLIC_ADSENSE_CLIENT` y los ids de los espacios. `/ads.txt` se genera a partir del id de cliente. En desarrollo, los espacios vacíos muestran recuadros punteados.
- **Captcha:** `NUXT_PUBLIC_CAPTCHA_PROVIDER=turnstile` (recomendado, gratis) o `recaptcha` (v3). Requiere site key, secret key, `NUXT_SESSION_PASSWORD` y `NUXT_INTERNAL_TOKEN`. El visitante lo resuelve una vez cada 6 h (casi siempre invisible); el SSR se autentica con el token interno.

El navegador nunca llama a la API directamente (todo pasa por el BFF), así que `ALLOWED_ORIGINS` de la API no necesita el origen del portal.

## Licencia

BUSL-1.1 — ver [`LICENSE`](LICENSE). Nunca agregar código GPL/AGPL.
