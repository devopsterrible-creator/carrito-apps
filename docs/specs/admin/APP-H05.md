# APP-H05 — Administración: menú, opciones, combos, agotados y carteles QR

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H1 |
| Tareas del backlog | MEN-H01-AP, MEN-H02-AP, MEN-H03-AP, MEN-H04-AP |
| Historias que cubre | MEN-H01, MEN-H02, MEN-H03, MEN-H04, MEN-H05, NOT-H03 |
| Requisitos | RF-MEN-01 a RF-MEN-07 |
| Depende de | APP-H02, BE-H09 |

## Objetivo

Editar la carta desde el celular o el PC, con opciones y combos, y sacar los carteles del local.

## Archivos y módulos permitidos

`apps/admin/src/menu/**`.

## Tareas

- **T01 [IMPL]** Categorías y productos: crear, editar, ordenar arrastrando, ocultar; precio con formato $6.700; foto comprimida antes de subir.
- **T02 [IMPL]** Grupos de opciones reutilizables ("Tamaño", "Agregados", "Sin"): nombre, mínimo y máximo, opciones con precio extra; asignarlos a productos con casillas.
- **T03 [IMPL]** Pestaña "Combos y promociones": producto tipo combo con contenido en texto, precio propio y vigencia opcional (fechas y días).
- **T04 [IMPL]** Interruptor agotado de un toque para productos y opciones.
- **T05 [IMPL]** Dos carteles tamaño carta: "Escanea y pide" (QR a la carta) y "Pide la carta por WhatsApp" (QR con el código del local; aparece cuando hay WhatsApp conectado). Botón Imprimir.

## Criterios de aceptación

- `CA_T01.1` El precio se envía como entero.
- `CA_T02.1` La vista previa del producto muestra el precio final con una opción de ejemplo.
- `CA_T03.1` Un combo vencido se ve atenuado con la etiqueta "fuera de vigencia".
- `CA_T04.1` Marcar y desmarcar toma un solo toque, sin entrar a editar.
- `CA_T05.1` Cada QR impreso abre lo correcto del local correcto.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
