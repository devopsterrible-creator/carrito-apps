# APP-H01 — Mini-monorepo, tokens de UI, shell modular y cliente de API

| Campo | Valor |
| --- | --- |
| Repo | `carrito-apps` |
| Hito | H0 |
| Tareas del backlog | APP-T01 |
| Historias que cubre | APP-H40 |
| Requisitos | RF-APP-01, RNF-API-01, RNF-USA-01 |
| Depende de | BE-H02 |

## Objetivo

Cuatro apps (menu, operacion, admin, plataforma) con React 19, TypeScript, Vite y Tailwind CSS 4, componentes de Preline UI adaptados a tokens compartidos, el shell modular para Administración y Plataforma, y un cliente de API generado del contrato.

## Archivos y módulos permitidos

`package.json`, `apps/*/`, `packages/ui-tokens/**`, `packages/api-client/**`, `packages/ui/**`, `docs/ui/`.

## Tareas

- **T01 [IMPL]** Workspaces de npm; cada app arranca con `npm run dev -w apps/<app>`.
- **T02 [IMPL]** `packages/api-client`: tipos con openapi-typescript y cliente con openapi-fetch desde `../carrito-backend/openapi/openapi.json`; script `npm run api:generar`.
- **T03 [IMPL]** `packages/ui-tokens`: colores, tipografía, radios y espacios como tema de Tailwind (`@theme`); el color del negocio se inyecta en tiempo de ejecución. Componentes de la versión gratuita de Preline UI adaptados a esos tokens, con la atribución "Preline UI" y el enlace a su repositorio en "Acerca de". Íconos Lucide importados uno a uno.
- **T04 [TEST]** CI regenera el cliente y falla si hay diferencias sin confirmar; búsqueda de colores escritos a mano fuera de los tokens.
- **T05 [IMPL]** Shell modular en `packages/ui/shell`, para Administración y Plataforma: header fijo de ancho completo con buscador, ruta y botones de paneles; columna izquierda de navegación y columna derecha de información (sistema, cuenta, perfil, ayuda, acerca de) que se esconden con botón y empujan el contenido; tarjetas flotantes y barras de scroll delgadas. Referencia visual: `docs/ui/shell-modular.html`.
- **T06 [IMPL]** Política de contenido (CSP) sin scripts en línea en las cuatro apps.

## Criterios de aceptación

- `CA_T01.1` Las cuatro apps compilan.
- `CA_T02.1` Ninguna app escribe llamadas `fetch` a mano contra la API.
- `CA_T03.1` El color del negocio cambia el botón principal sin recompilar.
- `CA_T04.1` CI falla si el cliente está desactualizado.
- `CA_T05.1` Abrir o cerrar un panel reacomoda el contenido sin taparlo.
- `CA_T06.1` Ninguna app necesita scripts en línea para funcionar.

## Fuera de alcance

Todo lo que no esté en los criterios. Si falta algo para cumplirlos, detente y registra la pregunta en `docs/preguntas.md`.
