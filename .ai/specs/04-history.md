# Spec 04 — Historial y Consultar fecha (W2)

Pantallas y reglas: [spec 07 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/07-history-charts.md). **Bloqueado** hasta que `/v1/ve/bcv/usd/history` responda 200 en producción; hoy da 502.

## BFF

`GET /api/history/{country}/{provider}/{currency}?from&to&granularity`

- Mismo captcha y mismo catálogo que las tasas. La moneda también debe estar en el catálogo.
- `from` y `to` son días de Caracas (`YYYY-MM-DD`). Se rechaza con 400 lo que esté fuera de los últimos **90 días**, un rango invertido o una fecha inválida: el histórico largo es parte de la API de pago.
- `granularity`: `daily`, `weekly` o `monthly`. `raw` no se expone.
- El servidor pagina y devuelve la serie completa; el navegador nunca elige `skip` ni `limit`.
- **Caché:** 5 minutos si el rango incluye hoy; 24 horas si ya terminó. La clave se arma con los valores ya validados, no con la URL.

## Página

- La gráfica se dibuja en el navegador, con el espacio reservado. El servidor entrega la tabla y el resumen: son el contenido accesible y el que lee el buscador.
- Rango, agrupación y monedas van en la URL (`?rango=30d&monedas=usd,eur`), para poder enlazar una consulta. El canonical es la página sin parámetros.
- **Librería de gráficas:** sin decidir. Condiciones: licencia permisiva, carga diferida solo en esta página y menos de 60 KB comprimidos. Se elige en el PR de W2; si ninguna cumple, SVG propio como en el mockup.
- El Promedio histórico se comprueba en la API antes de ofrecerlo.

## Criterios de aceptación

- [ ] Los del spec 07 de la app, salvo los del teléfono.
- [ ] 91 días atrás responde 400 aunque se llame al BFF directamente.
- [ ] Dos URL equivalentes comparten caché; una moneda fuera del catálogo responde 404.
- [ ] Sin JavaScript se ven el resumen y la tabla.
