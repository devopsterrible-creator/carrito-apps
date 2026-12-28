import { LARGO_MINIMO_CLAVE } from '../mensajes';
import { ErrorSesion, type ResultadoIngreso, type ServicioSesion, type Sesion } from '../tipos';

export const MARCA_SIMULADO = 'servicio-simulado-solo-desarrollo';

const CLAVE_DEMO = 'prueba123';
const CODIGO_2FA_VALIDO = '123456';
const TOKEN_ENLACE_VALIDO = 'valido';
const MAX_FALLOS_POR_MINUTO = 6;
const VENTANA_FALLOS_MS = 60_000;
const VIGENCIA_SESION_MS = 15 * 60 * 1000;
const URI_OTP_ALTA_DEMO =
  'otpauth://totp/Brassa:nuevo@ejemplo.cl?secret=JBSWY3DPEHPK3PXP&issuer=Brassa';

export interface OpcionesServicioSimulado {
  demoraMs?: number;
}

type DesafioGuardado = {
  sesion: Sesion;
};

function esperar(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function construirSesion(
  perfil: Sesion['perfil'],
  contador: number,
): Sesion {
  return {
    tokenAcceso: `simulado-${contador}-${Date.now()}`,
    venceEn: new Date(Date.now() + VIGENCIA_SESION_MS).toISOString(),
    perfil,
  };
}

/**
 * Servicio simulado exclusivo para desarrollo local.
 * Nunca se importa en builds de producción.
 */
export function crearServicioSesionSimulado(
  opciones: OpcionesServicioSimulado = {},
): ServicioSesion {
  const demoraMs = opciones.demoraMs ?? 150;
  const fallosRecientes: number[] = [];
  const desafiosPendientes = new Map<string, DesafioGuardado>();
  let sesionActual: Sesion | null = null;
  let secuencia = 0;

  const limpiarFallosAntiguos = (ahora: number) => {
    while (fallosRecientes.length > 0 && ahora - fallosRecientes[0] >= VENTANA_FALLOS_MS) {
      fallosRecientes.shift();
    }
  };

  const registrarFalloYVerificarLimite = () => {
    const ahora = Date.now();
    limpiarFallosAntiguos(ahora);
    fallosRecientes.push(ahora);
    if (fallosRecientes.length >= MAX_FALLOS_POR_MINUTO) {
      throw new ErrorSesion('demasiados_intentos');
    }
  };

  const verificarLimitePrevio = () => {
    limpiarFallosAntiguos(Date.now());
    if (fallosRecientes.length >= MAX_FALLOS_POR_MINUTO) {
      throw new ErrorSesion('demasiados_intentos');
    }
  };

  const siguienteId = () => {
    secuencia += 1;
    return secuencia;
  };

  return {
    async ingresar(correo: string, clave: string): Promise<ResultadoIngreso> {
      await esperar(demoraMs);
      verificarLimitePrevio();

      const correoNormalizado = correo.trim().toLowerCase();
      if (clave !== CLAVE_DEMO) {
        registrarFalloYVerificarLimite();
        throw new ErrorSesion('credenciales');
      }

      if (correoNormalizado === 'dueno@ejemplo.cl') {
        fallosRecientes.length = 0;
        const sesion = construirSesion(
          {
            nombre: 'Dueño Demo',
            esPlataforma: false,
            roles: ['administracion'],
            nombreNegocio: 'Local de prueba',
          },
          siguienteId(),
        );
        sesionActual = sesion;
        return { tipo: 'sesion', sesion };
      }

      if (correoNormalizado === 'dagn@ejemplo.cl') {
        fallosRecientes.length = 0;
        const desafio = `desafio-2fa-${siguienteId()}`;
        desafiosPendientes.set(desafio, {
          sesion: construirSesion(
            {
              nombre: 'Operador DAGN',
              esPlataforma: true,
              roles: ['plataforma'],
            },
            siguienteId(),
          ),
        });
        return { tipo: 'segundo_factor', desafio };
      }

      if (correoNormalizado === 'nuevo@ejemplo.cl') {
        fallosRecientes.length = 0;
        const desafio = `desafio-alta-${siguienteId()}`;
        desafiosPendientes.set(desafio, {
          sesion: construirSesion(
            {
              nombre: 'Alta Plataforma',
              esPlataforma: true,
              roles: ['plataforma'],
            },
            siguienteId(),
          ),
        });
        return {
          tipo: 'alta_segundo_factor',
          desafio,
          uriOtp: URI_OTP_ALTA_DEMO,
        };
      }

      registrarFalloYVerificarLimite();
      throw new ErrorSesion('credenciales');
    },

    async verificarSegundoFactor(desafio: string, codigo: string): Promise<Sesion> {
      await esperar(demoraMs);
      verificarLimitePrevio();

      const pendiente = desafiosPendientes.get(desafio);
      if (!pendiente || codigo.trim() !== CODIGO_2FA_VALIDO) {
        registrarFalloYVerificarLimite();
        throw new ErrorSesion('codigo_invalido');
      }

      fallosRecientes.length = 0;
      desafiosPendientes.delete(desafio);
      const sesion = construirSesion(pendiente.sesion.perfil, siguienteId());
      sesionActual = sesion;
      return sesion;
    },

    async refrescar(): Promise<Sesion | null> {
      await esperar(demoraMs);
      if (!sesionActual) return null;
      sesionActual = construirSesion(sesionActual.perfil, siguienteId());
      return sesionActual;
    },

    async salir(): Promise<void> {
      await esperar(demoraMs);
      sesionActual = null;
    },

    async pedirRecuperacion(_correo: string): Promise<void> {
      await esperar(demoraMs);
    },

    async restablecerClave(token: string, claveNueva: string): Promise<void> {
      await esperar(demoraMs);
      if (token.trim() !== TOKEN_ENLACE_VALIDO) {
        throw new ErrorSesion('enlace_invalido');
      }
      if (claveNueva.length < LARGO_MINIMO_CLAVE) {
        throw new ErrorSesion('clave_debil');
      }
      sesionActual = null;
    },

    async aceptarInvitacion(token: string, _nombre: string, claveNueva: string): Promise<void> {
      await esperar(demoraMs);
      if (token.trim() !== TOKEN_ENLACE_VALIDO) {
        throw new ErrorSesion('enlace_invalido');
      }
      if (claveNueva.length < LARGO_MINIMO_CLAVE) {
        throw new ErrorSesion('clave_debil');
      }
    },
  };
}
