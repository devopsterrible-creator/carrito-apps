import type { components } from '@carrito/api-client';

export type Local = components['schemas']['Local'];
export type PaginaLocales = components['schemas']['PaginaOfLocal'];

export type CodigoErrorLocal = 'sin_conexion' | 'desconocido';

export class ErrorLocal extends Error {
  readonly codigo: CodigoErrorLocal;

  constructor(codigo: CodigoErrorLocal, mensaje?: string) {
    super(mensaje ?? codigo);
    this.name = 'ErrorLocal';
    this.codigo = codigo;
  }
}

/**
 * Puerto para leer los locales del negocio desde el contrato `GET /api/v1/locales`.
 */
export interface ServicioLocal {
  listarLocales(cursor?: string): Promise<PaginaLocales>;
}

export const MENSAJES_ERROR_LOCAL: Record<CodigoErrorLocal, string> = {
  sin_conexion:
    'No hay conexión en este momento. Revisa tu internet y vuelve a intentar.',
  desconocido: 'No pudimos cargar los locales. Vuelve a intentar.',
};

export function obtenerMensajeErrorLocal(error: unknown): string {
  if (error instanceof ErrorLocal) {
    return MENSAJES_ERROR_LOCAL[error.codigo];
  }
  return MENSAJES_ERROR_LOCAL.desconocido;
}
