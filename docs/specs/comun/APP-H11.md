# APP-H11 — Operación: modo sin conexión

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H3 |
| Tareas del backlog | APP-H01-AP, APP-H02-AP |
| Historias que cubre | APP-H01, APP-H02 |
| Requisitos | RF-APP-04, RF-APP-05 |
| Depende de | APP-H12, BE-H27 |

## Objetivo

Si se cae internet, la caja sigue vendiendo en efectivo y tarjeta. La cocina en el mismo computador sigue recibiendo. Al volver, todo se sincroniza sin duplicar.

## Archivos y módulos permitidos

`packages/ui/conexion/**`, `apps/operacion/src/sin-conexion/**`.

## Tareas

- **T01 [IMPL]** Banner fijo "Sin conexión: solo efectivo y tarjeta" en caja, cocina y despacho; se desactivan la cola de pedidos QR, anulaciones y movimientos de caja.
- **T02 [IMPL]** Cola local en IndexedDB: cada venta lleva `clave_cliente` (UUID), número local "S-01, S-02…", hora del dispositivo, ítems con opciones y precios del último menú guardado, medio y la última persona identificada en el equipo (sin conexión no se pide PIN).
- **T03 [IMPL]** Cocina y despacho abiertos en el mismo equipo reciben las ventas por `BroadcastChannel` y sus Listo y Entregado se guardan en la misma cola. Si la cocina es otro equipo, el ticket impreso es el respaldo (se avisa en el banner).
- **T04 [IMPL]** Al reconectar: envía la cola por lotes a BE-H27, reemplaza los números "S-xx" por los definitivos, muestra el resultado y deja visibles los pedidos marcados "revisar".

## Criterios de aceptación

- `CA_T01.1` Nada que no sea efectivo o tarjeta se puede cobrar sin conexión.
- `CA_T02.1` Cerrar y abrir el navegador sin conexión no pierde la cola.
- `CA_T03.1` La reconexión no duplica pedidos ni tarjetas en cocina.
- `CA_T04.1` El modo solo se activa si había un turno abierto antes de caerse.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
