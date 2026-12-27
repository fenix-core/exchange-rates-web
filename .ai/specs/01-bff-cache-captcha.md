# Spec 01 — BFF, caches y captcha

El navegador nunca llama a la API: pide a `/api/rates/{country}/{provider}` y el servidor Nitro consulta `/v1/{country}/{provider}`.

## BFF

- Solo acepta pares de [`shared/utils/catalog.ts`](../../shared/utils/catalog.ts); el resto responde 404. No debe convertirse en un proxy abierto.
- Si la API falla, responde 502. En la página, un proveedor caído queda en `null` y los demás se muestran igual.
- Los montos llegan como string y se operan con `Decimal`, nunca `number`.

## Caches

| Capa | Duración | Dónde |
|---|---|---|
| Datos por proveedor | 60 s, `swr` | `server/utils/upstream.ts` |
| Página `/ve` | 120 s, `swr` | `routeRules` en `nuxt.config.ts` |
| Navegador | Ninguna: siempre revalida | `server/plugins/page-cache.ts` |
| Refresco con la pestaña visible | 300 s, configurable | `app/pages/[country]/index.vue` |

El plugin `page-cache` quita las cabeceras condicionales de la petición y fija `max-age=0, s-maxage=…`. Sin él, el navegador reutiliza su copia y el visitante ve tasas viejas.

## Captcha

Evita que el BFF sea un espejo gratuito de la API y que tráfico de bots ponga en riesgo la cuenta de AdSense.

1. Se activa solo si están definidos proveedor, clave pública, clave secreta, `NUXT_SESSION_PASSWORD` y `NUXT_INTERNAL_TOKEN`.
2. `POST /api/captcha/verify` valida el token y entrega una cookie sellada de 6 horas.
3. Sin cookie válida, `/api/rates/**` responde 403 con `captchaRequired`, y la página muestra el captcha.
4. El renderizado en servidor se identifica con el token interno, que nunca llega al navegador.
