# carrito-apps

Apps web de El Carrito (nombre provisorio). Producto de DAGN GROUP.

## Requisitos

Node.js 22 o superior. Para generar el cliente de la API, el repo `carrito-backend` al lado de este.

## Levantar en local

```bash
npm install
npm run api:generar          # tipos desde ../carrito-backend/openapi/openapi.json
npm run dev -w apps/menu     # o operacion, admin, plataforma
npm run typecheck && npm run build
```

Cada app usa su puerto (5173 a 5176) y envía `/api` y `/hubs` a la API en `http://localhost:5080`.

Los componentes usan la versión gratuita de [Preline UI](https://github.com/htmlstreamofficial/preline) sobre Tailwind CSS.

Antes de programar, lee `SKILL.md` y la spec de la tarea en `docs/specs/`.
