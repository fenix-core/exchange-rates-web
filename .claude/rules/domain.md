---
paths:
  - "app/utils/**"
  - "app/composables/**"
  - "server/**"
  - "shared/**"
  - "tests/**"
---
# Tasas, dinero y servidor

- `Decimal` de extremo a extremo; redondear solo al mostrar. Única excepción: las coordenadas de una gráfica.
- Un campo ausente o `null` de la API es "sin dato", nunca cero. Producción aún no envía `valid_from`: todo debe funcionar sin él.
- Una tasa con fecha futura nunca es "vigente". La hora actual se pasa como parámetro, para poder probarla; los días son de Caracas.
- Lógica que la app portará (vigencia, mayor valor, diferencias, teclado): función pura en `app/utils/`, sin Vue, con pruebas que usan las cifras del [spec 01 de la app](https://github.com/fenix-core/exchange-rates-app/blob/main/.ai/specs/01-domain-rules.md).
- Una ruta nueva del BFF valida contra el catálogo, pasa por `requireHumanOrInternal` y arma su clave de caché con valores ya validados.
- `swr` de Nitro entrega lo guardado **sin límite de antigüedad**: ver el [spec 01](../../.ai/specs/01-bff-cache-captcha.md).
