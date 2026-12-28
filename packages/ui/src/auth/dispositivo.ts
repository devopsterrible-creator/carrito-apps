// Formas provisorias hasta cerrar el contrato de BE-H06.

export type AccionSensible =
  | 'abrir_caja'
  | 'cobrar'
  | 'anular'
  | 'mover_plata'
  | 'cerrar_caja';

export const ORDEN_ACCIONES_SENSIBLES: readonly AccionSensible[] = [
  'abrir_caja',
  'cobrar',
  'anular',
  'mover_plata',
  'cerrar_caja',
];

export const TITULOS_ACCION_PIN: Record<AccionSensible, string> = {
  abrir_caja: 'Tu PIN para abrir la caja',
  cobrar: 'Tu PIN para cobrar',
  anular: 'Tu PIN para anular',
  mover_plata: 'Tu PIN para mover plata',
  cerrar_caja: 'Tu PIN para cerrar la caja',
};

export const ETIQUETAS_ACCION_SENSIBLE: Record<AccionSensible, string> = {
  abrir_caja: 'abrir caja',
  cobrar: 'cobrar',
  anular: 'anular',
  mover_plata: 'mover plata',
  cerrar_caja: 'cerrar caja',
};

export const CLAVE_ULTIMA_PERSONA = 'operacion.ultima_persona_id';

export const MENSAJE_SIN_PERMISO_PIN =
  'No tienes permiso para esto. Pide ayuda a alguien de caja o al administrador.';

export const MENSAJE_DISPOSITIVO_REVOCADO =
  'Este equipo fue revocado. Vuelve a vincularlo con una cuenta de administración.';

export type CodigoErrorPin =
  | 'pin_incorrecto'
  | 'bloqueado'
  | 'sin_permiso'
  | 'dispositivo_revocado'
  | 'sin_conexion'
  | 'desconocido';

export class ErrorPin extends Error {
  readonly codigo: CodigoErrorPin;
  /** Hora en formato ISO 8601 en la que termina el bloqueo (cuando `codigo === 'bloqueado'`). */
  readonly bloqueadoHasta?: string;

  constructor(codigo: CodigoErrorPin, mensaje?: string, bloqueadoHasta?: string) {
    super(mensaje ?? codigo);
    this.name = 'ErrorPin';
    this.codigo = codigo;
    this.bloqueadoHasta = bloqueadoHasta;
  }
}

export interface DispositivoVinculado {
  id: string;
  nombreLocal: string;
  nombreCaja: string;
}

export interface CajaDisponible {
  id: string;
  nombreLocal: string;
  nombreCaja: string;
}

export interface PersonaDispositivo {
  id: string;
  nombre: string;
}

export interface ResultadoVerificacionPin {
  tokenAccion: string;
  /** Vigencia del token de acción en formato ISO 8601. */
  venceEn: string;
}

export interface ServicioDispositivo {
  obtenerDispositivo(): Promise<DispositivoVinculado | null>;
  listarCajas(): Promise<CajaDisponible[]>;
  vincular(cajaId: string): Promise<DispositivoVinculado>;
  listarPersonas(): Promise<PersonaDispositivo[]>;
  verificarPin(
    personaId: string,
    pin: string,
    accion: AccionSensible,
  ): Promise<ResultadoVerificacionPin>;
}

export function formatearTiempoRestante(bloqueadoHastaIso?: string): string {
  if (!bloqueadoHastaIso) return 'unos minutos';
  const hastaMs = Date.parse(bloqueadoHastaIso);
  if (Number.isNaN(hastaMs)) return 'unos minutos';
  const restanteMs = Math.max(0, hastaMs - Date.now());
  if (restanteMs === 0) return 'un momento';
  const minutos = Math.ceil(restanteMs / 60_000);
  if (minutos >= 2) return `${minutos} minutos`;
  const segundos = Math.ceil(restanteMs / 1000);
  return segundos > 1 ? `${segundos} segundos` : '1 segundo';
}

export function obtenerMensajeErrorPin(error: unknown): string {
  if (error instanceof ErrorPin) {
    switch (error.codigo) {
      case 'pin_incorrecto':
        return 'PIN incorrecto. Vuelve a intentar.';
      case 'bloqueado':
        return `Persona bloqueada. Intenta nuevamente en ${formatearTiempoRestante(error.bloqueadoHasta)}.`;
      case 'sin_permiso':
        return MENSAJE_SIN_PERMISO_PIN;
      case 'dispositivo_revocado':
        return MENSAJE_DISPOSITIVO_REVOCADO;
      case 'sin_conexion':
        return 'No hay conexión en este momento. Revisa tu internet y vuelve a intentar.';
      default:
        return 'No pudimos verificar tu PIN. Vuelve a intentar.';
    }
  }
  return 'No pudimos verificar tu PIN. Vuelve a intentar.';
}
