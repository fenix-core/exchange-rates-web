# Spec 04 — Historial y Consultar fecha (W2)

**Estado:** aprobado (Edwin, 2026-12-29).

Pantallas y reglas: [spec 07 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md). `/history` responde en producción desde el 2026-12-28.

| Entrega | Contenido | Estado |
|---|---|---|
| **W2.1** | BFF de historial y [Consultar fecha](#consultar-fecha-w21) | Hecho |
| **W2.2** | [Historial](#página-historial-w22): gráfica, resumen, tabla y agrupación | Hecho |

## BFF

`GET /api/history/{country}/{provider}/{currency}?from&to`

- Mismo captcha y mismo catálogo que las tasas. La moneda también debe estar en el catálogo.
- `from` y `to` son días de Caracas (`YYYY-MM-DD`). Se rechaza con 400 un rango de **más de 3 meses**, uno invertido, uno que termine después de hoy o una fecha inválida. El límite es la **amplitud**, no la antigüedad: vale cualquier período pasado. Protege al servidor (decisión de Edwin, 2026-12-27).
- Tres meses son de calendario: `to` no pasa del mismo día tres meses después de `from`, o del último día de ese mes si no existe (30/11 → 28/02).
- **Los días son de vigencia, no de publicación.** La API filtra por publicación: la tasa del 28/12 se publicó el 24/12 y pedir solo el 28 no la encuentra. El BFF lee los meses del rango y el anterior, y los ordena por el día en que rigen.
- Respuesta: `items`, una por día, y `previous`, las dos últimas que empezaron antes del rango: la que rige el primer día (hasta las 08:00, aunque ese día tenga tasa propia) y la anterior a esa, para calcular su variación.
- Se pide a la API con `granularity=daily`: para USDT y Promedio, la última lectura del día. La agrupación por semana o mes (W2.2) se calcula a partir de esos días.
- El peso colombiano se calcula en la página con dos lecturas, Dólar BCV y TRM. Por eso el proveedor `trm` acepta `usd` y no `cop`.
- **Caché:** por mes de publicación, no por rango: los rangos que se solapan la comparten y pedir muchos distintos no llega a la API. 5 minutos para el mes en curso; 24 horas para los terminados. Hasta 500 meses en memoria.

## Consultar fecha (W2.1)

`/ve/consultar-fecha`, como la pantalla del [spec 07 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md). En la web, además:

- Se elige una de las ocho tasas del catálogo. En "Un día", debajo va la lista de todas las de esa fecha: tocar una la hace la principal. Copiar y Compartir envían entonces todas, la elegida primero.
- Cada resultado lleva su variación frente a la tasa anterior, no frente al día anterior: un domingo muestra la de la tasa que rige.
- **Dirección:** `?moneda=eur&fecha=…`, `?fechas=a,b` o `?desde=…&hasta=…`, y `monto`. Los nombres son los mismos en inglés, para que el cambio de idioma conserve la consulta. Lo que no tenga sentido se ignora. La página no se guarda en caché.
- Con un monto escrito, la tasa se ve con 4 decimales, como en Tasas.
- **El día en que cambia la tasa**, antes de las 08:00, "Hoy" muestra dos: la que rige y la Próxima.
- Sin tasa propia ese día: "Rige la del…" para el BCV y el peso colombiano, y "Sin lectura ese día: última del…" para USDT y Promedio.
- En el calendario van en gris los días sin tasa propia; se pueden elegir. La próxima, en naranja y subrayada.
- "Próxima tasa" solo aparece si empieza otro día.
- **Accesos de pago:** en "Un día" y "Varios días", 1ero, Quincena (día 15) y Último, del mes que muestra el calendario. En "Varios días" agregan o quitan ese día. Los que aún no llegan salen desactivados (Edwin, 2026-12-29).
- El aviso "Rige la del…" va junto a la fecha y con otro tono, para que la tarjeta no cambie de altura. En el teléfono, con la fecha corta.
- Una fecha que empieza una línea lleva mayúscula inicial (`Viernes 11/12/2026`, `Diciembre de 2026`); dentro de una frase, no.

## Página Historial (W2.2)

`/ve/historial`, en inglés `/en/ve/history`.

- **Rango:** accesos directos (7, 30 y 90 días, esta semana, semana anterior, este mes, mes anterior; los mismos que en el rango de Consultar fecha) o fechas libres en el calendario, hasta 3 meses.
- Las semanas van de lunes a domingo, y la actual llega hasta hoy (Edwin, 2026-12-29). En el teléfono, los accesos van en una sola fila que se desliza.
- **Series:** hasta cuatro, de cualquier divisa (Edwin, 2026-12-29). De inicio, Dólar y Euro BCV: las lecturas de USDT y Promedio empiezan el 2026-12-28. Elegir una de "Otras divisas" la suma a las demás. Como su tamaño es otro, al mezclarlas la gráfica muestra la variación en porcentaje desde la primera fecha de cada una; la tabla y la guía siguen en bolívares. No hay "Editar monedas": se eligen ahí mismo y van en la dirección.
- **Agrupación:** Día por defecto; Semana (de lunes a domingo) y Mes se representan por su última tasa, según el día en que empieza a regir.
- **Resumen:** del primer al último punto del período, con mínimo y máximo. Se pliega; en el teléfono empieza plegado, con el nombre y el porcentaje de cada divisa a la vista (Edwin, 2026-12-29). En la tabla y en la guía de la gráfica, cada variación es frente a la tasa anterior, también la primera del período; con varias tasas, en el teléfono la tabla lleva solo el porcentaje con su flecha, y el monto está en la guía.
- **Color de cada divisa:** casillas para elegirlas, leyenda bajo la gráfica y títulos de la tabla. En un texto, el color va mezclado con el del texto (`series-text`), para que se lea.
- Si los datos empiezan después que el período, se dice desde cuándo.
- **Se aparta de la app:** su límite gratuito son los últimos 90 días ([spec 07](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md)). Hay que revisarlo antes de F5: la web ya da gratis los períodos antiguos.
- **Gráfica: SVG propio** (`HistoryChart.vue`), sin librería: son líneas y una guía. Se dibuja en el navegador, con el espacio reservado; el servidor entrega la tabla y el resumen. Se recorre con el puntero, el dedo o las flechas. Un clic, un toque o Enter fija la información de esa fecha para seleccionarla o copiarla; se cierra con la ✕, con Escape, tocando fuera o repitiendo el clic (Edwin, 2026-12-29).
- **Dirección:** `?monedas=usd,eur&rango=30d&grupo=semana`, o `desde` y `hasta`. El canonical es la página sin parámetros.
- Cada serie se pide aparte: si una falla, las demás se ven igual.

## Criterios de aceptación

- [ ] Los del spec 07 de la app, salvo los del teléfono.
- [x] Del 01/10 al 01/01 responde 200; del 01/10 al 02/01, 400, aunque se llame al BFF directamente.
- [x] Un rango de 3 meses de hace dos años se acepta; sin datos, muestra el mensaje de rango vacío.
- [x] Dos URL equivalentes comparten caché; una moneda fuera del catálogo responde 404.
- [x] Sin JavaScript se ven el resumen y la tabla.
