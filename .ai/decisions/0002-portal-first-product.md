# ADR 0002 — El portal es la primera versión del producto

- **Estado:** Aceptado (Edwin, 2026-12-29)
- **Fecha:** 2026-12-27

## Contexto

La app móvil quedó definida (specs y mockup) y en pausa: publicar en la web no exige tiendas ni prueba cerrada, y un error se corrige en minutos ([ADR 0006 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/decisions/0006-web-first.md)). El portal ya tiene tasas y calculadora, pero en una sola página y con problemas que el mockup resuelve.

## Decisión

1. Las funciones definidas para la app se construyen primero aquí, con su mockup como referencia.
2. **Una sola fuente por tema:** reglas de cálculo, cifras de prueba y comportamiento de cada pantalla viven en los specs de la app; los de este repo describen lo propio de la web y sus diferencias. Un cambio de comportamiento común se hace en el spec de la app, en un PR aparte y antes o junto con el código.
3. **Una página por función**, en lugar de una página y una ventana: se pueden enlazar, posicionan por separado y permiten una calculadora sin anuncios.
4. La lógica que la app portará se escribe como **funciones puras con pruebas** en `app/utils/`, sin Vue.
5. Ningún anuncio encima de las tasas, en la calculadora ni en la consulta por fecha.

## Alternativas descartadas

- **Copiar los specs a este repo:** dos versiones que se separan con el primer cambio.
- **Un paquete compartido de lógica:** la app será Dart; lo que se comparte son las reglas y los casos de prueba.

## Consecuencias

- Trabajar aquí requiere leer specs de `../exchange-rates-app`; `AGENTS.md` dice cuáles.
- Se pierde el espacio de anuncios superior, el más visible. Se acepta por claridad; se revisa con datos de uso.
- `GapCard` y el botón flotante de la calculadora desaparecen.
