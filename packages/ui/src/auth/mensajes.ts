import { ErrorSesion, type CodigoErrorSesion } from './tipos';

export const MENSAJE_RECUPERACION_ENVIADA =
  'Si el correo está registrado, te enviamos un enlace. Dura 30 minutos.';

export const MENSAJE_SERVICIO_NO_DISPONIBLE =
  'El servicio no está disponible por ahora.';

export const MENSAJE_SIN_ACCESO = 'Esta cuenta no tiene acceso aquí.';

export const MENSAJE_SESION_VENCIDA =
  'Tu sesión venció. Vuelve a ingresar para continuar.';

export const MENSAJE_CLAVE_RESTABLECIDA =
  'Listo. Se cerraron las demás sesiones. Ingresa con tu nueva contraseña.';

const MENSAJES_ERROR: Record<CodigoErrorSesion, string> = {
  credenciales: 'Correo o contraseña incorrectos.',
  demasiados_intentos: 'Demasiados intentos. Espera un minuto y vuelve a probar.',
  enlace_invalido: 'Este enlace venció o ya fue usado.',
  codigo_invalido: 'Código incorrecto. Revisa tu aplicación autenticadora y vuelve a intentar.',
  sin_conexion: 'No hay conexión en este momento. Revisa tu internet y vuelve a intentar.',
  desconocido: 'No pudimos completar la acción. Vuelve a intentar.',
};

export function obtenerCodigoError(error: unknown): CodigoErrorSesion {
  if (error instanceof ErrorSesion) {
    return error.codigo;
  }
  return 'desconocido';
}

export function obtenerMensajeError(error: unknown): string {
  return MENSAJES_ERROR[obtenerCodigoError(error)];
}

export function obtenerIniciales(nombre: string): string {
  const partes = nombre
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (partes.length === 0) return '';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}
