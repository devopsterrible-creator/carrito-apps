# APP-H17 — Menú QR: comprobante digital

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H5 |
| Tareas del backlog | DOC-H02-AP |
| Historias que cubre | DOC-H02, DOC-H03, DOC-H04 |
| Requisitos | RF-DOC-05 a RF-DOC-07 |
| Depende de | APP-H08, BE-H19 |

## Objetivo

Ver y descargar el comprobante de compra (y luego el de entrega o devolución) desde la página del pedido.

## Archivos y módulos permitidos

`apps/menu/src/pedido/**`.

## Tareas

- **T01 [IMPL]** Enlace "Ver comprobante" cuando llega `comprobante.generado`; si aún no, "Tu comprobante estará en unos segundos". Abre el PDF en una pestaña nueva.

## Criterios de aceptación

- `CA_T01.1` El enlace aparece sin recargar.
- `CA_T01.2` No dice "boleta" en ninguna parte.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
