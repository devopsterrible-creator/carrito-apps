# 02 — Tipografía Inter autoalojada (`@fontsource-variable/inter`)

## Contexto

El brief de marca ([Brief-marca.md](../ui/Brief-marca.md), sección 6 y 10) define **Inter** como tipografía por defecto de todo el producto. La política de seguridad del contenido (CSP) no permite cargar fuentes desde servidores de terceros.

## Opciones consideradas

1. **`@fontsource-variable/inter`**: fuente variable oficial empaquetada por Fontsource bajo licencia SIL Open Font License (OFL), autoalojada junto con los assets de Vite sin peticiones externas. Un solo archivo variable cubre todos los pesos necesarios (400–700).
2. **`@fontsource/inter` (pesos estáticos separados)**: genera múltiples archivos por peso y aumenta la configuración y mantenimiento frente a la variante variable.
3. **Descargar manualmente archivos `.woff2` al repo**: difícil de actualizar y auditar licencias/checksums.

## Decisión

Agregar `@fontsource-variable/inter` como dependencia para autoalojar Inter dentro del bundle de cada app, referenciada desde `packages/ui-tokens/tokens.css` como tipografía por defecto (`--font-sans`).

## Consecuencias

- Ninguna app realiza peticiones externas para cargar tipografías, cumpliendo la CSP.
- Los archivos `.woff2` se sirven desde el mismo origen con el build de Vite y licencia SIL OFL.
- Queda pendiente para la futura tarea de personalización agregar Atkinson Hyperlegible como opción de accesibilidad.
