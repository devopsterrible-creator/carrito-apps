# APP-H21 — Administración: importar carta desde planilla

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H1 |
| Tareas del backlog | MEN-H06-AP |
| Historias que cubre | MEN-H06 |
| Requisitos | RF-MEN-08 |
| Depende de | APP-H05, BE-H26 |

## Objetivo

Subir un CSV o Excel con la carta, ver qué va a pasar y aplicarlo.

## Archivos y módulos permitidos

`apps/admin/src/menu/importar/**`.

## Tareas

- **T01 [IMPL]** Botón "Descargar plantilla" (CSV con columnas categoria, nombre, descripcion, precio, tipo y 3 filas de ejemplo).
- **T02 [IMPL]** Subir archivo, convertir en el navegador a filas, pedir vista previa, mostrar resumen (crea X, actualiza Y, errores Z) y errores por fila; botón Aplicar solo sin errores.

## Criterios de aceptación

- `CA_T01.1` Un archivo con 200 filas se previsualiza en menos de 3 s.
- `CA_T02.1` La librería de lectura de Excel se registra en `docs/decisiones/` antes de agregarla.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
