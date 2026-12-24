# APP-H15 — Menú QR: pago en línea

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H4 |
| Tareas del backlog | PAG-H01-AP |
| Historias que cubre | PAG-H01, PAG-H02, NOT-H01 |
| Requisitos | RF-PAG-02, RF-PAG-03 |
| Depende de | APP-H08, BE-H17 |

## Objetivo

Pagar con Mercado Pago y volver a la página del pedido.

## Archivos y módulos permitidos

`apps/menu/src/pago/**`.

## Tareas

- **T01 [IMPL]** Botón Pagar en línea → URL de pago; al volver, pantalla "Procesando pago" escuchando los avisos del pedido; aprobado: "¡Gracias por tu compra!" con el botón de WhatsApp de APP-H08 en primer plano.
- **T02 [IMPL]** Rechazo: mensaje claro, Reintentar o Pagar en caja.

## Criterios de aceptación

- `CA_T01.1` Nunca muestra pagado por los parámetros de retorno.
- `CA_T02.1` Si el negocio tiene el pago en línea apagado, la opción no aparece.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
