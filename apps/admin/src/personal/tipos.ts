import type { components } from '@carrito/api-client';

export type Persona = components['schemas']['Persona'];
export type NuevaPersona = components['schemas']['NuevaPersona'];
export type CambioPersona = components['schemas']['CambioPersona'];
export type RolNegocio = components['schemas']['RolNegocio'];
export type PaginaPersonal = components['schemas']['PaginaOfPersona'];
export type NuevoPin = components['schemas']['NuevoPin'];

export const ORDEN_ROLES: readonly RolNegocio[] = [
  'administracion',
  'caja',
  'cocina',
  'despacho',
];

export const ETIQUETAS_ROL: Record<RolNegocio, string> = {
  administracion: 'Administración',
  caja: 'Caja',
  cocina: 'Cocina',
  despacho: 'Despacho',
};

export type CodigoErrorPersonal =
  | 'correo_obligatorio'
  | 'correo_en_uso'
  | 'ultimo_administrador'
  | 'sin_conexion'
  | 'desconocido';

export class ErrorPersonal extends Error {
  readonly codigo: CodigoErrorPersonal;

  constructor(codigo: CodigoErrorPersonal, mensaje?: string) {
    super(mensaje ?? codigo);
    this.name = 'ErrorPersonal';
    this.codigo = codigo;
  }
}

/**
 * Puerto para la gestión de personal en Administración.
 * La regla del último administrador siempre la decide el servidor.
 */
export interface ServicioPersonal {
  listar(cursor?: string): Promise<PaginaPersonal>;
  crear(datos: NuevaPersona): Promise<Persona>;
  editar(id: string, datos: CambioPersona): Promise<Persona>;
  cambiarPin(id: string, pin: string): Promise<void>;
}

export const MENSAJES_ERROR_PERSONAL: Record<CodigoErrorPersonal, string> = {
  correo_obligatorio: 'El rol Administración necesita un correo.',
  correo_en_uso: 'Este correo ya tiene una cuenta.',
  ultimo_administrador: 'Debe quedar al menos una persona con el rol Administración.',
  sin_conexion: 'No hay conexión en este momento. Revisa tu internet y vuelve a intentar.',
  desconocido: 'No pudimos completar la acción. Vuelve a intentar.',
};

export function obtenerMensajeErrorPersonal(error: unknown): string {
  if (error instanceof ErrorPersonal) {
    return MENSAJES_ERROR_PERSONAL[error.codigo];
  }
  return MENSAJES_ERROR_PERSONAL.desconocido;
}

export function validarPinCuatroDigitos(pin: string): boolean {
  return /^[0-9]{4}$/.test(pin);
}
