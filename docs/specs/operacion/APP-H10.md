# APP-H10 — Operación: despacho

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H2 |
| Tareas del backlog | PED-H20-AP |
| Historias que cubre | PED-H20, PED-H21 |
| Requisitos | RF-PED-07 |
| Depende de | APP-H02, BE-H11, BE-H13 |

## Objetivo

Columna de listos en la pantalla de caja.

## Archivos y módulos permitidos

`apps/operacion/src/despacho/**`.

## Tareas

- **T01 [IMPL]** Columna con número y nombre en grande, el más antiguo arriba, botón Entregado.

## Criterios de aceptación

- `CA_T01.1` Entregado sale de la lista al instante y se ve en la página del cliente.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
