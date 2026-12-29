import { MARCA_SIMULADO } from '@carrito/ui/auth/simulado';
import { COLOR_MARCA_POR_DEFECTO } from '@carrito/ui-tokens';
import {
  type Local,
  type PaginaLocales,
  type ServicioLocal,
} from '../tipos';

export { MARCA_SIMULADO };

const COLOR_NORTE = `${String.fromCharCode(35)}0f766e`;
const LOGO_NORTE_DATA_URL =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="%230f766e"/><circle cx="60" cy="60" r="30" fill="%23ffffff"/><circle cx="60" cy="60" r="14" fill="%230f766e"/></svg>';

function esperar(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function crearLocalesIniciales(): Local[] {
  return [
    {
      id: 'local-1',
      nombre: 'Local Centro',
      direccion: 'Calle Demo 123',
      urlCarta: 'https://ejemplo.cl/local-centro',
      logoUrl: null,
      colorMarca: COLOR_MARCA_POR_DEFECTO,
      expiraPagoMin: 15,
      whatsappActivo: false,
    },
    {
      id: 'local-2',
      nombre: 'Local Norte',
      direccion: 'Avenida Demo 456',
      urlCarta: 'https://ejemplo.cl/local-norte',
      logoUrl: LOGO_NORTE_DATA_URL,
      colorMarca: COLOR_NORTE,
      expiraPagoMin: 15,
      whatsappActivo: true,
    },
  ];
}

export interface OpcionesServicioLocalSimulado {
  demoraMs?: number;
}

/**
 * Servicio simulado de locales exclusivo para desarrollo local.
 * Nunca se importa en builds de producción ni con VITE_API_REAL=1.
 */
export function crearServicioLocalSimulado(
  opciones: OpcionesServicioLocalSimulado = {},
): ServicioLocal {
  const demoraMs = opciones.demoraMs ?? 120;
  const locales = crearLocalesIniciales();

  return {
    async listarLocales(_cursor?: string): Promise<PaginaLocales> {
      await esperar(demoraMs);
      return {
        elementos: locales.map((local) => ({ ...local })),
        siguiente: null,
      };
    },
  };
}
