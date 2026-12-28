import { MARCA_SIMULADO } from '@carrito/ui/auth/simulado';
import {
  ErrorNegocio,
  type EstadoNegocio,
  type NegocioResumen,
  type NuevoNegocio,
  type PaginaNegocios,
  type ServicioNegocios,
} from '../tipos';
import { calcularDigitoVerificador } from '../validaciones';

export { MARCA_SIMULADO };

const TAMANO_PAGINA = 10;
const RUT_DUPLICADO_DEMO = '11111111-1';
const SLUG_DUPLICADO_DEMO = 'ocupado';
const CORREO_EN_USO_DEMO = 'ocupado@ejemplo.cl';

const ESTADOS_DEMO: readonly EstadoNegocio[] = [
  'prueba',
  'activo',
  'atrasado',
  'suspendido',
];

function esperar(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function construirRutValido(base: number): string {
  const cuerpo = String(base);
  const dv = calcularDigitoVerificador(cuerpo);
  return `${cuerpo}-${dv}`;
}

function generarNegociosIniciales(): NegocioResumen[] {
  const lista: NegocioResumen[] = [];
  const baseFechaMs = Date.parse('2026-12-20T15:00:00Z');

  for (let i = 1; i <= 25; i += 1) {
    const estado = ESTADOS_DEMO[(i - 1) % ESTADOS_DEMO.length];
    const fecha = new Date(baseFechaMs - (i - 1) * 24 * 60 * 60 * 1000).toISOString();
    lista.push({
      id: `negocio-demo-${i}`,
      rut: construirRutValido(76_000_000 + i),
      razonSocial: `Razón Social Ejemplo ${i} SpA`,
      nombreFantasia: `Local Demo ${i}`,
      estado,
      creadoEn: fecha,
    });
  }

  return lista;
}

export interface OpcionesServicioNegociosSimulado {
  demoraMs?: number;
}

/**
 * Servicio simulado de negocios exclusivo para desarrollo local.
 * Nunca se importa en builds de producción ni con VITE_API_REAL=1.
 */
export function crearServicioNegociosSimulado(
  opciones: OpcionesServicioNegociosSimulado = {},
): ServicioNegocios {
  const demoraMs = opciones.demoraMs ?? 150;
  const negocios: NegocioResumen[] = generarNegociosIniciales();
  let secuencia = negocios.length;

  return {
    async listar(cursor?: string): Promise<PaginaNegocios> {
      await esperar(demoraMs);
      const inicio = cursor ? Number.parseInt(cursor, 10) : 0;
      const indiceInicio = Number.isNaN(inicio) || inicio < 0 ? 0 : inicio;
      const fin = indiceInicio + TAMANO_PAGINA;
      const elementos = negocios.slice(indiceInicio, fin).map((item) => ({ ...item }));
      const siguiente = fin < negocios.length ? String(fin) : null;
      return { elementos, siguiente };
    },

    async crear(datos: NuevoNegocio): Promise<NegocioResumen> {
      await esperar(demoraMs);

      if (datos.rut.trim().toUpperCase() === RUT_DUPLICADO_DEMO) {
        throw new ErrorNegocio('rut_duplicado');
      }
      if (datos.slugLocal.trim().toLowerCase() === SLUG_DUPLICADO_DEMO) {
        throw new ErrorNegocio('slug_duplicado');
      }
      if (datos.correoAdministrador.trim().toLowerCase() === CORREO_EN_USO_DEMO) {
        throw new ErrorNegocio('correo_en_uso');
      }

      secuencia += 1;
      const creado: NegocioResumen = {
        id: `negocio-creado-${secuencia}`,
        rut: datos.rut,
        razonSocial: datos.razonSocial,
        nombreFantasia: datos.nombreFantasia,
        estado: 'prueba',
        creadoEn: new Date().toISOString(),
      };
      negocios.unshift(creado);
      return { ...creado };
    },
  };
}
