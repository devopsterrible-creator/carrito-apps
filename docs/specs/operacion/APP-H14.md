# APP-H14 — Voucher impreso de 80 mm

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H3 |
| Tareas del backlog | DOC-H10-AP |
| Historias que cubre | DOC-H10, NOT-H01 |
| Requisitos | RF-DOC-01, RF-NOT-01 |
| Depende de | APP-H12, BE-H15 |

## Objetivo

Voucher para el cliente y ticket para cocina, opcional si el local tiene impresora.

## Archivos y módulos permitidos

`apps/operacion/src/impresion/**`.

## Tareas

- **T01 [IMPL]** Plantilla HTML con `@page { size: 80mm auto }`: marca, número grande, nombre, ítems con opciones, nota, hora, medio de pago, total y, si el negocio tiene WhatsApp conectado, QR del pedido con "Escanea y te avisamos cuando esté listo".
- **T02 [IMPL]** Impresión automática al cobrar y botón reimprimir; la instalación usa Chrome con impresión silenciosa (ver guía de instalación).

## Criterios de aceptación

- `CA_T01.1` Se ve correcto en la vista previa de impresión a 80 mm y el QR se lee impreso.
- `CA_T02.1` Reimprimir registra la reimpresión.
- `CA_T02.2` Sin impresora, la caja funciona igual con el QR en pantalla.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
