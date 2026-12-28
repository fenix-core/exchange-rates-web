# Estado actual

Última actualización: **2026-12-27** (W1.1, W1.3 y el menú de W1.2, posteriores al release `0.0.006`). El despliegue se sigue en el [hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/context/current-state.md).

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Redirige a `/ve` mientras haya un solo país |
| `/ve` | Vigente y próxima, conversión, tarjetas de Dólar BCV, Euro BCV, USDT y Promedio, buscador, mayor valor, cálculo del promedio, otras divisas del BCV colapsadas, brecha cambiaria |
| `/ve/diferencias` | Cada tasa contra una base elegida: frase, monto, porcentaje y las dos cuentas para una cantidad |
| `/ve/calculadora` | Calculadora mixta (`100$ + 3000Bs`), igual a la de la app: teclado propio, total en la moneda elegida, copiar, recientes, opciones y formato de los números. Desde 768 px, con la lista de tasas al lado |
| `/privacidad` | Política de privacidad |
| `/en/ve`, `/en/ve/differences`, `/en/ve/calculator`, `/en/privacy` | Las mismas páginas en inglés ([idiomas](../specs/02-portal.md#idiomas-w15)) |
| `/sitemap.xml`, `/robots.txt`, `/ads.txt` | Generadas desde la configuración |

## Límite de los datos de hoy

La API desplegada no envía `valid_from` ni conserva la tasa anterior. Desde que el BCV publica hasta el día en que rige, Dólar BCV, Euro BCV y Promedio salen "No disponible" en Vigente, con el valor nuevo en la franja Próxima, y no hay variaciones. Se resuelve desplegando la API nueva con PostgreSQL, sin cambios en la web.

## Datos dentro del HTML

`payloadExtraction: false` en `nuxt.config.ts`: con `swr`, Nuxt guardaba el HTML y sus datos en dos cachés, y podían ser de momentos distintos. No volver a activarlo.

## Funciona solo con configuración

- **Captcha** (Turnstile o reCAPTCHA v3): apagado si falta alguna de sus variables.
- **AdSense:** por ahora sin anuncios; sin IDs no se muestra ninguno; en desarrollo aparece un marcador.

Variables en [`.env.example`](../../.env.example).

## Pruebas

`pnpm test` cubre la calculadora y su teclado, el formato y la lectura de los números, el buscador, la vigencia, la conversión, el texto para compartir, los textos en los dos idiomas y las caches. No hay pruebas de componentes ni de punta a punta.

## No existe todavía

Tasa personalizada, compartir como imagen, gráfico histórico, consulta por fecha, snippet del widget, analítica y banner de cookies. Las entregas y su orden están en el [spec 02](../specs/02-portal.md).

## Pendientes con responsable

| Pendiente | Responsable | Antes de |
|---|---|---|
| Aprobar los specs 02 a 04 y el ADR 0002 | Edwin | W1.2 |
| Desplegar la API con PostgreSQL y la web, y elegir el subdominio | Edwin | Publicar W1.1 y empezar W2 |
| Leer en Gaceta Oficial la reforma del COT de 2026 ([spec 02](../specs/02-portal.md#mayor-valor)) | Edwin | Publicar `/ve/acerca-de-las-tasas` |
| Solicitar AdSense con el sitio publicado | Edwin | Mostrar anuncios |
