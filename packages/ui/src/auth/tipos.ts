// Formas provisorias hasta cerrar el contrato de BE-H05.

export type CodigoErrorSesion =
  | 'credenciales'
  | 'demasiados_intentos'
  | 'enlace_invalido'
  | 'codigo_invalido'
  | 'sin_conexion'
  | 'desconocido';

export class ErrorSesion extends Error {
  readonly codigo: CodigoErrorSesion;

  constructor(codigo: CodigoErrorSesion, mensaje?: string) {
    super(mensaje ?? codigo);
    this.name = 'ErrorSesion';
    this.codigo = codigo;
  }
}

export interface PerfilUsuario {
  nombre: string;
  esPlataforma: boolean;
  roles: string[];
  nombreNegocio?: string;
}

export interface Sesion {
  tokenAcceso: string;
  /** Fecha y hora de expiración en formato ISO 8601. */
  venceEn: string;
  perfil: PerfilUsuario;
}

export type ResultadoIngreso =
  | { tipo: 'sesion'; sesion: Sesion }
  | { tipo: 'segundo_factor'; desafio: string }
  | { tipo: 'alta_segundo_factor'; desafio: string; uriOtp: string };

export interface ServicioSesion {
  ingresar(correo: string, clave: string): Promise<ResultadoIngreso>;
  verificarSegundoFactor(desafio: string, codigo: string): Promise<Sesion>;
  refrescar(): Promise<Sesion | null>;
  salir(): Promise<void>;
  pedirRecuperacion(correo: string): Promise<void>;
  restablecerClave(token: string, claveNueva: string): Promise<void>;
  aceptarInvitacion(token: string, claveNueva: string): Promise<void>;
}
