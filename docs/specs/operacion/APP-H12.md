# APP-H12 — Operación: caja (cola, cobro, vitrina y QR de WhatsApp)

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H3 |
| Tareas del backlog | PAG-H10-AP, PED-H11-AP, CAJ-H04-AP, PED-H12-AP |
| Historias que cubre | CAJ-H01, CAJ-H04, PED-H10, PAG-H10, PED-H11, NOT-H01, DOC-H10, MEN-H02, PED-H12, PAG-H03 |
| Requisitos | RF-PAG-01, RF-PAG-05, RF-PED-02, RF-CAJ-07, RF-NOT-01, RF-CAJ-01, RF-MEN-03, RF-PED-08, RF-PAG-06 |
| Depende de | APP-H02, BE-H14, BE-H15 (T04: BE-H24) |

## Objetivo

La primera pantalla obligatoria del local. Cobra pedidos QR y de vitrina, e invita al cliente a recibir el aviso por WhatsApp.

## Archivos y módulos permitidos

`apps/operacion/src/caja/**`.

## Tareas

- **T01 [IMPL]** Al abrir: elegir la caja del equipo (se recuerda en el dispositivo) y abrir turno con fondo y PIN.
- **T02 [IMPL]** Cola de pedidos QR esperando pago (búsqueda por nombre o número) y cobro en efectivo (recibido y vuelto) o tarjeta, en un acto con PIN.
- **T03 [IMPL]** Pedido de vitrina: botones grandes de productos, hoja de opciones igual a la del menú QR, sección combos, cantidades, nombre opcional, cobrar y enviar a cocina.
- **T04 [IMPL]** Después de cobrar: tarjeta con el QR de WhatsApp del pedido y el texto para el cajero "¿Quieres el aviso en tu WhatsApp? Escanea aquí". Se cierra sola al siguiente cobro y no aparece si el negocio no tiene WhatsApp conectado.
- **T05 [IMPL]** Marcar y desmarcar agotado un producto u opción desde la caja.
- **T06 [IMPL]** Anular un pedido antes de entregarlo: motivo, PIN y estado de la devolución. Si se pagó con tarjeta, recuerda anular la venta en la máquina; si la devolución en línea falla, muestra la alerta.

## Criterios de aceptación

- `CA_T01.1` Sin turno, la pantalla solo ofrece abrirlo.
- `CA_T02.1` Doble toque en Cobrar no genera dos cobros (clave de idempotencia por intento).
- `CA_T03.1` Usable con mouse y teclado o con pantalla táctil.
- `CA_T04.1` El QR se lee desde un celular a 50 cm de la pantalla.
- `CA_T05.1` Lo agotado desaparece de la vitrina al instante.
- `CA_T06.1` Un pedido entregado no ofrece anular.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
