# exchange-rates-web

Portal público en Nuxt 4 (SSR + SPA) de tasas de cambio de Venezuela: Fase 2 del ecosistema y **primera versión del producto**; la app móvil traslada después lo validado aquí. El plan, los checklists y los ADR comunes viven en el hub [`exchange-rates-stack`](https://github.com/fenix-core/exchange-rates-stack/tree/main/.ai) (localmente `../exchange-rates-stack/.ai/`); lo propio de este repo, en [`.ai/`](.ai/README.md).

## Reglas duras

- Las comunes del ecosistema (ADR 0009/0011/0012 del hub): código e identificadores en **inglés**, docs en `.ai/` en **español**, README en ambos (`README.md` y `README.es.md`: todo cambio va en los dos), textos de UI en español e inglés ([idiomas](.ai/specs/02-portal.md#idiomas-w15)).
- **Nunca commits directos a `main`**: rama tipada (`feature/`, `fix/`, `chore/`…) + PR. Activar el hook: `git config core.hooksPath .githooks`. Sin `Co-Authored-By`.
- **Montos:** siempre `Decimal` (`app/utils/decimal.ts`), nunca `number`/`parseFloat`.
- **Vigencia:** una tasa con fecha futura nunca se rotula como vigente ([spec 02](.ai/specs/02-portal.md)).
- **Anuncios:** ninguno encima de las tasas, en la calculadora ni en la consulta por fecha.
- El navegador **no** llama a la API: todo pasa por el BFF (`server/api/rates/**`), que solo acepta pares de `shared/utils/catalog.ts`.
- **Alcance:** construir solo la entrega en curso del [spec 02](.ai/specs/02-portal.md).
- Ads y captcha se activan solo por `.env`; el sitio debe funcionar sin ellos.
- Licencia BUSL-1.1: **nunca** incorporar dependencias GPL/AGPL.

## Qué leer según la tarea

| Tarea | Leer / usar |
|---|---|
| Qué existe hoy | [`.ai/context/current-state.md`](.ai/context/current-state.md) |
| ¿Ya está decidido? | [ADR de este repo](.ai/decisions/) y [ADR comunes](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/decisions/README.md) |
| Qué construir ahora, páginas, tasas, diferencias | [Spec 02](.ai/specs/02-portal.md) |
| Calculadora | [Spec 03](.ai/specs/03-calculator.md) y el [06 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/06-calculator.md) |
| Historial y consulta por fecha | [Spec 04](.ai/specs/04-history.md) y el [07 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md) |
| Fórmulas y cifras de prueba | [Spec 01 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/01-domain-rules.md) |
| Aspecto de una pantalla | [Mockup](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/design/mockup.html), en `../exchange-rates-app/.ai/design/` |
| BFF, caches o captcha | [Spec 01](.ai/specs/01-bff-cache-captcha.md) |
| Agregar un país o proveedor | [Playbook `add-country`](.ai/playbooks/add-country.md) |
| Contrato de la API | [Spec REST](https://github.com/fenix-core/exchange-rates-api/blob/main/.ai/specs/04-rest-api.md) y, si hay duda, el código de `../exchange-rates-api` |
| Avance de las tareas | [Fase 2 en el hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/checklists/fase-2-web-frontend-ads.md) |
| Texto de un PR | [ADR 0018 del hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/decisions/0018-single-pr-proposal.md) |

Si un spec y el código no coinciden, avisar antes de cambiar cualquiera de los dos. Lo pendiente está en [`current-state.md`](.ai/context/current-state.md).

Reglas por carpeta, que Claude Code carga solo: [tasas, dinero y servidor](.claude/rules/domain.md) e [interfaz](.claude/rules/ui.md). Otras herramientas deben leerlas antes de tocar esas carpetas.

## Verificación

```bash
pnpm typecheck && pnpm test && pnpm build
```
