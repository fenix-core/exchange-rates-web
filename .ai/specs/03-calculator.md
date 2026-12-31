# Spec 03 — Calculadora (W1.3)

**Estado:** aprobado (Edwin, 2026-12-29).

La pantalla, las reglas del teclado, la tecla `=` y los casos de prueba son los del [spec 06 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/06-calculator.md). Aquí está cómo se llega desde lo que existe y lo propio de la web.

**Las dos calculadoras deben ser la misma** para quien pasa de una a otra (Edwin, 2026-12-27): mismo orden, teclas, nombres y comportamiento. Un cambio en una se lleva a la otra. Desde 768 px, la web pone al lado la lista de tasas (`RateList`); la lista tiene un ancho fijo y la calculadora ocupa el resto (Edwin, 2026-12-27).

Construida el 2026-12-27. Compartir ([spec 02](02-portal.md#compartir-y-mi-tasa-w14)) está junto a copiar el total.

## Qué cambió

| Antes | Ahora |
|---|---|
| Ventana abierta con un botón flotante | Página `/ve/calculadora` |
| Resultado en `$ = Bs`, sin elegir | **"Total en"** con la lista de monedas, desplegada junto al botón y no en una ventana aparte, y una fila por cada otra moneda |
| Un botón copia la línea completa | Copiar el total y copiar cada fila, con el mismo ícono |
| `$ Bs €`: insertan donde está el cursor, y `1$ + 2$` más `€` da error | Teclas con nombre, incluido `₮ USDT`, que **reemplazan** la moneda del monto |
| Sin tecla `=` ni recientes | `=` guarda en recientes y sigue desde el resultado |
| "Tasa del dólar": BCV, Binance o Promedio | Se conserva, en Opciones. Por defecto BCV. Si no es BCV, el total y las tasas usadas dicen cuál es |
| "Números sin moneda se leen como" | Se conserva, bajo la operación y con todas las monedas. Por defecto dólares |

`app/utils/calculator.ts` **no cambia** su gramática ni sus pruebas: la app las portará. Solo se le agregan monedas del catálogo (Promedio, `cny`, `rub` y `try`; `cop`; `mt` para Mi tasa en W1.4).

## Teclado

- La lógica va en `app/utils/expression-input.ts`: función pura que recibe texto, selección y tecla, y devuelve texto y cursor. Sin Vue ni DOM, para portarla con sus casos.
- **Teléfono:** teclado propio e `inputmode="none"`, para que no se abra el del sistema ni con el foco en la operación. Al abrir la página, el cursor ya está en la operación, para ver dónde se escribe (Edwin, 2026-12-31).
- **"Usar el teclado del teléfono":** interruptor al pie, solo en pantallas táctiles, apagado por defecto y recordado (Edwin, 2026-12-31). Encendido, tocar la operación abre el teclado del sistema, con letras. Las teclas propias siguen disponibles y no lo abren. La app debe decidir si lo lleva también.
- **Foco:** pulsar una tecla con ratón o dedo deja el cursor en la operación, para seguir escribiendo; con Enter o Espacio, el foco se queda en la tecla. Escribir sin ningún campo enfocado también va a la operación (Edwin, 2026-12-27).
- Borrar un número en medio puede dejar dos operadores juntos; escribir, no. Una moneda sobre un paréntesis cuyos montos ya la tienen no hace nada.
- **Escritorio:** se escribe con el teclado físico. Dígitos, operadores, `$`, `€` y borrar pasan por la misma función; Enter equivale a `=`. Los nombres (`usdt`, `bs`) se escriben libres y los valida la gramática. Los botones siguen disponibles.
- **Códigos:** cada moneda acepta su código (`2000VES + 100USD + 5USDT + 35EUR`), antes o después del monto y sin importar mayúsculas. En el teléfono se pegan o se escriben con el teclado del sistema: el propio no tiene letras.
- Lo pegado no se corrige: se valida.

## Filtro de las listas

Toda lista desplegable de monedas, y la lista de tasas de al lado, tienen un filtro (Edwin, 2026-12-27). Busca igual que la página de tasas: nombre, código, símbolo, fuente o palabra afín. Enter elige el primer resultado. En pantallas táctiles no se abre solo el teclado, que taparía la lista. Una lista nueva usa `CurrencyPopover`.

## Tecla "Más"

Después de `₮ USDT`, abre las demás monedas con su tasa: Promedio, Yuan, Rublo, Lira turca (Edwin, 2026-12-27) y Peso colombiano. Escriben `Prom`, `¥`, `₽`, `₺` y `COP`; también se aceptan los nombres (`promedio`, `yuan`, `pesos`…).

- El peso muestra su tasa por 1.000, y lo dice; `5000 pesos` son cinco mil pesos. Usa siempre el Dólar BCV, aunque en Opciones se elija otro.

- `Prom` es un dólar a la tasa promedio. Permite mezclar `100$ + 50Prom` sin cambiar la "Tasa del dólar".
- Están también en "Total en". No tienen fila propia en el resultado, para que quepa en el teléfono.
- Se agregan en `currencies` del catálogo con `isExtra`. Mi tasa (W1.4) irá en la misma lista. La app debe llevar la misma tecla.

## Línea bajo la operación

Queda vacía si solo repetiría lo escrito (Edwin, 2026-12-27). Aparece cuando aporta algo; la app debe hacer lo mismo:

- **Un monto sin moneda:** `Sin moneda: Dólares BCV ▾`, que abre la lista con todas las monedas. En `2 × 5$` no sale: el 2 no es un monto. Va aquí y no con el formato, porque importa solo cuando se usa (Edwin, 2026-12-27).
- **Un número dudoso:** `Se lee 1,5 $`, si se escribió `1,500` o `1.5`.
- Los errores y avisos, como antes.

## Plegar las otras monedas

Con las barras del navegador, un teléfono deja unos 640 px de alto y las filas de las otras monedas empujaban el teclado bajo la barra inferior (Edwin, 2026-12-29). Por debajo de 768 px, esas filas empiezan plegadas; el botón **"Otras monedas"**, a la derecha de "Total en", las despliega. Desde 768 px empiezan desplegadas y el mismo botón las pliega (Edwin, 2026-12-29). La elección se recuerda; mientras no se elija, decide el ancho. Con 648 px de alto o menos (variante `short`) se reducen los espacios, no las teclas, que siguen en 44 px: así cabe en un Galaxy S10 con Chrome (unos 360 × 612). La app debe decidir si lo lleva también.

## Formato de los números

Al pie del teclado, con un ⓘ que lo explica, se elige `1.234,56` o `1,234.56`, y 2 o 4 decimales (Edwin, 2026-12-27). Por defecto, `1.234,56` con 2. La app ya define 2 o 4 decimales en sus Ajustes; **le falta el selector de separadores**.

- **Decimales:** solo al mostrar, copiar y dejar el resultado con `=`. Los porcentajes siguen con 2 y las tasas menores que 1, con 6.

- Cambia lo escrito, el total, lo que se copia, los recientes, la tecla decimal y la lista de tasas de al lado. El resto del sitio sigue con `1.234,56`.
- El separador elegido decide: con coma decimal, `1,500` es uno y medio y `1.500` es mil quinientos; con punto decimal, al revés. Lo pegado en el otro formato se entiende si no deja dudas (`1,234.56`).
- Por dentro hay un solo formato, con coma decimal: `app/utils/number-format.ts` cambia los signos al mostrar y al leer. La gramática no cambia.
- Las tasas usadas se nombran como en la lista: "Dólar BCV", "Euro BCV", no "BCV" ni "EUR".

## Datos guardados

En `localStorage`, clave `calculator:last` como hoy, con número de versión: expresión, moneda del total, opciones, formato de los números, si las otras monedas están desplegadas, si se usa el teclado del teléfono y hasta 20 recientes. Lo guardado por la versión actual se lee sin error. La [política de privacidad](../../app/pages/privacidad.vue) debe mencionar los recientes y Mi tasa.

## Criterios de aceptación

- [ ] Las pruebas actuales de `calculator.test.ts` siguen pasando sin tocarlas.
- [ ] Toda la tabla de teclas y las cifras del spec de la app, como pruebas de `expression-input` y `calculator`.
- [ ] 20.000 secuencias de teclas al azar no producen dos monedas en un monto.
- [ ] `$1` y luego `€` queda `€1`; `1$ + 2$` y luego `€` queda `1$ + 2€`.
- [ ] Cambiar la moneda del total no altera la expresión.
- [ ] Con las otras monedas plegadas, el teclado se ve entero sin desplazarse a 360 × 612 (alto útil, ya descontadas las barras del navegador), con la barra inferior del sitio. Desplegadas, a 360 × 780.
- [ ] La página no carga ningún anuncio ni su script.
