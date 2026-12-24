# APP-H22 — Operación: movimientos de caja

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H3 |
| Tareas del backlog | CAJ-H03-AP |
| Historias que cubre | CAJ-H03 |
| Requisitos | RF-CAJ-06 |
| Depende de | APP-H12, BE-H23 |

## Objetivo

Registrar en tres toques un retiro, un gasto o un ingreso de sencillo.

## Archivos y módulos permitidos

`apps/operacion/src/caja/movimientos/**`.

## Tareas

- **T01 [IMPL]** Botón "Movimiento" en la barra de caja: tipo (Retiro, Gasto, Ingreso), monto, motivo con sugerencias ("Pan", "Gas", "Sencillo", "Proveedor"), PIN. Lista del turno debajo.

## Criterios de aceptación

- `CA_T01.1` El monto se envía como entero.
- `CA_T01.2` Desactivado sin conexión con explicación.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
