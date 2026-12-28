# Preguntas abiertas

Formato: fecha · spec · pregunta · quién decide · respuesta.

| Fecha | Spec | Pregunta | Decide | Respuesta |
| --- | --- | --- | --- | --- |
| 2026-12-24 | APP-H01 (T04) | `carrito-backend` aún no está publicado en un repositorio accesible desde CI, por lo que el paso de regeneración del cliente (`npm run api:generar` + `git diff --exit-code packages/api-client/src/esquema.d.ts`) quedó comentado en `.github/workflows/ci.yml`. ¿Cómo se obtendrá `openapi/openapi.json` en CI cuando el backend se publique (checkout del repo hermano con token, URL pública o artefacto versionado) para activar la verificación `CA_T04.1`? | Equipo de plataforma | Pendiente |
| 2026-12-25 | APP-H02 / BE-H05 | ¿Cuál será la forma exacta de la respuesta del ingreso cuando falta el segundo factor o su alta (campos, nombre del desafío, URI `otpauth://`)? | Equipo de backend | Pendiente |
| 2026-12-25 | APP-H02 / BE-H05 | ¿De dónde salen `nombre`, `roles` y `nombreNegocio` del perfil, considerando que el token no lleva el nombre? | Equipo de backend | Pendiente |
| 2026-12-25 | APP-H02 / BE-H05 | ¿Los correos arman los enlaces como `/restablecer#token=...` y `/invitacion#token=...` (usando fragmento para que el token no viaje al servidor)? | Equipo de backend | Pendiente |
| 2026-12-25 | APP-H02 / BE-H05 | ¿Cuáles son las reglas de la contraseña (largo mínimo, requisitos de caracteres, bloqueo de claves comunes)? | Equipo de backend | Pendiente |
| 2026-12-25 | APP-H02 / BE-H05 | ¿Qué ocurre si dos pestañas del navegador refrescan la sesión al mismo tiempo con refresco rotativo (ventana de gracia, bloqueo o revocación total)? | Equipo de backend | Pendiente |
| 2026-12-25 | APP-H02 / BE-H06 | ¿De dónde sale la lista de cajas para vincular, considerando que las cajas aparecen recién en BE-H15? | Equipo de backend | Pendiente |
| 2026-12-25 | APP-H02 / BE-H06 | ¿Cómo guarda el navegador la sesión larga del equipo (¿cookie `HttpOnly` propia?) y cómo sabe la app qué local y caja tiene asignados? | Equipo de backend | Pendiente |
| 2026-12-25 | APP-H02 / BE-H06 | ¿El error de bloqueo por PIN incorrecto devuelve la hora exacta (`bloqueadoHasta`) en que termina el bloqueo? | Equipo de backend | Pendiente |
