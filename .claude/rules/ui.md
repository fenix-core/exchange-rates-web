---
paths:
  - "app/pages/**"
  - "app/components/**"
  - "app/assets/**"
  - "app/app.vue"
---
# Interfaz

- Referencia: el [mockup](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/design/mockup.html) y el [spec 02](../../.ai/specs/02-portal.md).
- Números `1.234,56` a la derecha, con su moneda. Negativos en rojo con `−`, positivos en verde con `+`, siempre con flecha. Rojo y verde solo para el signo.
- Elegir una moneda: la lista propia con ícono, nombre y valor, no `<select>`.
- `localStorage`, tema y "Mi tasa" se leen después de hidratar. Fechas con zona fija de Caracas, para que servidor y navegador escriban lo mismo.
- Página nueva: `usePageSeo`, sitemap, `routeRules` y su dirección en inglés (`i18n.pages`).
- Ningún texto escrito en el componente: `$t` con la clave en `i18n/locales/es.json` y `en.json`. Las fechas, con `useLocalDates`.
- Sin anuncios encima de las tasas, en la calculadora ni en la consulta por fecha.
- Algo nuevo en el navegador (dato guardado, script externo) se refleja en la política de privacidad, en los dos idiomas (`privacy` en `i18n/locales/`).
- Probar a 320, 360, 430 y 1280 px, en claro y oscuro, y solo con teclado.
