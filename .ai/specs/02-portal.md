# Spec 02 — Páginas, tasas y diferencias

**Estado:** aprobado (Edwin, 2026-12-29).

El portal es la **primera versión del producto**; la app móvil traslada después lo que aquí funcione ([ADR 0002](../decisions/0002-portal-first-product.md)).

- **Referencia visual:** [mockup](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/design/mockup.html) (localmente `../exchange-rates-app/.ai/design/mockup.html`).
- **Reglas de cálculo y cifras de prueba:** [spec 01 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/01-domain-rules.md). No se copian aquí.
- Aquí está lo propio de la web y **en qué se aparta** de la app.

## Entregas

Una por PR, en este orden. El avance se marca en la [Fase 2 del hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/checklists/fase-2-web-frontend-ads.md).

| Entrega | Contenido | Depende de |
|---|---|---|
| **W0** | Publicar la versión actual en el VPS (hecho) | Edwin: despliegue y subdominio |
| **W1.1** | Vigencia correcta, próxima tasa, mayor valor, íconos, colores (hecho) | — |
| **W1.2** | Menú, barra inferior y Diferencias (hechos) | W1.1 |
| **W1.5** | Español e inglés (hecho) | W1.2 |
| **W1.3** | Calculadora ([spec 03](03-calculator.md)) (hecho) | W1.2 |
| **W1.4** | Compartir (hecho) y Mi tasa | W1.3 |
| **W2.1** | Consultar fecha ([spec 04](04-history.md)) (hecho) | — |
| **W2.2** | Historial ([spec 04](04-history.md)) (hecho) | W2.1 |
| **W3** | Peso colombiano (hecho), instalar en el teléfono, barra personalizable | W1 |

W0 no espera a W1. Cámara, Pago Móvil, avisos y Premium quedan para la app.

## Páginas

| Ruta | Contenido | Anuncios |
|---|---|---|
| `/ve` | Tasas, conversión, otras divisas | Sí, después de las tarjetas |
| `/ve/diferencias` | Comparar dos tasas, y todas contra una | Uno, al final |
| `/ve/calculadora` | Calculadora mixta | **Ninguno** |
| `/ve/historial` | Gráfica y tabla | Uno, al final |
| `/ve/consultar-fecha` | Un día, varios o un rango | **Ninguno** |
| `/ve/acerca-de-las-tasas` | Vigente y próxima, mayor valor, fuentes, no afiliación | Ninguno |

- Cada página tiene título, descripción, canonical y entrada en el sitemap: también es una puerta desde el buscador.
- El título y la descripción usan **siempre la tasa vigente**, nunca la próxima.
- **Por ahora el sitio sale sin anuncios** (decisión de Edwin, 2026-12-27): sin IDs de AdSense no se muestra ninguno. La columna vale para cuando se activen. No hay espacio encima de las tasas: la respuesta va primero.

## Navegación

- **Teléfono:** barra inferior fija: Tasas · Diferencias · Calculadora · Historial · Fechas (Consultar fecha), definidas en `app/utils/sections.ts`. El menú lateral llega cuando haya más que no quepan.
- **Desde 768 px:** los mismos enlaces en la cabecera, sin barra inferior. El nombre y el logo solo van en el teléfono: junto al menú, "Tasas de Cambio" se confunde con la sección Tasas, y las flechas, con un botón de intercambiar. Vuelven si el sitio adopta una marca propia.
- La página actual va marcada con color, línea y `aria-current`.
- **Tema:** interruptor con sol y luna, no un botón suelto.
- Son enlaces reales (`NuxtLink`): el botón de volver del navegador funciona sin código propio.
- Personalizar la barra llega en W3.

## Tasas (`/ve`)

1. **Vigente · Próxima**, solo si hay próxima. Selector compacto junto al título; en el teléfono, debajo. La próxima lleva su fecha en pequeño, con el día completo (`lunes 28/12`). Al elegirla, un toast avisa que aún no está vigente; no hay aviso fijo. Siempre empieza en Vigente, no se guarda y se conserva al cambiar de página.
2. **Conversión:** un monto y el sentido `Divisa → Bs` o `Bs → Divisa`, aplicado a todas las tarjetas. Campo y sentido en una sola fila cuando caben: las tasas deben verse sin desplazarse.
3. **Buscador:** por nombre, código, símbolo, fuente o palabra afín (`keywords`), sin tildes ni mayúsculas. Encuentra también las colapsadas. En el teléfono se abre con una lupa.
4. **Tarjetas:** Dólar BCV, Euro BCV, USDT y Promedio. Todas con las mismas filas y la misma altura, en Vigente y en Próxima:
   - ícono, nombre, fuente y etiqueta con información, si tiene;
   - `1 $ = 948,97 Bs` y el valor con su ícono de copiar: con un monto escrito, la tasa sigue a la vista, con 4 decimales para que la cuenta cuadre (Edwin, 2026-12-29);
   - vigencia y variación. La de USDT y Promedio es frente al último valor del día anterior, igual que en Fechas e Historial; la de la API es frente a la lectura de minutos antes (Edwin, 2026-12-29). Sin día anterior, no se muestra;
   - franja con la **otra** tasa, ya convertida: la próxima si se ve la vigente, y al revés. Tocarla cambia.
   - La que muestra la próxima lleva borde y texto naranjas. El naranja solo significa eso y va siempre con la palabra "Próxima".
