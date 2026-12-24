# APP-H19 — Plataforma: métricas de uso y resultados

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H6 |
| Tareas del backlog | MET-H10-AP, MET-H11-AP, MET-H13-AP, MET-H15-AP |
| Historias que cubre | MET-H10, MET-H11, MET-H12, MET-H13, MET-H15 |
| Requisitos | RF-MET-01 a RF-MET-05, RF-MET-07 |
| Depende de | APP-H03, BE-H21 |

## Objetivo

El tablero de DAGN para saber quién usa el producto, qué resultados obtiene y qué aprendemos de la BETA.

## Archivos y módulos permitidos

`apps/plataforma/src/metricas/**`.

## Tareas

- **T01 [IMPL]** Panel de uso: negocios y locales activos, usuarios activos 7/30 días por rol, pedidos por día, adopción QR y en línea, alertas de abandono.
- **T02 [IMPL]** Resultados por negocio contra la línea base y contra el primer mes; formulario de línea base.
- **T03 [IMPL]** Embudo QR por local y día.
- **T04 [IMPL]** Pestaña BETA: adopción de WhatsApp por canal (QR en línea, QR en caja, vitrina), tiempo listo → entregado con y sin WhatsApp, ventas sin conexión, devoluciones, expirados y locales sobre el 80 % del plan gratis (candidatos a suscripción).

## Criterios de aceptación

- `CA_T01.1` Las alertas de abandono aparecen arriba.
- `CA_T02.1` Cada métrica muestra su definición al pasar el puntero.
- `CA_T03.1` Conversión entre pasos en porcentaje.
- `CA_T04.1` Ningún gráfico muestra teléfonos ni nombres de clientes.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.

## Reglas comunes

Reglas comunes en `SKILL.md`: solo tokens de UI, cliente de API generado, estados de carga/vacío/error, sin datos simulados, español claro.
