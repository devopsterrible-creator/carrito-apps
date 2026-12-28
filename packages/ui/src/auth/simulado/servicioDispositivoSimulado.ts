import {
  ErrorPin,
  type AccionSensible,
  type CajaDisponible,
  type DispositivoVinculado,
  type PersonaDispositivo,
  type ResultadoVerificacionPin,
  type ServicioDispositivo,
} from '../dispositivo';

const CLAVE_DISPOSITIVO_SIMULADO = 'simulado.dispositivo_vinculado';
const MAX_ERRORES_PIN = 5;
const BLOQUEO_MS = 5 * 60 * 1000;
const VIGENCIA_TOKEN_ACCION_MS = 2 * 60 * 1000;

const CAJAS_DEMO: CajaDisponible[] = [
  { id: 'caja-1', nombreLocal: 'Local de prueba', nombreCaja: 'Caja 1' },
  { id: 'caja-2', nombreLocal: 'Local de prueba', nombreCaja: 'Caja 2' },
];

interface PersonaInterna extends PersonaDispositivo {
  pin: string;
  permiteCaja: boolean;
}

const PERSONAS_DEMO: PersonaInterna[] = [
  { id: 'persona-camila', nombre: 'Camila', pin: '1234', permiteCaja: true },
  { id: 'persona-diego', nombre: 'Diego', pin: '2345', permiteCaja: false },
];

export interface OpcionesServicioDispositivoSimulado {
  demoraMs?: number;
}

function esperar(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function leerDispositivoGuardado(): DispositivoVinculado | null {
  try {
    const crudo = window.sessionStorage.getItem(CLAVE_DISPOSITIVO_SIMULADO);
    if (!crudo) return null;
    const dato = JSON.parse(crudo) as Partial<DispositivoVinculado>;
    if (dato.id && dato.nombreLocal && dato.nombreCaja) {
      return {
        id: dato.id,
        nombreLocal: dato.nombreLocal,
        nombreCaja: dato.nombreCaja,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function guardarDispositivo(dispositivo: DispositivoVinculado): void {
  try {
    window.sessionStorage.setItem(CLAVE_DISPOSITIVO_SIMULADO, JSON.stringify(dispositivo));
  } catch {
    // Si sessionStorage no está disponible, se mantiene solo en memoria.
  }
}

interface EstadoPersona {
  erroresSeguidos: number;
  bloqueadoHastaMs: number | null;
}

/**
 * Servicio simulado de dispositivo y PIN exclusivo para desarrollo local.
 * Nunca se importa en builds de producción.
 */
export function crearServicioDispositivoSimulado(
  opciones: OpcionesServicioDispositivoSimulado = {},
): ServicioDispositivo {
  const demoraMs = opciones.demoraMs ?? 150;
  let dispositivoActual: DispositivoVinculado | null = leerDispositivoGuardado();
  const estadosPersona = new Map<string, EstadoPersona>();
  let secuencia = 0;

  const obtenerEstado = (personaId: string): EstadoPersona => {
    let estado = estadosPersona.get(personaId);
    if (!estado) {
      estado = { erroresSeguidos: 0, bloqueadoHastaMs: null };
      estadosPersona.set(personaId, estado);
    }
    return estado;
  };

  return {
    async obtenerDispositivo(): Promise<DispositivoVinculado | null> {
      await esperar(demoraMs);
      return dispositivoActual;
    },

    async listarCajas(): Promise<CajaDisponible[]> {
      await esperar(demoraMs);
      return CAJAS_DEMO.map((caja) => ({ ...caja }));
    },

    async vincular(cajaId: string): Promise<DispositivoVinculado> {
      await esperar(demoraMs);
      const caja = CAJAS_DEMO.find((item) => item.id === cajaId);
      if (!caja) {
        throw new ErrorPin('desconocido', 'Caja no encontrada.');
      }
      secuencia += 1;
      const dispositivo: DispositivoVinculado = {
        id: `disp-simulado-${secuencia}`,
        nombreLocal: caja.nombreLocal,
        nombreCaja: caja.nombreCaja,
      };
      dispositivoActual = dispositivo;
      guardarDispositivo(dispositivo);
      return dispositivo;
    },

    async listarPersonas(): Promise<PersonaDispositivo[]> {
      await esperar(demoraMs);
      return PERSONAS_DEMO.map(({ id, nombre }) => ({ id, nombre }));
    },

    async verificarPin(
      personaId: string,
      pin: string,
      _accion: AccionSensible,
    ): Promise<ResultadoVerificacionPin> {
      await esperar(demoraMs);
      const persona = PERSONAS_DEMO.find((item) => item.id === personaId);
      if (!persona) {
        throw new ErrorPin('pin_incorrecto');
      }

      const ahora = Date.now();
      const estado = obtenerEstado(personaId);

      if (estado.bloqueadoHastaMs !== null) {
        if (ahora < estado.bloqueadoHastaMs) {
          throw new ErrorPin(
            'bloqueado',
            undefined,
            new Date(estado.bloqueadoHastaMs).toISOString(),
          );
        }
        estado.bloqueadoHastaMs = null;
        estado.erroresSeguidos = 0;
      }

      if (pin !== persona.pin) {
        estado.erroresSeguidos += 1;
        if (estado.erroresSeguidos >= MAX_ERRORES_PIN) {
          estado.bloqueadoHastaMs = ahora + BLOQUEO_MS;
          throw new ErrorPin(
            'bloqueado',
            undefined,
            new Date(estado.bloqueadoHastaMs).toISOString(),
          );
        }
        throw new ErrorPin('pin_incorrecto');
      }

      estado.erroresSeguidos = 0;
      estado.bloqueadoHastaMs = null;

      if (!persona.permiteCaja) {
        throw new ErrorPin('sin_permiso');
      }

      secuencia += 1;
      return {
        tokenAccion: `accion-simulada-${secuencia}-${ahora}`,
        venceEn: new Date(ahora + VIGENCIA_TOKEN_ACCION_MS).toISOString(),
      };
    },
  };
}
