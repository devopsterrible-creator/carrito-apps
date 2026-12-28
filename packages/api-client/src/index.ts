import createClient, { type Client } from 'openapi-fetch';
import type { paths } from './esquema';

export type { paths };
/** Tipo del cliente, para poder inyectar uno propio (por ejemplo, en pruebas). */
export type ClienteApi = Client<paths>;

// Cliente único de la API. Los tipos se generan con `npm run api:generar`; no se editan a mano.
// Las rutas del contrato ya incluyen /api/v1 y la API se sirve desde el mismo origen.
export const api = createClient<paths>({ credentials: 'include' });
