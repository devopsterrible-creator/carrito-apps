---
name: carrito-apps
description: Reglas de las cuatro apps web de El Carrito (React 19, Vite, Tailwind 4, Preline, tokens compartidos, cliente de API generado).
---
# carrito-apps — reglas de la capa

Mini-monorepo con npm workspaces.

| App | Para quién |
| --- | --- |
| `apps/menu` | Menú QR del cliente final (público, móvil). |
| `apps/operacion` | Caja con despacho y pantalla de cocina, en el PC del local. |
| `apps/admin` | Administración del negocio (dueño). |
| `apps/plataforma` | Backoffice de DAGN: altas, suscripciones, soporte y métricas. |

Specs: `docs/specs/comun/` (base compartida), `docs/specs/menu/`, `docs/specs/operacion/`, `docs/specs/admin/` y `docs/specs/plataforma/`.

Paquetes: `packages/ui-tokens` (tema de Tailwind), `packages/ui` (componentes compartidos), `packages/api-client` (generado desde `../carrito-backend/openapi/openapi.json`; no se edita a mano).

## Stack

React 19 con TypeScript, Vite 8, Tailwind CSS 4 con `@tailwindcss/vite`, componentes de Preline UI (versión gratuita), íconos Lucide, openapi-typescript + openapi-fetch, `@microsoft/signalr`, Vitest.

## Reglas de pantalla

- Además de los archivos que lista cada spec, siempre se pueden tocar `packages/api-client` (generado), `packages/ui` para componentes compartidos, `docs/decisiones/` y `docs/preguntas.md`.
- Colores, tipografías, radios y espacios **solo** desde `packages/ui-tokens`. El color del negocio se inyecta en tiempo de ejecución.
- Toda pantalla cubre carga, vacío y error, en español claro y sin detalles técnicos.
- El rol y el negocio vienen del perfil que entrega la API; nunca de un selector ni de localStorage. El token de acceso vive en memoria y el refresco en cookie `HttpOnly`.
- El cliente valida para ayudar, pero el servidor decide. Nunca se muestra "pagado" sin confirmación del servidor.
- Operación (caja y cocina) se diseña para hora punta: botones grandes, una acción por pantalla, legible a distancia.
- El menú QR es liviano: paquete inicial bajo 150 KB comprimido.
- Sin datos simulados en builds de producción.

## Shell modular (Administración y Plataforma)

Header fijo de ancho completo con buscador, ruta y botones de paneles; columna izquierda de navegación y columna derecha de información (sistema, cuenta, perfil, ayuda, acerca de) que se esconden con botón y empujan el contenido. Tarjetas flotantes y barras de scroll delgadas. Vive en `packages/ui/shell`; referencia visual en `docs/ui/shell-modular.html`.

Preline UI se usa en su versión gratuita, con la atribución "Preline UI" y el enlace a su repositorio en "Acerca de". Sin plantillas de pago.

## Reglas que no se discuten

1. **Nada sin spec.** Cada cambio parte de un archivo en `docs/specs/`. Si la spec es ambigua o contradice otra, detente y escribe la pregunta en `docs/preguntas.md`. No decidas por tu cuenta.
2. **Secuencia SDD + TDD.** Lee la spec → escribe las pruebas `[TEST]` → míralas fallar → implementa `[IMPL]` → todas en verde → PR con el ID de la tarea.
3. **Aislamiento por negocio.** El negocio, el local y los roles salen del token. Nunca del cuerpo ni de la URL. Toda tabla con datos de un negocio lleva `negocio_id` y está en la política `infra.aislamiento_negocio`; toda consulta filtra además por `negocio_id`.
4. **Una sola máquina de estados del pedido:** ESPERANDO_PAGO, EN_COCINA, LISTO, ENTREGADO, ANULADO, EXPIRADO. Solo un pago aprobado lleva a EN_COCINA.
5. **Montos en CLP como enteros.** Nunca flotantes.
6. **Tiempo con zona horaria**, mostrado en America/Santiago.
7. **Parámetros de negocio como datos**, no constantes (minutos de expiración, planes, umbrales).
8. **Sin secretos en el repo.** Solo archivos de ejemplo con nombres de variables.
9. **No edites migraciones ya aplicadas**, no debilites ni desactives pruebas, no agregues dependencias sin registrar la decisión en `docs/decisiones/`.
10. **Autoría:** commits y PR a nombre de una persona del equipo o de DAGN GROUP. Ningún archivo ni mensaje menciona herramientas de inteligencia artificial ni lleva líneas de co-autoría. El CI lo revisa.
11. **Sin nombres de clientes en el código.** La marca de cada negocio es un dato.
12. **UX simple primero:** una acción clara por pantalla, pensada para hora punta.

## Revisión humana obligatoria

Scripts de migración, políticas de autorización, la política de aislamiento y los procedimientos de resolución, la máquina de estados, pagos, cifrado y cualquier cosa que toque datos de más de un negocio.

## Commits y PR

- Mensaje: `<ID-tarea>: <qué cambia>` (ejemplo: `BE-H15-T02: cobro en caja idempotente`).
- El PR enlaza la spec y la tarea del backlog, y marca qué criterios `CA_T##.N` cumple.

## Orden de trabajo

APP-H01 → H1 (APP-H02 a H06, APP-H21) → H2 (APP-H07 a H10) → H3 (APP-H12, APP-H22, APP-H13, APP-H14, APP-H11 sin conexión) → H4 (APP-H15, H16) → H5 (APP-H17) → H6 (APP-H18 a H20) → H7 (OPS-H03, instalación y piloto).

El local necesita **mínimo 2 pantallas**: caja (`apps/operacion` en modo caja) y cocina (segundo monitor, tablet o TV). Administración funciona desde el celular.

## Versión BETA

El producto es la BETA: 100 % operativo, para estudiar el mercado y medir. No incluye nada tributario. La boleta electrónica y la nota de crédito son trabajo futuro de v1.0, descrito en `docs/specs/v1.0/`: **no se implementan en la BETA**. Si una tarea te lleva a algo de boleta o SII, detente y pregunta.
