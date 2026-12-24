# APP-H20 — Plataforma y Administración: planes, límites y suscripciones

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H6 |
| Tareas del backlog | PLA-H02-AP, PLA-H06-AP |
| Historias que cubre | PLA-H02, PLA-H03, PLA-H04, PLA-H06, PLA-H05 |
| Requisitos | RF-PLA-02, RF-PLA-03, RF-PLA-04, RF-PLA-06, RF-PLA-05 |
| Depende de | APP-H03, BE-H22, BE-H28 |

## Objetivo

Planes como datos en Plataforma y avisos claros de límite al negocio.

## Archivos y módulos permitidos

`apps/plataforma/src/negocios/**`, `apps/plataforma/src/planes/**`, `apps/admin/src/plan/**`, `apps/operacion/src/caja/turno/**` (aviso al abrir turno).

## Tareas

- **T01 [IMPL]** Plataforma: CRUD de planes (precio y límites); ficha del negocio con plan, uso del mes, estado, pagos registrados, botón registrar pago, extensión de cupo con motivo, suspender/reactivar con motivo, interruptores (pago en línea, WhatsApp) y modo soporte, que abre Administración de ese negocio en solo lectura.
- **T02 [IMPL]** Plataforma: lista de atrasados.
- **T03 [IMPL]** Administración: tarjeta "Tu plan" con pedidos usados del mes y cajas; aviso amarillo al 80 %, rojo al 95 % y bloqueo explicado al 100 %, con botón para contactar.

## Criterios de aceptación

- `CA_T01.1` Suspender pide confirmación escribiendo el nombre del negocio.
- `CA_T01.2` El modo soporte muestra un banner permanente de solo lectura.
- `CA_T02.1` La lista muestra los días de atraso y parte por el mayor.
- `CA_T03.1` El aviso de límite nunca aparece en la pantalla de caja durante un cobro; aparece al abrir turno.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
