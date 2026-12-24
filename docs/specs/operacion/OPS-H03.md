# OPS-H03 — Instalación en el local y piloto

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H7 |
| Tareas del backlog | OPS-T04, OPS-T05, QA-T01, MET-H12-OP |
| Historias que cubre | MET-H12 |
| Requisitos | RNF-OPE-02, RNF-USA-01, RNF-QA-01, RF-APP-02 |
| Depende de | APP-H22, APP-H20, OPS-H02 |

## Objetivo

Instalar el primer local en un día y comprobar el flujo completo con pedidos reales.

## Archivos y módulos permitidos

`docs/guias/**`, `pruebas/**`.

## Tareas

- **T01 [DOC]** `docs/guias/instalacion.md`: mínimo 2 pantallas (caja y cocina), Chrome en modo quiosco, impresión silenciosa si hay impresora, vincular equipos, cargar la carta, conectar Mercado Pago y WhatsApp.
- **T02 [DOC]** Capacitación de una página por rol: caja, cocina, despacho y administración.
- **T03 [TEST]** Flujo de punta a punta automatizado con Playwright: QR, pago (doble de la pasarela), cocina, listo, entregado, comprobante y cierre que cuadra.
- **T04 [OPS]** Antes de instalar, tomar la línea base del negocio y registrarla en Plataforma.
- **T05 [OPS]** Un día de prueba con pedidos reales, incluido un corte de internet de 10 minutos y una devolución.

## Criterios de aceptación

- `CA_T01.1` Una persona que no conoce el sistema instala un local solo con la guía.
- `CA_T02.1` Cada página se entiende sin explicación.
- `CA_T03.1` La prueba corre en CI.
- `CA_T04.1` La línea base queda guardada antes del primer pedido.
- `CA_T05.1` La caja cuadra al final del día y no queda ningún pedido sin resolver.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
