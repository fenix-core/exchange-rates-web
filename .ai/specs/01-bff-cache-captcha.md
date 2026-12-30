# Spec 01 — BFF, caches y captcha

El navegador nunca llama a la API: pide a `/api/rates/{country}/{provider}` y el servidor Nitro consulta `/v1/{country}/{provider}`.

## BFF

- Solo acepta pares de [`shared/utils/catalog.ts`](../../shared/utils/catalog.ts); el resto responde 404. No debe convertirse en un proxy abierto.
- Si la API falla, responde 502. En la página, un proveedor caído queda en `null` y los demás se muestran igual.
- Los montos llegan como string y se operan con `Decimal`, nunca `number`.

## Caches

| Capa | Duración | Dónde |
|---|---|---|
| Datos por proveedor | 60 s; hasta 5 min se entrega lo guardado y se renueva por detrás | `server/utils/fresh-cache.ts` |
| Tasas y calculadora, en los dos idiomas | 120 s, `swr` | `routeRules` en `nuxt.config.ts` |
| Historial, por mes de publicación | 5 min el mes en curso, 24 h los terminados | `server/utils/history.ts` ([spec 04](04-history.md#bff)) |
| Historial y Consultar fecha, las páginas | Ninguna: su dirección lleva la consulta | `routeRules` |
| Navegador | Ninguna: siempre revalida | `server/plugins/page-cache.ts` |
| Refresco con la pestaña visible | 300 s, configurable | `app/composables/useRateBoard.ts` |

El plugin `page-cache` quita las cabeceras condicionales de la petición y fija `max-age=0, s-maxage=…`. Sin él, el navegador reutiliza su copia y el visitante ve tasas viejas.

### Datos viejos

`swr` de Nitro entrega lo guardado **sin importar su antigüedad**. Por eso los datos no lo usan, y la página, que sí lo usa, se corrige al abrirse:

- La respuesta del BFF incluye `fetched_at`, la hora de lectura. Si el dato tiene más de 5 minutos, el BFF espera a la API; si la API falla, lo entrega con su hora y no insiste durante 15 s.
- Al abrir la página o volver a ella, el navegador pide de nuevo si la lectura tiene más de 2 minutos.
- La vigencia se clasifica otra vez cada 10 s: la próxima pasa a vigente sin recargar ni esperar a la API.
- Una actualización fallida conserva la lectura anterior. La página muestra siempre la hora de la más antigua.

## Próxima tasa

`/api/rates/{country}/{provider}?next=true` consulta `?next=true` en la API, con su propia clave de caché. Solo se acepta ese valor; otro se ignora. El `404` de la API se guarda 60 s como "sin próxima" y sale como `204`; la página lo recibe como `null`. La página solo la pide a la fuente oficial.

## Tasa del día anterior

Para la variación de USDT y Promedio, la página pide también su historial de ayer (`/api/history/…`, [spec 04](04-history.md#bff)). Si falla, solo se pierde la variación.

## Captcha

Evita que el BFF sea un espejo gratuito de la API y que tráfico de bots ponga en riesgo la cuenta de AdSense.

1. Se activa solo si están definidos proveedor, clave pública, clave secreta, `NUXT_SESSION_PASSWORD` y `NUXT_INTERNAL_TOKEN`.
2. `POST /api/captcha/verify` valida el token y entrega una cookie sellada de 6 horas.
3. Sin cookie válida, `/api/rates/**` y `/api/history/**` responden 403 con `captchaRequired`, y la página muestra el captcha.
4. El renderizado en servidor se identifica con el token interno, que nunca llega al navegador.
