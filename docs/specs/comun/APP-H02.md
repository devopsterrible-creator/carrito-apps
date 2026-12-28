# APP-H02 — Login, sesión y PIN

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H1 |
| Tareas del backlog | IDE-H01-AP |
| Historias que cubre | IDE-H01, IDE-H10 |
| Requisitos | RF-IDE-01, RF-IDE-04, RNF-SEG-08 |
| Depende de | APP-H01, BE-H05, BE-H06 |

## Objetivo

Pantallas de entrada para Administración y Plataforma, y de PIN en Operación.

## Archivos y módulos permitidos

`packages/ui/auth/**`, `apps/admin`, `apps/plataforma`, `apps/operacion`.

## Tareas

- **T01 [IMPL]** Ingreso, recuperar y restablecer contraseña, aceptar invitación; en Plataforma, segundo factor (alta con QR y código). Al aceptar la invitación la persona escribe su nombre. La contraseña nueva, al aceptar la invitación y al restablecerla, tiene mínimo 10 caracteres y no exige símbolos.
- **T02 [IMPL]** Operación: vinculación del dispositivo una vez y elección de la persona por su nombre (queda recordada la última) y teclado numérico grande de PIN antes de abrir caja, cobrar, anular, mover plata o cerrar caja.

## Criterios de aceptación

- `CA_T01.1` El token de acceso vive solo en memoria, nunca en `localStorage`.
- `CA_T01.2` Una sesión vencida lleva al ingreso sin perder la ruta.
- `CA_T02.1` El PIN se pide solo para acciones sensibles, no para ver la cola.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
