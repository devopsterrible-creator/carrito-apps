import type { components } from '@carrito/api-client';
import type { VarianteInsignia } from '@carrito/ui';

export type NuevoNegocio = components['schemas']['NuevoNegocio'];
export type NegocioResumen = components['schemas']['NegocioResumen'];
export type EstadoNegocio = components['schemas']['EstadoNegocio'];
export type PaginaNegocios = components['schemas']['PaginaOfNegocioResumen'];

export type CodigoErrorNegocio =
  | 'rut_invalido'
  | 'rut_duplicado'
  | 'slug_duplicado'
  | 'correo_en_uso'
  | 'sin_conexion'
  | 'desconocido';

export class ErrorNegocio extends Error {
  readonly codigo: CodigoErrorNegocio;

  constructor(codigo: CodigoErrorNegocio, mensaje?: string) {
    super(mensaje ?? codigo);
    this.name = 'ErrorNegocio';
    this.codigo = codigo;
  }
}

/**
 * Puerto para la gestión de negocios en Plataforma.
 * Nota para el adaptador real: `POST /api/v1/plataforma/negocios` exige
 * la cabecera `Idempotency-Key` (UUID por intento).
 */
export interface ServicioNegocios {
  listar(cursor?: string): Promise<PaginaNegocios>;
  crear(datos: NuevoNegocio): Promise<NegocioResumen>;
}

export const ESTADO_NEGOCIO_INFO: Record<
  EstadoNegocio,
  { etiqueta: string; variante: VarianteInsignia }
> = {
  prueba: { etiqueta: 'Prueba', variante: 'marca' },
  activo: { etiqueta: 'Activo', variante: 'ok' },
  atrasado: { etiqueta: 'Atrasado', variante: 'alerta' },
  suspendido: { etiqueta: 'Suspendido', variante: 'error' },
};

export const MENSAJES_ERROR_NEGOCIO: Record<CodigoErrorNegocio, string> = {
  rut_invalido: 'Revisa el RUT: el dígito verificador no calza.',
  rut_duplicado: 'Ya existe un negocio con este RUT.',
  slug_duplicado: 'Esta dirección ya está ocupada. Prueba con otra.',
  correo_en_uso: 'Este correo ya tiene una cuenta.',
  sin_conexion: 'No hay conexión en este momento. Revisa tu internet y vuelve a intentar.',
  desconocido: 'No pudimos completar la acción. Vuelve a intentar.',
};

export function obtenerMensajeErrorNegocio(error: unknown): string {
  if (error instanceof ErrorNegocio) {
    return MENSAJES_ERROR_NEGOCIO[error.codigo];
  }
  return MENSAJES_ERROR_NEGOCIO.desconocido;
}
