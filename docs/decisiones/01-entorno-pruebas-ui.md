# 01 — Entorno de pruebas de UI (`happy-dom` y `@testing-library/react`)

## Contexto

El repositorio ya incluye `vitest` para ejecutar pruebas, pero no contaba con un entorno DOM ni utilidades para renderizar e interactuar con componentes React 19 (tokens dinámicos en `:root`, componentes base y el shell modular).

## Opciones consideradas

1. **`happy-dom` + `@testing-library/react`**: entorno DOM liviano y rápido compatible con Vitest 5 y React 19, con APIs estándar (`document`, `style.setProperty`, eventos, roles ARIA).
2. **`jsdom` + `@testing-library/react`**: más pesado y lento en arranque; no aporta ventajas concretas frente a `happy-dom` para estas pruebas.
3. **Solo pruebas en navegador real**: mayor costo de configuración y lentitud para TDD en cada cambio de componente.

## Decisión

Agregar `happy-dom` y `@testing-library/react` como `devDependencies` en la raíz del monorepo y configurar `vitest.config.ts` con `environment: 'happy-dom'`.

## Consecuencias

- Las pruebas unitarias y de componentes corren con `npm test` de forma rápida y determinista.
- `happy-dom` no calcula layout real ni reglas CSS de posicionamiento/desborde; los criterios visuales como el reacomodo sin superposición del shell (`CA_T05.1`) y las esquinas con scroll se verifican además mediante revisión visual en escritorio, tablet y celular.
