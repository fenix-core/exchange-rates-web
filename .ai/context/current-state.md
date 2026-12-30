# Estado actual

Última actualización: **2026-12-29** (accesos de Fechas e Historial, posterior al release `0.0.009`). El despliegue se sigue en el [hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/context/current-state.md).

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Redirige a `/ve` mientras haya un solo país |
| `/ve` | Vigente y próxima, conversión, tarjetas de Dólar BCV, Euro BCV, USDT y Promedio, buscador, mayor valor, cálculo del promedio, otras divisas colapsadas (yuan, rublo, lira turca y peso colombiano), brecha cambiaria |
| `/ve/diferencias` | Cada tasa contra una base elegida: frase, monto, porcentaje y las dos cuentas para una cantidad |
| `/ve/calculadora` | Calculadora mixta (`100$ + 3000Bs`), igual a la de la app: teclado propio, total en la moneda elegida, copiar, recientes, opciones y formato de los números. Desde 768 px, con la lista de tasas al lado |
| `/ve/historial` | Gráfica, resumen y tabla de hasta cuatro tasas, por día, semana o mes, en un período de hasta tres meses |
| `/ve/consultar-fecha` | La tasa que regía un día, hasta diez o un rango de hasta tres meses, con monto opcional; para un día, también la lista de todas, copiar y compartir |
| `/privacidad` | Política de privacidad |
| `/en/ve`, `/en/ve/differences`, `/en/ve/calculator`, `/en/ve/history`, `/en/ve/rates-by-date`, `/en/privacy` | Las mismas páginas en inglés ([idiomas](../specs/02-portal.md#idiomas-w15)) |
| `/sitemap.xml`, `/robots.txt`, `/ads.txt` | Generadas desde la configuración |
| `/version`, `/version.json` | Release y fecha de la imagen en ejecución, sin caché. Fuera de la imagen responde `0.0.1-dev` |

## Límite de los datos de hoy

La API `0.0.026` está desplegada con PostgreSQL desde el 2026-12-28, con el histórico del BCV desde el 2026-10-02, la TRM desde el 2026-12-12 y USDT y Promedio desde el 2026-12-28. La tasa vigente y la variación salen de lo guardado: con una base de datos vacía, Dólar BCV, Euro BCV y Promedio salen "No disponible" en Vigente hasta que entre en vigor la primera tasa leída.

## Datos dentro del HTML

`payloadExtraction: false` en `nuxt.config.ts`: con `swr`, Nuxt guardaba el HTML y sus datos en dos cachés, y podían ser de momentos distintos. No volver a activarlo.

## Funciona solo con configuración

- **Captcha** (Turnstile o reCAPTCHA v3): apagado si falta alguna de sus variables.
- **AdSense:** por ahora sin anuncios; sin IDs no se muestra ninguno; en desarrollo aparece un marcador.

Variables en [`.env.example`](../../.env.example).

## Pruebas

`pnpm test` cubre la calculadora y su teclado, el formato y la lectura de los números, el buscador, la vigencia, el peso colombiano, la conversión, el texto para compartir, la tasa de cada fecha, los puntos y la escala de la gráfica, los textos en los dos idiomas y las caches. No hay pruebas de componentes ni de punta a punta.

## No existe todavía

Tasa personalizada (Mi tasa), compartir como imagen, snippet del widget, analítica y banner de cookies. Las entregas y su orden están en el [spec 02](../specs/02-portal.md).

## Pendientes con responsable

| Pendiente | Responsable | Antes de |
|---|---|---|
| Aprobar los specs 02 a 04 y el ADR 0002 | Edwin | W1.2 |
| Leer en Gaceta Oficial la reforma del COT de 2026 ([spec 02](../specs/02-portal.md#mayor-valor)) | Edwin | Publicar `/ve/acerca-de-las-tasas` |
| Solicitar AdSense con el sitio publicado | Edwin | Mostrar anuncios |
