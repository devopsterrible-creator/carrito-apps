# APP-H07 — Menú QR: menú, opciones, combos, carrito y confirmación

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H2 |
| Tareas del backlog | PED-H01-AP |
| Historias que cubre | PED-H01, PED-H02, PED-H03, MEN-H04, MEN-H05, MET-H01, MEN-H02 |
| Requisitos | RF-PED-01, RF-MEN-06, RF-MEN-07, RNF-REN-02 |
| Depende de | APP-H01, BE-H12, BE-H13 |

## Objetivo

El cliente ve la carta, elige opciones y confirma en pocos toques.

## Archivos y módulos permitidos

`apps/menu/src/**`.

## Tareas

- **T01 [IMPL]** Ruta `/{slug}`: marca, sección "Combos y promociones" arriba y luego categorías con navegación rápida; agotados ocultos; aviso si el local está cerrado o no recibe más pedidos por el plan.
- **T02 [IMPL]** Hoja de producto con sus grupos de opciones (radio si máximo 1, casillas si más), precio que se actualiza al elegir, botón Agregar desactivado hasta cumplir los mínimos.
- **T03 [IMPL]** Carrito persistente en `sessionStorage` (sin datos sensibles) con las opciones de cada línea, "Ver tu pedido", nombre, nota y elección: "Pagar ahora" o "Pagar en caja". Si la URL trae `visita`, se envía al crear.
- **T04 [IMPL]** Envío de eventos del embudo sin bloquear la interfaz. El endpoint llega con BE-H21; mientras no responda, el envío falla en silencio.

## Criterios de aceptación

- `CA_T01.1` Paquete inicial bajo 150 KB comprimido; carga bajo 3 s en 4G simulado.
- `CA_T01.2` Un producto agotado o un precio nuevo se ve en la carta abierta en menos de 2 s.
- `CA_T02.1` Las opciones se leen claras en un celular de 360 px de ancho.
- `CA_T03.1` Si el servidor rechaza por producto u opción agotada, se quita y se avisa.
- `CA_T03.2` Con mala señal, el envío del pedido se reintenta y no duplica el pedido (clave de idempotencia).
- `CA_T04.1` Un error al enviar eventos nunca se muestra al cliente.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
