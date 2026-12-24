# APP-H09 — Operación: pantalla de cocina

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H2 |
| Tareas del backlog | PED-H30-AP |
| Historias que cubre | PED-H30, PED-H31, PED-H32, PAG-H04 |
| Requisitos | RF-PED-05, RF-PED-06, RF-APP-03 |
| Depende de | APP-H02, BE-H11, BE-H13 |

## Objetivo

Pantalla en altura, legible a 2 metros, con una sola acción. Es la segunda pantalla obligatoria del local: segundo monitor, tablet o TV.

## Archivos y módulos permitidos

`apps/operacion/src/cocina/**`.

## Tareas

- **T01 [IMPL]** Grilla de tarjetas por orden de llegada: número enorme, nombre, ítems con sus opciones (los "sin X" en rojo), nota resaltada, minutos transcurridos (amarillo sobre 8, rojo sobre 15, umbrales como parámetro), marca "pago tardío" o "sin conexión" cuando corresponda.
- **T02 [IMPL]** Toque en Listo con deshacer 10 s; tarjeta ANULADO en rojo con motivo durante 1 minuto; sonido al entrar pedido.

## Criterios de aceptación

- `CA_T01.1` Número del pedido de al menos 64 px; contraste AA.
- `CA_T02.1` Nunca muestra un pedido sin pago aprobado.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
