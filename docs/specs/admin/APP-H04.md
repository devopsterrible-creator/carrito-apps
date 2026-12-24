# APP-H04 — Administración: personal y roles

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H1 |
| Tareas del backlog | IDE-H02-AP |
| Historias que cubre | IDE-H02 |
| Requisitos | RF-IDE-02 |
| Depende de | APP-H02, BE-H07 |

## Objetivo

El dueño gestiona a su personal.

## Archivos y módulos permitidos

`apps/admin/src/personal/**`.

## Tareas

- **T01 [IMPL]** Lista, crear (correo opcional, obligatorio para administración), editar roles (casillas), reiniciar PIN, desactivar.

## Criterios de aceptación

- `CA_T01.1` No permite quitarse a sí mismo el último rol de administración.
- `CA_T01.2` Desactivar pide confirmación.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
