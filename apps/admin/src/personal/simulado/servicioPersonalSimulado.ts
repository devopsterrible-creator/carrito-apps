import { MARCA_SIMULADO } from '@carrito/ui/auth/simulado';
import {
  ErrorPersonal,
  type CambioPersona,
  type NuevaPersona,
  type PaginaPersonal,
  type Persona,
  type ServicioPersonal,
} from '../tipos';

export { MARCA_SIMULADO };

const TAMANO_PAGINA = 10;
const CORREO_OCUPADO_DEMO = 'ocupado@ejemplo.cl';

function esperar(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function crearPersonasIniciales(): Persona[] {
  return [
    {
      id: 'persona-dueno',
      nombre: 'Dueño Demo',
      correo: 'dueno@ejemplo.cl',
      roles: ['administracion'],
      tienePin: true,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-camila',
      nombre: 'Camila',
      correo: 'camila@ejemplo.cl',
      roles: ['caja'],
      tienePin: true,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-diego',
      nombre: 'Diego',
      correo: null,
      roles: ['cocina'],
      tienePin: true,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-4',
      nombre: 'Valentina',
      correo: 'valentina@ejemplo.cl',
      roles: ['caja', 'despacho'],
      tienePin: false,
      invitacionPendiente: true,
      activo: true,
    },
    {
      id: 'persona-5',
      nombre: 'Matías',
      correo: null,
      roles: ['cocina'],
      tienePin: false,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-6',
      nombre: 'Sofía',
      correo: 'sofia@ejemplo.cl',
      roles: ['despacho'],
      tienePin: true,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-7',
      nombre: 'Nicolás',
      correo: 'nicolas@ejemplo.cl',
      roles: ['caja'],
      tienePin: true,
      invitacionPendiente: true,
      activo: true,
    },
    {
      id: 'persona-8',
      nombre: 'Francisca',
      correo: null,
      roles: ['cocina', 'despacho'],
      tienePin: true,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-9',
      nombre: 'Sebastián',
      correo: 'sebastian@ejemplo.cl',
      roles: ['despacho'],
      tienePin: false,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-10',
      nombre: 'Constanza',
      correo: 'constanza@ejemplo.cl',
      roles: ['caja'],
      tienePin: true,
      invitacionPendiente: false,
      activo: true,
    },
    {
      id: 'persona-11',
      nombre: 'Tomás',
      correo: null,
      roles: ['cocina'],
      tienePin: true,
      invitacionPendiente: false,
      activo: false,
    },
    {
      id: 'persona-12',
      nombre: 'Javiera',
      correo: 'javiera@ejemplo.cl',
      roles: ['caja'],
      tienePin: false,
      invitacionPendiente: false,
      activo: false,
    },
    {
      id: 'persona-13',
      nombre: 'Felipe',
      correo: 'felipe@ejemplo.cl',
      roles: ['despacho'],
      tienePin: true,
      invitacionPendiente: true,
      activo: true,
    },
    {
      id: 'persona-14',
      nombre: 'Isidora',
      correo: null,
      roles: ['caja'],
      tienePin: false,
      invitacionPendiente: false,
      activo: false,
    },
  ];
}

export interface OpcionesServicioPersonalSimulado {
  demoraMs?: number;
}

/**
 * Servicio simulado de personal exclusivo para desarrollo local.
 * Nunca guarda ni devuelve el PIN real ni se incluye en builds de producción.
 */
export function crearServicioPersonalSimulado(
  opciones: OpcionesServicioPersonalSimulado = {},
): ServicioPersonal {
  const demoraMs = opciones.demoraMs ?? 150;
  const personas: Persona[] = crearPersonasIniciales();
  let secuencia = personas.length;

  const correoEnUsoPorOtra = (correo: string, ignorarId?: string) => {
    const normalizado = correo.trim().toLowerCase();
    if (normalizado === CORREO_OCUPADO_DEMO) return true;
    return personas.some(
      (item) =>
        item.id !== ignorarId &&
        item.correo !== null &&
        item.correo.trim().toLowerCase() === normalizado,
    );
  };

  const contarAdminsActivos = (ignorarId?: string) =>
    personas.filter(
      (item) =>
        item.id !== ignorarId &&
        item.activo &&
        item.roles.includes('administracion'),
    ).length;

  return {
    async listar(cursor?: string): Promise<PaginaPersonal> {
      await esperar(demoraMs);
      const inicio = cursor ? Number.parseInt(cursor, 10) : 0;
      const indiceInicio = Number.isNaN(inicio) || inicio < 0 ? 0 : inicio;
      const fin = indiceInicio + TAMANO_PAGINA;
      const elementos = personas.slice(indiceInicio, fin).map((item) => ({
        ...item,
        roles: [...item.roles],
      }));
      const siguiente = fin < personas.length ? String(fin) : null;
      return { elementos, siguiente };
    },

    async crear(datos: NuevaPersona): Promise<Persona> {
      await esperar(demoraMs);
      const correoLimpio = datos.correo?.trim() || null;

      if (datos.roles.includes('administracion') && !correoLimpio) {
        throw new ErrorPersonal('correo_obligatorio');
      }
      if (correoLimpio && correoEnUsoPorOtra(correoLimpio)) {
        throw new ErrorPersonal('correo_en_uso');
      }

      secuencia += 1;
      const creada: Persona = {
        id: `persona-nueva-${secuencia}`,
        nombre: datos.nombre.trim(),
        correo: correoLimpio,
        roles: [...datos.roles],
        tienePin: Boolean(datos.pin),
        invitacionPendiente: Boolean(correoLimpio),
        activo: true,
      };
      personas.unshift(creada);
      return { ...creada, roles: [...creada.roles] };
    },

    async editar(id: string, datos: CambioPersona): Promise<Persona> {
      await esperar(demoraMs);
      const indice = personas.findIndex((item) => item.id === id);
      if (indice === -1) {
        throw new ErrorPersonal('desconocido');
      }

      const actual = personas[indice];
      const correoLimpio = datos.correo?.trim() || null;

      if (datos.roles.includes('administracion') && !correoLimpio) {
        throw new ErrorPersonal('correo_obligatorio');
      }
      if (correoLimpio && correoEnUsoPorOtra(correoLimpio, id)) {
        throw new ErrorPersonal('correo_en_uso');
      }

      const eraAdminActivo = actual.activo && actual.roles.includes('administracion');
      const sigueAdminActivo = datos.activo && datos.roles.includes('administracion');
      if (eraAdminActivo && !sigueAdminActivo && contarAdminsActivos(id) === 0) {
        throw new ErrorPersonal('ultimo_administrador');
      }

      const actualizada: Persona = {
        ...actual,
        nombre: datos.nombre.trim(),
        roles: [...datos.roles],
        activo: datos.activo,
        correo: correoLimpio,
      };
      personas[indice] = actualizada;
      return { ...actualizada, roles: [...actualizada.roles] };
    },

    async cambiarPin(id: string, _pin: string): Promise<void> {
      await esperar(demoraMs);
      const indice = personas.findIndex((item) => item.id === id);
      if (indice === -1) {
        throw new ErrorPersonal('desconocido');
      }
      personas[indice] = { ...personas[indice], tienePin: true };
    },
  };
}
