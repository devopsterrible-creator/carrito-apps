# APP-H06 — Administración: configuración del local

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H1 |
| Tareas del backlog | NEG-H01-AP |
| Historias que cubre | NEG-H01 |
| Requisitos | RF-NEG-03, RF-NEG-06 |
| Depende de | APP-H02, BE-H10 |

## Objetivo

Datos y marca del local.

## Archivos y módulos permitidos

`apps/admin/src/local/**`.

## Tareas

- **T01 [IMPL]** Formulario con vista previa del menú con la marca aplicada; minutos para pagar (5 a 60, por defecto 20) explicado en una línea; interruptor "Avisos por WhatsApp".

## Criterios de aceptación

- `CA_T01.1` La vista previa usa los mismos tokens que el menú real.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
