import type { Vigencia } from './tipos';

export const FECHA_VIGENCIA_MIN = '2020-01-01';
export const FECHA_VIGENCIA_MAX = '2099-12-31';

export function fechaVigenciaEnRango(fecha: string): boolean {
  const limpia = fecha.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpia)) return false;
  return limpia >= FECHA_VIGENCIA_MIN && limpia <= FECHA_VIGENCIA_MAX;
}

export function esVigenciaSiempre(
  vigencia: Vigencia | null | undefined,
): boolean {
  if (!vigencia) return true;
  const d = vigencia.desde?.trim() || null;
  const h = vigencia.hasta?.trim() || null;
  const dias = normalizarDiasSemana(vigencia.diasSemana ?? []);
  return !d && !h && (dias.length === 0 || dias.length === 7);
}

export const DIAS_SEMANA_ORDENADOS = [
  { valor: 1, nombre: 'Lunes' },
  { valor: 2, nombre: 'Martes' },
  { valor: 3, nombre: 'Miércoles' },
  { valor: 4, nombre: 'Jueves' },
  { valor: 5, nombre: 'Viernes' },
  { valor: 6, nombre: 'Sábado' },
  { valor: 7, nombre: 'Domingo' },
] as const;

const NOMBRES_DIA_MIN: Record<number, string> = {
  1: 'lunes',
  2: 'martes',
  3: 'miércoles',
  4: 'jueves',
  5: 'viernes',
  6: 'sábado',
  7: 'domingo',
};

function capitalizar(texto: string): string {
  if (!texto) return texto;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Formatea una fecha `AAAA-MM-DD` a `DD-MM-AAAA` separando el texto,
 * sin usar `new Date`, para no correrla de día por zona horaria.
 */
export function formatearFechaVigencia(fecha: string): string {
  const partes = fecha.trim().split('-');
  if (partes.length !== 3) return fecha;
  const [anio, mes, dia] = partes;
  return `${dia}-${mes}-${anio}`;
}

export function normalizarDiasSemana(dias: readonly number[]): number[] {
  const validos = new Set<number>();
  for (const dia of dias) {
    if (Number.isInteger(dia) && dia >= 1 && dia <= 7) {
      validos.add(dia);
    }
  }
  return Array.from(validos).sort((a, b) => a - b);
}

function unirConY(partes: string[]): string {
  if (partes.length <= 1) return partes[0] ?? '';
  if (partes.length === 2) return `${partes[0]} y ${partes[1]}`;
  return `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;
}

function describirDias(dias: number[]): string | null {
  if (dias.length === 0 || dias.length === 7) return null;

  const fragmentos: string[] = [];
  let i = 0;
  while (i < dias.length) {
    let fin = i;
    while (fin + 1 < dias.length && dias[fin + 1] === dias[fin] + 1) {
      fin += 1;
    }
    const largo = fin - i + 1;
    if (largo >= 3) {
      fragmentos.push(
        `${NOMBRES_DIA_MIN[dias[i]]} a ${NOMBRES_DIA_MIN[dias[fin]]}`,
      );
    } else {
      for (let k = i; k <= fin; k += 1) {
        fragmentos.push(NOMBRES_DIA_MIN[dias[k]]);
      }
    }
    i = fin + 1;
  }

  return unirConY(fragmentos);
}

function describirFechas(desde: string | null, hasta: string | null): string | null {
  const d = desde?.trim() || null;
  const h = hasta?.trim() || null;
  if (d && h) {
    return `del ${formatearFechaVigencia(d)} al ${formatearFechaVigencia(h)}`;
  }
  if (d) {
    return `desde el ${formatearFechaVigencia(d)}`;
  }
  if (h) {
    return `hasta el ${formatearFechaVigencia(h)}`;
  }
  return null;
}

export function describirVigencia(vigencia: Vigencia | null | undefined): string {
  if (!vigencia) return 'Siempre';
  const desde = vigencia.desde?.trim() || null;
  const hasta = vigencia.hasta?.trim() || null;
  if ((desde && !fechaVigenciaEnRango(desde)) || (hasta && !fechaVigenciaEnRango(hasta))) {
    return 'Revisa las fechas.';
  }
  const dias = normalizarDiasSemana(vigencia.diasSemana ?? []);
  const textoDias = describirDias(dias);
  const textoFechas = describirFechas(desde, hasta);

  if (!textoDias && !textoFechas) return 'Siempre';
  if (textoDias && textoFechas) {
    return capitalizar(`${textoDias}, ${textoFechas}`);
  }
  return capitalizar(textoDias ?? textoFechas!);
}

export interface EntradaVigencia {
  desde: string;
  hasta: string;
  diasSemana: number[];
}

/**
 * Construye el payload `Vigencia` del contrato:
 * los 7 días marcados se envían como lista vacía, y si tampoco hay fechas devuelve `null`.
 */
export function construirVigencia({
  desde,
  hasta,
  diasSemana,
}: EntradaVigencia): Vigencia | null {
  const d = desde.trim() || null;
  const h = hasta.trim() || null;
  const normalizados = normalizarDiasSemana(diasSemana);
  const dias = normalizados.length === 7 ? [] : normalizados;

  if (!d && !h && dias.length === 0) {
    return null;
  }

  return {
    desde: d,
    hasta: h,
    diasSemana: dias,
  };
}
