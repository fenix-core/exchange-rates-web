# Estado actual

Última actualización: **2026-12-27** (release `0.0.006`). El despliegue se sigue en el [hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/context/current-state.md).

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Redirige a `/ve` mientras haya un solo país |
| `/ve` | Tarjetas de BCV, Binance P2P y Dólar Promedio, otras divisas del BCV, brecha cambiaria y calculadora mixta (`100$ + 1000Bs`) |
| `/privacidad` | Política de privacidad, prerenderizada |
| `/sitemap.xml`, `/robots.txt`, `/ads.txt` | Generadas desde la configuración |

## Errores conocidos

| Error | Dónde | Se corrige en |
|---|---|---|
| Rotula "Vigente" una tasa con fecha futura. Pasa hoy con lo que responde producción | `app/components/RateCard.vue` | W1.1 |
| Tras un rato sin visitas, la primera muestra datos viejos | Caché `swr` ([spec 01](../specs/01-bff-cache-captcha.md)) | W1.1 |
| Sube en rojo y baja en verde, al revés de lo definido, y sin el monto de la variación | `app/components/RateCard.vue` | W1.1 |
| Pulsar `€` tras `1$ + 2$` produce un error | `app/components/CalculatorPanel.vue` | W1.3 |

## Funciona solo con configuración

- **Captcha** (Turnstile o reCAPTCHA v3): apagado si falta alguna de sus variables.
- **AdSense:** sin IDs no se muestran anuncios; en desarrollo aparece un marcador.

Variables en [`.env.example`](../../.env.example).

## Pruebas

`pnpm test` cubre la calculadora y las cabeceras de cache. No hay pruebas de componentes ni de punta a punta.

## No existe todavía

Próxima tasa, mayor valor, menú, página de diferencias, compartir, tasa personalizada, gráfico histórico, consulta por fecha, snippet del widget, analítica y banner de cookies. Las entregas y su orden están en el [spec 02](../specs/02-portal.md).

## Pendientes con responsable

| Pendiente | Responsable | Antes de |
|---|---|---|
| Aprobar los specs 02 a 04 y el ADR 0002 | Edwin | W1.1 |
| Desplegar la API con PostgreSQL y la web, y elegir el subdominio | Edwin | W2; W0 cuanto antes |
| Leer en Gaceta Oficial la reforma del COT de 2026 ([spec 02](../specs/02-portal.md#mayor-valor)) | Edwin | Publicar `/ve/acerca-de-las-tasas` |
| Solicitar AdSense con el sitio publicado | Edwin | Mostrar anuncios |
