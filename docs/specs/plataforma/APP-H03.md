# APP-H03 — Plataforma: alta de negocio

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H1 |
| Tareas del backlog | PLA-H01-AP |
| Historias que cubre | PLA-H01 |
| Requisitos | RF-PLA-01 |
| Depende de | APP-H02, BE-H08 |

## Objetivo

Formulario de alta de negocio con su primer local y administrador.

## Archivos y módulos permitidos

`apps/plataforma/**`.

## Tareas

- **T01 [IMPL]** Formulario con RUT (validación de dígito), razón social, nombre de fantasía, nombre del local, slug sugerido y correo del administrador.
- **T02 [IMPL]** Lista de negocios con estado.

## Criterios de aceptación

- `CA_T01.1` Errores del servidor (RUT o slug duplicado) se muestran junto al campo.
- `CA_T02.1` La lista pagina en el servidor.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
