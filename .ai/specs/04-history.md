# Spec 04 — Historial y Consultar fecha (W2)

Pantallas y reglas: [spec 07 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md). **Bloqueado** hasta que `/v1/ve/bcv/usd/history` responda 200 en producción; hoy da 502.

## BFF

`GET /api/history/{country}/{provider}/{currency}?from&to&granularity`

- Mismo captcha y mismo catálogo que las tasas. La moneda también debe estar en el catálogo.
- `from` y `to` son días de Caracas (`YYYY-MM-DD`). Se rechaza con 400 un rango de **más de 3 meses**, uno invertido, uno que termine después de hoy o una fecha inválida. El límite es la **amplitud**, no la antigüedad: vale cualquier período pasado. Protege al servidor (decisión de Edwin, 2026-12-27).
- Tres meses son de calendario: `to` no pasa del mismo día tres meses después de `from`, o del último día de ese mes si no existe (30/11 → 28/02).
- `granularity`: `daily`, `weekly` o `monthly`. `raw` no se expone.
- El servidor pagina y devuelve la serie completa; el navegador nunca elige `skip` ni `limit`.
- **Caché:** 5 minutos si el rango incluye hoy; 24 horas si ya terminó. La clave se arma con los valores ya validados, no con la URL.

## Página

- **Rango:** accesos directos hasta 3 meses, o fechas "Desde" y "Hasta" libres. Al elegir una, la otra se limita a 3 meses y la página lo dice.
- **Se aparta de la app:** su límite gratuito son los últimos 90 días ([spec 07](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md)). Hay que revisarlo antes de F5: la web ya dará gratis los períodos antiguos.
- La gráfica se dibuja en el navegador, con el espacio reservado. El servidor entrega la tabla y el resumen: son el contenido accesible y el que lee el buscador.
- Rango, agrupación y monedas van en la URL (`?rango=30d&monedas=usd,eur`), para poder enlazar una consulta. El canonical es la página sin parámetros.
- **Librería de gráficas:** sin decidir. Condiciones: licencia permisiva, carga diferida solo en esta página y menos de 60 KB comprimidos. Se elige en el PR de W2; si ninguna cumple, SVG propio como en el mockup.
- El Promedio histórico se comprueba en la API antes de ofrecerlo.

## Criterios de aceptación

- [ ] Los del spec 07 de la app, salvo los del teléfono.
- [ ] Del 01/10 al 01/01 responde 200; del 01/10 al 02/01, 400, aunque se llame al BFF directamente.
- [ ] Un rango de 3 meses de hace dos años se acepta; sin datos, muestra el mensaje de rango vacío.
- [ ] Dos URL equivalentes comparten caché; una moneda fuera del catálogo responde 404.
- [ ] Sin JavaScript se ven el resumen y la tabla.
