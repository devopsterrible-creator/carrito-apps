import createClient from 'openapi-fetch';
import type { paths } from './esquema';

// Cliente único de la API. Los tipos se generan con `npm run api:generar`; no se editan a mano.
// Las rutas del contrato ya incluyen /api/v1 y la API se sirve desde el mismo origen.
export const api = createClient<paths>({ credentials: 'include' });
