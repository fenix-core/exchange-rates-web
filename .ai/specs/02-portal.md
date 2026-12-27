# Spec 02 — Páginas, tasas y diferencias

El portal es la **primera versión del producto**; la app móvil traslada después lo que aquí funcione ([ADR 0002](../decisions/0002-portal-first-product.md)).

- **Referencia visual:** [mockup](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/design/mockup.html) (localmente `../exchange-rates-app/.ai/design/mockup.html`).
- **Reglas de cálculo y cifras de prueba:** [spec 01 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/01-domain-rules.md). No se copian aquí.
- Aquí está lo propio de la web y **en qué se aparta** de la app.

## Entregas

Una por PR, en este orden. El avance se marca en la [Fase 2 del hub](https://github.com/fenix-core/exchange-rates-stack/blob/main/.ai/checklists/fase-2-web-frontend-ads.md).

| Entrega | Contenido | Depende de |
|---|---|---|
| **W0** | Publicar la versión actual en el VPS | Edwin: despliegue y subdominio |
| **W1.1** | Vigencia correcta, próxima tasa, mayor valor, íconos, colores | — |
| **W1.2** | Menú, barra inferior, Diferencias | W1.1 |
| **W1.3** | Calculadora ([spec 03](03-calculator.md)) | W1.2 |
| **W1.4** | Compartir y Mi tasa | W1.3 |
| **W2** | Historial y Consultar fecha ([spec 04](04-history.md)) | API nueva en producción |
| **W3** | Peso colombiano, instalar en el teléfono, barra personalizable | W1 |

W0 no espera a W1. Cámara, Pago Móvil, avisos y Premium quedan para la app.

## Páginas

| Ruta | Contenido | Anuncios |
|---|---|---|
| `/ve` | Tasas, conversión, otras divisas del BCV | Sí, después de las tarjetas |
| `/ve/diferencias` | Comparar tasas | Uno, al final |
| `/ve/calculadora` | Calculadora mixta | **Ninguno** |
| `/ve/historial` | Gráfica y tabla (W2) | Uno, al final |
| `/ve/consultar-fecha` | Un día, varios o un rango (W2) | **Ninguno** |
| `/ve/acerca-de-las-tasas` | Vigente y próxima, mayor valor, fuentes, no afiliación | Ninguno |

- Cada página tiene título, descripción, canonical y entrada en el sitemap: también es una puerta desde el buscador.
- El título y la descripción usan **siempre la tasa vigente**, nunca la próxima.
- **Por ahora el sitio sale sin anuncios** (decisión de Edwin, 2026-12-27): sin IDs de AdSense no se muestra ninguno. La columna vale para cuando se activen. No hay espacio encima de las tasas: la respuesta va primero.

## Navegación

- **Teléfono:** menú lateral con botón arriba a la izquierda y barra inferior fija: Tasas · Diferencias · Calculadora · Historial. Reemplaza el botón flotante, que hoy enlaza a la calculadora. Historial aparece en W2.
- **Escritorio** (desde 1024 px): los mismos enlaces en la cabecera, sin barra inferior.
- Son enlaces reales (`NuxtLink`): el botón de volver del navegador funciona sin código propio.
- Personalizar la barra llega en W3, cuando hay cinco secciones.

## Tasas (`/ve`)

1. **Vigente · Próxima**, solo si hay próxima. Selector compacto junto al título; en el teléfono, debajo. La próxima lleva su fecha en pequeño (`lun 28/12`). Siempre empieza en Vigente, no se guarda y se conserva al cambiar de página.
2. **Conversión:** un monto y el sentido `Divisa → Bs` o `Bs → Divisa`, aplicado a todas las tarjetas. Campo y sentido en una sola fila cuando caben: las tasas deben verse sin desplazarse.
3. **Tarjetas:** Dólar BCV, Euro BCV, USDT y Promedio. Ícono, nombre, fuente, valor, variación en monto y porcentaje, vigencia y franja de la próxima con el monto ya convertido.
4. **Otras divisas del BCV:** CNY, RUB y TRY, en lista compacta.
5. **Pie:** hora de lectura, fuentes con enlace y texto de no afiliación.

### Vigencia

- La fecha de inicio es `valid_from`; si falta, `timestamp`, que solo da el día. Si es **futura**, la tasa se rotula "Próxima", nunca "Vigente". Sin otra lectura, la vigente se muestra como "No disponible".
- `?next=true` con `404` significa "aún no hay": no es un error.
- La clasificación se hace al renderizar **y otra vez en el navegador**, porque una página en caché puede cruzar el momento del cambio (ver "Datos viejos" en el [spec 01](01-bff-cache-captcha.md)).
- El Promedio que la API calculó con una tasa futura (`contributing_sources`) no se muestra como de hoy.

### Mayor valor

La moneda del BCV con la tasa más alta de las cinco lleva la etiqueta "Mayor valor ⓘ", también si está en la lista de otras divisas. Se calcula; no se fija en el euro. Al tocarla explica la MMV o TCMMV. No tiene tarjeta propia.

El texto, las normas y las fuentes están en el [spec 01 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/01-domain-rules.md). Para la etiqueta y para `/ve/acerca-de-las-tasas`:

- La MMV se usa para expresar multas; no se afirma que todos los impuestos la usen.
- MMV y Unidad Tributaria no son lo mismo. No se escribe que equivalen hasta leer la reforma de 2026 en Gaceta Oficial.
- El sitio no calcula multas ni impuestos, y lo dice.

### Números

- `1.234,56`, a la derecha, con dígitos tabulares. Positivos en verde con `+`; **negativos en rojo con `−`**; siempre con flecha y con el mismo signo en monto y porcentaje.
- Tocar un valor lo copia y avisa.

## Diferencias

Como el [spec 05 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/05-comparison.md): una frase por tasa, la diferencia con signo y las dos cuentas. Reemplaza a `GapCard`, y en `/ve` queda un resumen con enlace.

La base se elige en la **lista de monedas**: botón con ícono y nombre que abre una hoja con ícono, nombre, fuente y valor. La calculadora usa el mismo componente; no se usa el `<select>` del navegador.

## Compartir y Mi tasa (W1.4)

- **Compartir:** texto o imagen, siempre con las tasas usadas, su fecha y si son próximas. Usa `navigator.share`; si no existe, copia el texto o descarga la imagen.
- **Mi tasa:** bolívares por dólar, guardada en el navegador. Aparece como tarjeta y en la calculadora, con su nombre. No entra en Diferencias ni en el historial. Se lee después de hidratar: el servidor no la conoce.

## En qué se aparta de la app

| Tema | App | Web |
|---|---|---|
| Promedio | Oculto hasta F5 | Visible: ya existe |
| Otras divisas del BCV | No se muestran | Lista compacta |
| Origen de datos | API directa | BFF con captcha y caché |
| Gesto de actualizar | Deslizar hacia abajo | Botón y refresco automático; se respeta el gesto del navegador |
| Anuncios | Uno, desde F6 | AdSense, según la tabla de páginas |

## Estados

Una fuente que falla afecta solo a su tarjeta. Sin ninguna, un mensaje con botón de reintentar. Todo lo que dependa de `localStorage` se aplica tras hidratar, sin mover el contenido.

## Criterios de aceptación

- [ ] Los de los specs 04 y 05 de la app que no dependan del teléfono, con las mismas cifras.
- [ ] Con la respuesta que da hoy producción (fecha del lunes, sin `valid_from`), un domingo no aparece "Vigente" junto a 949,22.
- [ ] Lunes 07:59 y 08:00 de Caracas: la vigente cambia sin recargar la página.
- [ ] Una página servida desde una caché vieja se corrige sola al abrirse.
- [ ] El HTML inicial trae la tasa vigente, y el título, la misma cifra.
- [ ] Sin errores de hidratación con Mi tasa, tema y último monto guardados.
- [ ] 320, 360, 430 y 1280 px, claro y oscuro: sin desbordes, contraste AA y áreas táctiles de 44 px como mínimo.
- [ ] Todo se puede usar con teclado; el foco entra y sale bien del menú y de las hojas.
