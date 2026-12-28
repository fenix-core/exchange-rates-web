# Spec 04 — Historial y Consultar fecha (W2)

Pantallas y reglas: [spec 07 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md). `/history` responde en producción desde el 2026-12-28.

| Entrega | Contenido | Estado |
|---|---|---|
| **W2.1** | BFF de historial y [Consultar fecha](#consultar-fecha-w21) | Hecho |
| **W2.2** | [Historial](#página-historial-w22): gráfica, resumen y agrupación | Pendiente. Las lecturas de USDT y Promedio empiezan el 2026-12-28: con pocos días, la gráfica solo sirve para el BCV |

## BFF

`GET /api/history/{country}/{provider}/{currency}?from&to`

- Mismo captcha y mismo catálogo que las tasas. La moneda también debe estar en el catálogo.
- `from` y `to` son días de Caracas (`YYYY-MM-DD`). Se rechaza con 400 un rango de **más de 3 meses**, uno invertido, uno que termine después de hoy o una fecha inválida. El límite es la **amplitud**, no la antigüedad: vale cualquier período pasado. Protege al servidor (decisión de Edwin, 2026-12-27).
- Tres meses son de calendario: `to` no pasa del mismo día tres meses después de `from`, o del último día de ese mes si no existe (30/11 → 28/02).
- **Los días son de vigencia, no de publicación.** La API filtra por publicación: la tasa del 28/12 se publicó el 24/12 y pedir solo el 28 no la encuentra. El BFF lee los meses del rango y el anterior, y los ordena por el día en que rigen.
- Respuesta: `items`, una por día, y `previous`, la última que empezó antes del rango. Hace falta aunque el primer día tenga tasa: hasta las 08:00 rige la anterior.
- Se pide a la API con `granularity=daily`: para USDT y Promedio, la última lectura del día. La agrupación por semana o mes (W2.2) se calcula a partir de esos días.
- El peso colombiano se calcula en la página con dos lecturas, Dólar BCV y TRM. Por eso el proveedor `trm` acepta `usd` y no `cop`.
- **Caché:** por mes de publicación, no por rango: los rangos que se solapan la comparten y pedir muchos distintos no llega a la API. 5 minutos para el mes en curso; 24 horas para los terminados. Hasta 500 meses en memoria.

## Consultar fecha (W2.1)

`/ve/consultar-fecha`, como la pantalla del [spec 07 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md). En la web, además:

- Se consultan las ocho tasas del catálogo, una a la vez.
- **Dirección:** `?moneda=eur&fecha=…`, `?fechas=a,b` o `?desde=…&hasta=…`, y `monto`. Los nombres son los mismos en inglés, para que el cambio de idioma conserve la consulta. Lo que no tenga sentido se ignora. La página no se guarda en caché.
- **El día en que cambia la tasa**, antes de las 08:00, "Hoy" muestra dos: la que rige y la Próxima.
- Sin tasa propia ese día: "Rige la del…" para el BCV y "Sin lectura ese día: última del…" para USDT y Promedio.
- En el calendario van en gris los días sin tasa propia; se pueden elegir. La próxima, en naranja y subrayada.
- "Próxima tasa" solo aparece si empieza otro día.

## Página Historial (W2.2)

- **Rango:** accesos directos hasta 3 meses, o fechas "Desde" y "Hasta" libres. Al elegir una, la otra se limita a 3 meses y la página lo dice.
- **Se aparta de la app:** su límite gratuito son los últimos 90 días ([spec 07](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md)). Hay que revisarlo antes de F5: la web ya dará gratis los períodos antiguos.
- La gráfica se dibuja en el navegador, con el espacio reservado. El servidor entrega la tabla y el resumen: son el contenido accesible y el que lee el buscador.
- Rango, agrupación y monedas van en la URL (`?rango=30d&monedas=usd,eur`), para poder enlazar una consulta. El canonical es la página sin parámetros.
- **Librería de gráficas:** sin decidir. Condiciones: licencia permisiva, carga diferida solo en esta página y menos de 60 KB comprimidos. Se elige en el PR de W2; si ninguna cumple, SVG propio como en el mockup.
- El Promedio histórico se comprueba en la API antes de ofrecerlo.

## Criterios de aceptación

- [ ] Los del spec 07 de la app, salvo los del teléfono.
- [x] Del 01/10 al 01/01 responde 200; del 01/10 al 02/01, 400, aunque se llame al BFF directamente.
- [x] Un rango de 3 meses de hace dos años se acepta; sin datos, muestra el mensaje de rango vacío.
- [x] Dos URL equivalentes comparten caché; una moneda fuera del catálogo responde 404.
- [ ] Sin JavaScript se ven el resumen y la tabla. Hecho en Consultar fecha.
