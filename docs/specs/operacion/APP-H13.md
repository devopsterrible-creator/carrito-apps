# APP-H13 — Operación: cierre de caja

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H3 |
| Tareas del backlog | CAJ-H02-AP |
| Historias que cubre | CAJ-H02, PED-H34 |
| Requisitos | RF-CAJ-02, RF-CAJ-05, RF-PED-13 |
| Depende de | APP-H12, APP-H22, BE-H16 |

## Objetivo

Cerrar el turno de la caja en dos pasos.

## Archivos y módulos permitidos

`apps/operacion/src/caja/cierre/**`.

## Tareas

- **T01 [IMPL]** Paso 1 ingresar lo contado en efectivo y tarjeta; paso 2 ver esperado (con retiros, gastos, ingresos y devoluciones en detalle), contado y diferencia en verde o rojo, con lo cobrado en línea como dato informativo; comentario si hay diferencia; confirmar con PIN.
- **T02 [IMPL]** Si es la última caja abierta: lista los pedidos sin pago que se expirarán al cerrar, con su número y nombre, antes de confirmar.

## Criterios de aceptación

- `CA_T01.1` Las devoluciones pendientes o fallidas se muestran como alerta sin bloquear.
- `CA_T02.1` Después de cerrar, la pantalla vuelve a "Abrir turno".

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
