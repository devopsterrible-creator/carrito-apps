# APP-H08 — Menú QR: estado del pedido, comprobante y botón de WhatsApp

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H2 |
| Tareas del backlog | PED-H04-AP, NOT-H01-AP |
| Historias que cubre | PED-H04, PED-H05, NOT-H01, PED-H33 |
| Requisitos | RF-PED-07, RF-PED-11, RF-NOT-01 |
| Depende de | APP-H07, BE-H13 (T02: BE-H24) |

## Objetivo

Después de confirmar o pagar, el cliente ve su número, el estado en vivo y una invitación clara a recibir el aviso por WhatsApp para sentarse a esperar.

## Archivos y módulos permitidos

`apps/menu/src/pedido/**`.

## Tareas

- **T01 [IMPL]** Pasos Pagado, En cocina, Listo, Entregado en tiempo real; si eligió pagar en caja: "Acércate a caja y di tu número #123"; mensajes para expirado y anulado.
- **T02 [IMPL]** Tarjeta destacada (si el local tiene WhatsApp activo): "Siéntate tranquilo. Te avisamos por WhatsApp cuando esté listo y te llega tu comprobante." Botón "Avisarme por WhatsApp" que abre el link del pedido. Tras volver, muestra "Listo, te avisaremos" si el servidor confirma la suscripción.
- **T03 [IMPL]** Al quedar listo: mensaje grande, sonido y vibración (si el navegador lo permite) y título de la pestaña parpadeando, para quien no usó WhatsApp.

## Criterios de aceptación

- `CA_T01.1` Al volver de segundo plano se resincroniza.
- `CA_T02.1` El botón de WhatsApp funciona en Chrome Android y Safari iOS (abre la app o WhatsApp Web).
- `CA_T02.2` La página nunca pide ni muestra el número de teléfono.
- `CA_T03.1` Si el pedido vuelve a cocina porque deshicieron el Listo, la página lo refleja.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
