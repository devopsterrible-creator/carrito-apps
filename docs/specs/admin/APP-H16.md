# APP-H16 — Administración: Mercado Pago, WhatsApp y devoluciones

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H4 |
| Tareas del backlog | NEG-H02-AP, PAG-H03-AP |
| Historias que cubre | NEG-H02, PAG-H03, NOT-H01 |
| Requisitos | RF-NEG-05, RF-PAG-08, RF-NOT-07 |
| Depende de | APP-H02, BE-H17, BE-H18 |

## Objetivo

Conectar la cuenta de Mercado Pago y el número de WhatsApp Business del negocio, y ver las devoluciones.

## Archivos y módulos permitidos

`apps/admin/src/integraciones/**`.

## Tareas

- **T01 [IMPL]** Formularios de credenciales de Mercado Pago (token de acceso y clave secreta de notificaciones) y de WhatsApp (id del número, token, secreto de la app) con botón Probar; muestran solo los últimos 4 caracteres. Cada uno muestra la URL de notificaciones del negocio para copiarla en el panel del proveedor; WhatsApp muestra además su token de verificación.
- **T02 [IMPL]** Lista de devoluciones con estado; las fallidas con botón Reintentar y enlace al pedido.

## Criterios de aceptación

- `CA_T01.1` Tras guardar, el campo queda vacío y no se puede leer la credencial.
- `CA_T02.1` Reintentar encola la devolución sin duplicarla.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
