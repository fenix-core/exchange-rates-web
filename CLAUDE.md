# exchange-rates-web

Frontend Nuxt 4 (SSR + SPA) de la Fase 2 del ecosistema `exchange-rates-api`. El plan, los checklists y los ADR comunes viven en el hub [`exchange-rates-stack`](https://github.com/fenix-core/exchange-rates-stack/tree/main/.ai) (localmente `../exchange-rates-stack/.ai/`); lo propio de este repo, en [`.ai/`](.ai/README.md).

## Convenciones

- Las comunes del ecosistema (ADR 0009/0011/0012 del hub): código e identificadores en **inglés**, docs en `.ai/` en **español**, textos de UI en español.
- **Nunca commits directos a `main`**: rama tipada (`feature/`, `fix/`, `chore/`…) + PR. Activar el hook: `git config core.hooksPath .githooks`.
- **Montos:** siempre `Decimal` (`app/utils/decimal.ts`), nunca `number`/`parseFloat`.
- El navegador **no** llama a la API: todo pasa por el BFF (`server/api/rates/**`), que solo acepta pares de `shared/utils/catalog.ts`.
- Ads y captcha se activan solo por `.env`; el sitio debe funcionar sin ellos.
- Licencia BUSL-1.1: **nunca** incorporar dependencias GPL/AGPL.

## Qué leer según la tarea

- BFF, caches o captcha: [spec 01](.ai/specs/01-bff-cache-captcha.md)
- Agregar un país o proveedor: [playbook](.ai/playbooks/add-country.md)
- Qué existe hoy: [estado actual](.ai/context/current-state.md)
- Por qué este stack: [ADR 0001 — Nuxt 4 SSR + BFF](.ai/decisions/0001-nuxt-ssr.md)

## Verificación

```bash
pnpm typecheck && pnpm test && pnpm build
```
