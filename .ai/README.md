# `.ai/` — Portal público

Documentación propia de este repo. El plan y las reglas comunes viven en el [hub](https://github.com/fenix-core/exchange-rates-stack/tree/main/.ai) (localmente `../exchange-rates-stack/.ai/`); el contrato de la API, en [su spec REST](https://github.com/fenix-core/exchange-rates-api/blob/main/.ai/specs/04-rest-api.md).

| Necesito | Archivo |
|---|---|
| Qué existe hoy | [`context/current-state.md`](context/current-state.md) |
| Cómo funcionan el BFF, las caches y el captcha | [`specs/01-bff-cache-captcha.md`](specs/01-bff-cache-captcha.md) |
| Páginas, entregas, tasas y diferencias | [`specs/02-portal.md`](specs/02-portal.md) |
| Calculadora | [`specs/03-calculator.md`](specs/03-calculator.md) |
| Historial y consulta por fecha | [`specs/04-history.md`](specs/04-history.md) |
| Agregar un país o un proveedor | [`playbooks/add-country.md`](playbooks/add-country.md) |
| Por qué se eligió este stack | [`decisions/0001-nuxt-ssr.md`](decisions/0001-nuxt-ssr.md) |
| Por qué el portal va antes que la app | [`decisions/0002-portal-first-product.md`](decisions/0002-portal-first-product.md) |
| Qué falta | [Checklist de la Fase 2](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/checklists/fase-2-web-frontend-ads.md) |

Las reglas de cálculo, el comportamiento de cada pantalla y el mockup son comunes con la app y viven en [su repo](https://github.com/fenix-core/exchange-rates-app/tree/main/.ai) (localmente `../exchange-rates-app/.ai/`).

Los ADR de este repo tienen su propia secuencia; los comunes (0007 a 0012, 0014, 0016) están en el hub.
