# exchange-rates-web

Frontend Nuxt 4 (SSR + SPA) de la Fase 2 del ecosistema `exchange-rates-api`. El plan, los checklists y los ADR comunes viven en el hub [`exchange-rates-stack`](https://github.com/fenix-core/exchange-rates-stack/tree/main/.ai) (localmente `../exchange-rates-stack/.ai/`); lo propio de este repo, en [`.ai/`](.ai/README.md).

## Reglas duras

- Las comunes del ecosistema (ADR 0009/0011/0012 del hub): código e identificadores en **inglés**, docs en `.ai/` en **español**, textos de UI en español.
- **Nunca commits directos a `main`**: rama tipada (`feature/`, `fix/`, `chore/`…) + PR. Activar el hook: `git config core.hooksPath .githooks`. Sin `Co-Authored-By`.
- **Montos:** siempre `Decimal` (`app/utils/decimal.ts`), nunca `number`/`parseFloat`.
- El navegador **no** llama a la API: todo pasa por el BFF (`server/api/rates/**`), que solo acepta pares de `shared/utils/catalog.ts`.
- Ads y captcha se activan solo por `.env`; el sitio debe funcionar sin ellos.
- Licencia BUSL-1.1: **nunca** incorporar dependencias GPL/AGPL.

## Qué leer según la tarea

| Tarea | Leer / usar |
|---|---|
| Qué existe hoy | [`.ai/context/current-state.md`](.ai/context/current-state.md) |
| ¿Ya está decidido? | [ADR de este repo](.ai/decisions/) y [ADR comunes](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/decisions/README.md) |
| BFF, caches o captcha | [Spec 01](.ai/specs/01-bff-cache-captcha.md) |
| Agregar un país o proveedor | [Playbook `add-country`](.ai/playbooks/add-country.md) |
| Contrato de la API | [Spec REST](https://github.com/fenix-core/exchange-rates-api/blob/main/.ai/specs/04-rest-api.md) y, si hay duda, el código de `../exchange-rates-api` |
| Qué falta por hacer | [Fase 2 en el hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/checklists/fase-2-web-frontend-ads.md) |
| Texto de un PR | [ADR 0018 del hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/decisions/0018-single-pr-proposal.md) |

## Verificación

```bash
pnpm typecheck && pnpm test && pnpm build
```