5. **Promedio:** su etiqueta explica la media simple con las tasas que usó la API (`contributing_sources`), no con las de las otras tarjetas.
6. **Otras divisas:** CNY, RUB y TRY del BCV, y el [peso colombiano](#peso-colombiano-w3), con las mismas tarjetas, colapsadas al entrar.
7. **Pie:** hora de lectura, fuentes con enlace y texto de no afiliación.

### Vigencia

- La fecha de inicio es `valid_from`; si falta, `timestamp`, que solo da el día. Si es **futura**, la tasa se rotula "Próxima", nunca "Vigente". Sin otra lectura, la vigente se muestra como "No disponible".
- `?next=true` con `404` significa "aún no hay": no es un error.
- La clasificación se hace al renderizar **y otra vez en el navegador**, porque una página en caché puede cruzar el momento del cambio (ver "Datos viejos" en el [spec 01](01-bff-cache-captcha.md)).
- El Promedio que la API calculó con una tasa futura (`contributing_sources`) no se muestra como de hoy.

### Peso colombiano (W3)

Construido el 2026-12-28, adelantado a pedido de Edwin.

- **Fórmula:** Dólar BCV ÷ TRM, la de la app ([spec 01](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/01-domain-rules.md)). No es la cifra del peso que publica el BCV en su libro, que da un valor algo distinto. Con 948,97 y 3.386,60, 1.000 COP = 280,21 Bs.
- **TRM:** la sirve la API en `/v1/co/banrep`. En el catálogo es el proveedor `trm`, de tipo `cross`, y `upstream` dice de dónde leerlo; el BFF sigue aceptando solo pares del catálogo. La división está en `crossQuotes` (`app/utils/validity.ts`).
- **Fecha:** rige desde la más reciente entre la del dólar y la de la TRM. En Próxima usa el próximo dólar BCV con la TRM vigente.
- **Se muestra por 1.000** (`per` en el catálogo); por dentro se calcula con la tasa de un peso.
- **Variación:** frente a la del día anterior, con el historial del dólar y de la TRM; la misma cifra que en Fechas (Edwin, 2026-12-29). La API no la calcula.
- No cuenta para el Mayor valor.
- Si falta el dólar o la TRM, no hay tasa: nunca cero.

### Mayor valor

La moneda del BCV con la tasa más alta de las cinco lleva la etiqueta "Mayor valor ⓘ", también si está en la lista de otras divisas. Se calcula; no se fija en el euro. Al tocarla explica la MMV o TCMMV. No tiene tarjeta propia.

El texto, las normas y las fuentes están en el [spec 01 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/01-domain-rules.md). Para la etiqueta y para `/ve/acerca-de-las-tasas`:

- La MMV es referencia para pagos al Estado: tributos de alcaldías y gobernaciones, y multas tributarias (Edwin, 2026-12-27). No se afirma que todos los impuestos la usen: no consta para el IVA ni el ISLR.
- La Unidad Tributaria vale lo mismo que la MMV **del 31/12/2026 al 31/12/2028**, según la Gaceta Oficial 7.120 Extraordinario del 28/12/2026 (leída el 2026-12-29). Se escribe siempre con las dos fechas y la fuente. En 2029 hay que quitar la frase.
- El sitio no calcula tributos ni multas, y lo dice.

### Números

- `1.234,56`, a la derecha, con dígitos tabulares. Positivos en verde con `+`; **negativos en rojo con `−`**; siempre con flecha y con el mismo signo en monto y porcentaje.
- Tocar un valor lo copia y avisa.
- Cada divisa tiene su color (`--coin-*`), el mismo en todas las páginas.

## Diferencias

Como el [spec 05 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/05-comparison.md): una frase, la diferencia con signo y las dos cuentas. En la web cambia lo siguiente (Edwin, 2026-12-29):

- **Dos vistas que no se mezclan**, con un selector: "Dos monedas" (al entrar) y "Todas". Juntas en la misma pantalla no se entendía qué se comparaba.
- **Dos monedas:** "Desde" y "Hacia", a elección, cada una en la lista de monedas con filtro, con un botón para intercambiarlas. Entran todas: también yuan, rublo, lira turca y peso colombiano. Elegir la del otro lado las intercambia. Al entrar, USDT contra Dólar BCV.
- La tarjeta empieza por lo que vale una en la otra (`1 € = 1,0704 $`) y su inversa. Sigue en dos pasos: primero **una** unidad de cada una, con su vigencia y la diferencia; después **con una cantidad**, cuyo campo está ahí mismo. Cada total en bolívares lleva debajo su **equivalencia** en la otra moneda (`100 €` equivale a `107,04 $`), que pasa por bolívares. Entre Dólar BCV y Promedio no se escribe `1 $ = 0,92 $`: solo la equivalencia que lleva el nombre de la tasa.
- **Todas:** se elige una sola y una cantidad, la misma de la otra vista. Sale una fila por cada otra, con lo que vale esa cantidad en ella, su tasa y la diferencia por unidad. Tocar una abre "Dos monedas" con ella.
- Todo se calcula por **una** unidad, también el peso colombiano: así la resta cuadra con los valores de la fila.
- Las dos tasas se recuerdan (`comparison:pair`). La cantidad no: vacía o en cero, vuelve a 100.
- Las dos tasas y cada fila dicen siempre su vigencia, con las palabras y el naranja de Tasas (`useValidity`). En Próxima, la tarjeta lleva borde naranja si alguna de las dos tiene próxima; las que no tienen dicen "Sin próxima: usa la de hoy".
- En `/ve`, la tarjeta "Brecha cambiaria" es el resumen y enlaza aquí.

## Compartir y Mi tasa (W1.4)

- **Compartir** (hecho, solo texto; la imagen queda para después): botón en Tasas, en Diferencias y junto al total de la calculadora. Abre el menú del sistema (`navigator.share`); si no existe, copia el texto y lo avisa.
  - Envía lo que se ve: las tasas encontradas con el buscador y el monto escrito, la vista abierta de Diferencias o el cálculo. Después de `=`, la operación que llevó al resultado.
  - Cada tasa va debajo de su vigencia, o de "Próxima" con su fecha. Una tasa sin próxima lleva la fecha de su lectura, no "la de hoy": el texto se lee otro día.
  - La dirección va dentro del texto: algunas aplicaciones descartan uno de los dos.
- **Mi tasa:** bolívares por dólar, guardada en el navegador. Aparece como tarjeta y en la calculadora, con su nombre. No entra en Diferencias ni en el historial. Se lee después de hidratar: el servidor no la conoce.

## Idiomas (W1.5)

Español e inglés, a elección de quien visita (Edwin, 2026-12-27). El público sigue siendo Venezuela: el español es el idioma por defecto y conserva sus direcciones.

| Español | Inglés |
|---|---|
| `/ve` | `/en/ve` |
| `/ve/diferencias` | `/en/ve/differences` |
| `/ve/calculadora` | `/en/ve/calculator` |
| `/ve/historial` | `/en/ve/history` |
| `/ve/consultar-fecha` | `/en/ve/rates-by-date` |
| `/privacidad` | `/en/privacy` |

- **El idioma es el de la dirección:** no se detecta, no se guarda y no se redirige a nadie. Cada página lleva su título, descripción, canonical y `hreflang` (`usePageSeo`).
- **Selector** junto al tema: el ícono de traducir (文A) con el código del idioma actual abre la lista de idiomas, cada uno con su nombre propio y el actual marcado. Lleva a la misma página.
- **Números:** `1.234,56` en los dos. En la calculadora se elige aparte ([spec 03](03-calculator.md#formato-de-los-números)).
- **Fechas:** `lunes 28/12` en español y `Monday, Dec 28` en inglés, para que no se lea al revés.
- **Buscador y calculadora** entienden los dos idiomas a la vez: `rublo` y `ruble`, `100 dólares` y `100 dollars`.
- **MMV y TCMMV** conservan su nombre legal en español, con su significado en inglés.
- **Dónde van los textos:** los de pantalla, en `i18n/locales/`; los de monedas, tasas y proveedores, en el campo `en` del catálogo. `tests/languages.test.ts` falla si a un idioma le falta uno.

## En qué se aparta de la app

| Tema | App | Web |
|---|---|---|
| Promedio | Oculto hasta F5 | Visible: ya existe |
| Otras divisas | No se muestran | Tarjetas colapsadas, y también en Diferencias |
| Aviso de Próxima | Aviso fijo arriba | Toast y naranja en cada tarjeta |
| Origen de datos | API directa | BFF con captcha y caché |
| Gesto de actualizar | Deslizar hacia abajo | Botón y refresco automático; se respeta el gesto del navegador |
| Anuncios | Uno, desde F6 | AdSense, según la tabla de páginas |

## Estados

Una fuente que falla afecta solo a su tarjeta. Sin ninguna, un mensaje con botón de reintentar. Todo lo que dependa de `localStorage` se aplica tras hidratar, sin mover el contenido.

## Criterios de aceptación

- [ ] Los de los specs 04 y 05 de la app que no dependan del teléfono, con las mismas cifras.
- [ ] Con una respuesta con fecha del lunes y sin `valid_from`, un domingo no aparece "Vigente" junto a 949,22.
- [ ] Lunes 07:59 y 08:00 de Caracas: la vigente cambia sin recargar la página.
- [ ] Una página servida desde una caché vieja se corrige sola al abrirse.
- [ ] El HTML inicial trae la tasa vigente, y el título, la misma cifra.
- [ ] Sin errores de hidratación con Mi tasa, tema y último monto guardados.
- [ ] 320, 360, 430 y 1280 px, claro y oscuro: sin desbordes, contraste AA y áreas táctiles de 44 px como mínimo.
- [ ] Todo se puede usar con teclado; el foco entra y sale bien del menú y de las hojas.
