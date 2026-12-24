# APP-H18 — Administración: ventas, historial y cierres

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H6 |
| Tareas del backlog | VEN-H01-AP, VEN-H02-AP, CAJ-H10-AP |
| Historias que cubre | VEN-H01, VEN-H02, VEN-H03, CAJ-H10, PED-H40 |
| Requisitos | RF-VEN-01, RF-VEN-02, RF-PED-12, RF-CAJ-03, RF-PED-08 |
| Depende de | APP-H02, BE-H14, BE-H20 |

## Objetivo

Lo que el dueño mira cada día.

## Archivos y módulos permitidos

`apps/admin/src/ventas/**`, `apps/admin/src/pedidos/**`, `apps/admin/src/cierres/**`.

## Tareas

- **T01 [IMPL]** Resumen del día en vivo con tarjetas: ventas, pedidos pagados, ticket promedio, anulados; desglose por medio y por origen, con gráficos simples y legibles.
- **T02 [IMPL]** Historial con filtros y detalle con línea de tiempo; anular desde el detalle con motivo y PIN.
- **T03 [IMPL]** Ventas por rango agrupadas por día, producto o medio; historial de cierres.

## Criterios de aceptación

- `CA_T01.1` Los montos se muestran con formato chileno.
- `CA_T02.1` La paginación ocurre en el servidor.
- `CA_T03.1` Los totales coinciden con los del backend en el seed.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
