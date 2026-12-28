# 03 — Códigos QR locales (`qrcode.react`)

## Contexto

El alta del segundo factor (APP-H02-T01) necesita mostrar un código QR con la URI `otpauth://` que entrega el servidor. La clave secreta del segundo factor es sensible y **nunca debe enviarse a servicios externos** para generar la imagen. Además, la CSP de las cuatro apps bloquea peticiones a terceros.

## Opciones consideradas

1. **`qrcode.react`**: librería liviana bajo licencia ISC, compatible con React 19, sin dependencias de red; renderiza un `<svg>` local con `QRCodeSVG` y acepta variables CSS (`var(--color-qr-fondo)` y `var(--color-qr-tinta)`) para garantizar contraste oscuro sobre fondo claro incluso en tema oscuro.
2. **Servicio externo de generación de QR**: descartado porque expondría la clave secreta del segundo factor a un tercero y violaría la CSP.
3. **Implementación propia del codificador QR**: innecesaria y propensa a errores de escaneo entre lectores móviles.

## Decisión

Agregar `qrcode.react` como dependencia de `packages/ui` y usar `QRCodeSVG` con los tokens `--color-qr-fondo` y `--color-qr-tinta` definidos en `packages/ui-tokens/tokens.css` (que no se invierten en `[data-tema="oscuro"]`).

## Consecuencias

- La clave del segundo factor nunca sale del navegador ni se envía a servicios externos.
- El código QR se dibuja como SVG local, nítido en cualquier densidad de pantalla y legible también en tema oscuro.
- La misma librería queda disponible para futuras vistas de mesas y QR en `packages/ui`.
