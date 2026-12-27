# Estado actual

Última actualización: **2026-12-27** (W1.1, posterior al release `0.0.006`). El despliegue se sigue en el [hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/context/current-state.md).

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Redirige a `/ve` mientras haya un solo país |
| `/ve` | Vigente y próxima, conversión, tarjetas de Dólar BCV, Euro BCV, USDT y Promedio, mayor valor, otras divisas del BCV, brecha cambiaria y calculadora mixta (`100$ + 1000Bs`) |
| `/privacidad` | Política de privacidad, prerenderizada |
| `/sitemap.xml`, `/robots.txt`, `/ads.txt` | Generadas desde la configuración |

## Errores conocidos

| Error | Dónde | Se corrige en |
|---|---|---|
| Pulsar `€` tras `1$ + 2$` produce un error | `app/components/CalculatorPanel.vue` | W1.3 |

## Límite de los datos de hoy

La API desplegada no envía `valid_from` ni conserva la tasa anterior. Desde que el BCV publica hasta el día en que rige, Dólar BCV, Euro BCV y Promedio salen "No disponible" en Vigente, con el valor nuevo en la franja Próxima, y no hay variaciones. Se resuelve desplegando la API nueva con PostgreSQL, sin cambios en la web.

## Funciona solo con configuración

- **Captcha** (Turnstile o reCAPTCHA v3): apagado si falta alguna de sus variables.
- **AdSense:** por ahora sin anuncios; sin IDs no se muestra ninguno; en desarrollo aparece un marcador.

Variables en [`.env.example`](../../.env.example).

## Pruebas

`pnpm test` cubre la calculadora, la vigencia, la conversión y las caches. No hay pruebas de componentes ni de punta a punta.

## No existe todavía

Menú, página de diferencias, compartir, tasa personalizada, gráfico histórico, consulta por fecha, snippet del widget, analítica y banner de cookies. Las entregas y su orden están en el [spec 02](../specs/02-portal.md).

## Pendientes con responsable

| Pendiente | Responsable | Antes de |
|---|---|---|
| Aprobar los specs 02 a 04 y el ADR 0002 | Edwin | W1.2 |
| Desplegar la API con PostgreSQL y la web, y elegir el subdominio | Edwin | Publicar W1.1 y empezar W2 |
| Leer en Gaceta Oficial la reforma del COT de 2026 ([spec 02](../specs/02-portal.md#mayor-valor)) | Edwin | Publicar `/ve/acerca-de-las-tasas` |
| Solicitar AdSense con el sitio publicado | Edwin | Mostrar anuncios |
