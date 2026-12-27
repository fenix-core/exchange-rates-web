# Estado actual

Última actualización: **2026-12-27** (release `0.0.006`). El despliegue se sigue en el [hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/context/current-state.md).

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Redirige a `/ve` mientras haya un solo país |
| `/ve` | Tarjetas de BCV, Binance P2P y Dólar Promedio, otras divisas del BCV, brecha cambiaria y calculadora mixta (`100$ + 1000Bs`) |
| `/privacidad` | Política de privacidad, prerenderizada |
| `/sitemap.xml`, `/robots.txt`, `/ads.txt` | Generadas desde la configuración |

## Funciona solo con configuración

- **Captcha** (Turnstile o reCAPTCHA v3): apagado si falta alguna de sus variables.
- **AdSense:** sin IDs no se muestran anuncios; en desarrollo aparece un marcador.

Variables en [`.env.example`](../../.env.example).

## Pruebas

`pnpm test` cubre la calculadora y las cabeceras de cache. No hay pruebas de componentes ni de punta a punta.

## No existe todavía

Gráfico histórico, snippet del widget, analítica y banner de cookies.
