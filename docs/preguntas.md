# Preguntas abiertas

Formato: fecha · spec · pregunta · quién decide · respuesta.

| Fecha | Spec | Pregunta | Decide | Respuesta |
| --- | --- | --- | --- | --- |
| 2026-12-24 | APP-H01 (T04) | `carrito-backend` aún no está publicado en un repositorio accesible desde CI, por lo que el paso de regeneración del cliente (`npm run api:generar` + `git diff --exit-code packages/api-client/src/esquema.d.ts`) quedó comentado en `.github/workflows/ci.yml`. ¿Cómo se obtendrá `openapi/openapi.json` en CI cuando el backend se publique (checkout del repo hermano con token, URL pública o artefacto versionado) para activar la verificación `CA_T04.1`? | Equipo de plataforma | Pendiente |
