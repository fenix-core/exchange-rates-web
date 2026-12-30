English | [Español](./README.es.md)

# exchange-rates-web

Web frontend for [exchange-rates-api](https://github.com/fenix-core/exchange-rates-api): today's rates per country (Venezuela first: BCV, Binance P2P, dollar average), the official/parallel gap, and a mixed-currency calculator (`100$ + 1000Bs` → `101 $ = 101.000,00 Bs`). Monetized with AdSense and protected by a captcha gate.

Built with Nuxt 4 (SSR + SPA hydration) and Nuxt UI. Decision record: [`.ai/decisions/0001-nuxt-ssr.md`](.ai/decisions/0001-nuxt-ssr.md).

## Setup

```bash
nvm use                               # Node 26.15.1 (.nvmrc)
git config core.hooksPath .githooks   # blocks direct pushes to main
pnpm install
cp .env.example .env                  # everything optional for local dev
pnpm dev                              # http://localhost:3000
```

Or `./start.sh`: right Node version (nvm), dependencies and `pnpm dev` in one step.

| Command | What |
|---|---|
| `pnpm dev` | Dev server with HMR |
| `pnpm test` | Unit tests (calculator, rate validity, conversion, caches) |
| `pnpm typecheck` | `vue-tsc` over app + server |
| `pnpm build` | Production build → `.output/` |
| `docker build -t exchange-rates-web .` | Runtime image (`node .output/server/index.mjs`, port 3000) |

## Layout

```
app/
  pages/[country]/index.vue   rates dashboard (SSR, swr 120s)
  pages/[country]/diferencias.vue  two rates face to face, and all against one
  pages/[country]/calculadora.vue  mixed-currency calculator, same as the mobile app
  pages/privacidad.vue        privacy policy (required by AdSense)
  components/                 RateCard, RateList, OtherRates, GapCard, ComparisonCard, CalculatorPanel, AppHeader, AppBottomBar, AdSlot, CaptchaGate
  composables/useCountryRates all providers of a country via the BFF
  composables/useRateBoard    current and next rates, periodic refresh
  utils/validity.ts           which rate is in force (pure, with tests)
  utils/calculator.ts         expression parser/evaluator (Decimal, no floats)
  utils/comparison.ts         difference between two rates (pure, with tests)
  utils/share-text.ts         text to share, with rates and dates (pure, with tests)
  utils/rate-search.ts        search box (pure, with tests)
  utils/number-format.ts      1.234,56 or 1,234.56 in the calculator (pure, with tests)
  utils/calculator-reading.ts hint under the expression (pure, with tests)
  utils/sections.ts           sections of the menu
  utils/localize-catalog.ts   catalog texts in the language of the page (pure, with tests)
  utils/expression-input.ts   calculator keypad (pure, with tests)
i18n/locales/{es,en}.json     UI texts; Spanish at `/ve`, English at `/en/ve`
server/
  api/rates/[country]/[provider].get.ts   BFF proxy, catalogued pairs only, cached 60s
  api/captcha/{status,verify}             human-session cookie
  routes/{ads.txt,robots.txt,sitemap.xml} generated from runtime config
  routes/version{,.json}                  release the running image was built from
shared/utils/catalog.ts       countries, providers and currency aliases
```

## Docker image

Publishing a GitHub **Release** runs CI and then pushes the image to the configured container registry — same contract as the rest of the ecosystem (`exchange-rates-api`, `optibienestar-360-*`), one registry set by repo variables:

| Name | Kind | Default | Purpose |
|---|---|---|---|
| `DOCKER_HUB_REGISTRY` | variable | `docker.io` | Login endpoint (e.g. `ghcr.io` for GitHub's registry) |
| `DOCKER_HUB_REPOSITORY` | variable | `<DOCKER_HUB_USERNAME>/exchange-rates-web` | Image name; include the host for registries other than Docker Hub (`ghcr.io/fenix-core/exchange-rates-web`) |
| `DOCKER_HUB_USERNAME` | variable | — | Registry user |
| `DOCKER_HUB_TOKEN` | secret | — | Registry access token |

Tags follow the API scheme: `<release tag>-alpine` (e.g. `0.0.001-alpine`) always, plus `alpine` and `latest` for non-prerelease releases. The workflow fails if the registry is not configured. PRs touching the `Dockerfile` or dependencies build the image without pushing (`docker.yaml`).

```bash
gh release create 0.0.001 --generate-notes        # triggers publish.yaml
docker run --rm -p 3000:3000 --env-file .env fenixcoreenterprises/exchange-rates-web:0.0.001-alpine
curl http://localhost:3000/version                # {"version":"0.0.001","buildDate":"…"}
```

## Ads and captcha

Both are off until configured (see `.env.example`):

- **AdSense:** set `NUXT_PUBLIC_ADSENSE_CLIENT` and the slot ids. `/ads.txt` is generated from the client id. In dev, empty slots show dashed placeholders.
- **Captcha:** `NUXT_PUBLIC_CAPTCHA_PROVIDER=turnstile` (recommended, free) or `recaptcha` (v3). Requires site key, secret key, `NUXT_SESSION_PASSWORD` and `NUXT_INTERNAL_TOKEN`. Visitors solve it once per 6 h (mostly invisible); SSR authenticates with the internal token.

The browser never calls the API directly (everything goes through the BFF), so the API's `ALLOWED_ORIGINS` does not need the web origin.

## License

BUSL-1.1 — see [`LICENSE`](LICENSE). Never add GPL/AGPL code.
