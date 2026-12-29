import { describe, expect, it } from 'vitest';
import {
  construirVigencia,
  describirVigencia,
  esVigenciaSiempre,
  fechaVigenciaEnRango,
  formatearFechaVigencia,
  normalizarDiasSemana,
} from './vigencia';

describe('vigencia', () => {
  it('formatea fechas AAAA-MM-DD separando el texto sin usar Date', () => {
    expect(formatearFechaVigencia('2027-01-01')).toBe('01-01-2027');
    expect(formatearFechaVigencia('2026-12-31')).toBe('31-12-2026');
  });

  it('normaliza días de semana en orden lunes a domingo y sin repetir', () => {
    expect(normalizarDiasSemana([7, 3, 1, 3, 0, 8])).toEqual([1, 3, 7]);
    expect(normalizarDiasSemana([])).toEqual([]);
  });

  it('describe null o vacío como Siempre', () => {
    expect(describirVigencia(null)).toBe('Siempre');
    expect(describirVigencia({})).toBe('Siempre');
    expect(
      describirVigencia({ desde: null, hasta: null, diasSemana: [] }),
    ).toBe('Siempre');
    expect(
      describirVigencia({
        desde: null,
        hasta: null,
        diasSemana: [1, 2, 3, 4, 5, 6, 7],
      }),
    ).toBe('Siempre');
  });

  it('describe rangos de días seguidos (3 o más) y listas separadas', () => {
    expect(describirVigencia({ diasSemana: [1, 2, 3, 4, 5] })).toBe(
      'Lunes a viernes',
    );
    expect(describirVigencia({ diasSemana: [7, 3, 1] })).toBe(
      'Lunes, miércoles y domingo',
    );
    expect(describirVigencia({ diasSemana: [6, 7] })).toBe('Sábado y domingo');
    expect(describirVigencia({ diasSemana: [1, 2, 3, 5, 7] })).toBe(
      'Lunes a miércoles, viernes y domingo',
    );
    expect(describirVigencia({ diasSemana: [4] })).toBe('Jueves');
  });

  it('describe solo fechas sin agregar "Todos los días"', () => {
    expect(describirVigencia({ desde: '2027-01-01' })).toBe(
      'Desde el 01-01-2027',
    );
    expect(describirVigencia({ hasta: '2027-01-31' })).toBe(
      'Hasta el 31-01-2027',
    );
    expect(
      describirVigencia({ desde: '2027-01-01', hasta: '2027-01-31' }),
    ).toBe('Del 01-01-2027 al 31-01-2027');
  });

  it('combina días y fechas en una sola frase', () => {
    expect(
      describirVigencia({
        diasSemana: [1, 2, 3, 4, 5],
        hasta: '2027-01-31',
      }),
    ).toBe('Lunes a viernes, hasta el 31-01-2027');
    expect(
      describirVigencia({
        diasSemana: [6, 7],
        desde: '2027-01-01',
        hasta: '2027-01-31',
      }),
    ).toBe('Sábado y domingo, del 01-01-2027 al 31-01-2027');
    expect(
      describirVigencia({
        diasSemana: [1, 3],
        desde: '2027-02-01',
      }),
    ).toBe('Lunes y miércoles, desde el 01-02-2027');
  });

  it('construye la vigencia enviando los 7 días como lista vacía y null si queda vacía', () => {
    expect(
      construirVigencia({
        desde: '',
        hasta: '',
        diasSemana: [1, 2, 3, 4, 5, 6, 7],
      }),
    ).toBeNull();
    expect(
      construirVigencia({
        desde: '2027-01-01',
        hasta: '',
        diasSemana: [1, 2, 3, 4, 5, 6, 7],
      }),
    ).toEqual({
      desde: '2027-01-01',
      hasta: null,
      diasSemana: [],
    });
    expect(
      construirVigencia({
        desde: '',
        hasta: '2027-01-31',
        diasSemana: [5, 1, 3, 1],
      }),
    ).toEqual({
      desde: null,
      hasta: '2027-01-31',
      diasSemana: [1, 3, 5],
    });
  });

  it('valida el rango de años 2020-2099 y muestra "Revisa las fechas." si está fuera', () => {
    expect(fechaVigenciaEnRango('2020-01-01')).toBe(true);
    expect(fechaVigenciaEnRango('2099-12-31')).toBe(true);
    expect(fechaVigenciaEnRango('2019-12-31')).toBe(false);
    expect(fechaVigenciaEnRango('0002-05-10')).toBe(false);
    expect(fechaVigenciaEnRango('2100-01-01')).toBe(false);

    expect(describirVigencia({ desde: '0002-05-10' })).toBe('Revisa las fechas.');
    expect(
      describirVigencia({ diasSemana: [1, 2, 3, 4, 5], hasta: '2100-01-01' }),
    ).toBe('Revisa las fechas.');
  });

  it('detecta cuándo un objeto vigencia equivale a Siempre', () => {
    expect(esVigenciaSiempre(null)).toBe(true);
    expect(esVigenciaSiempre({})).toBe(true);
    expect(esVigenciaSiempre({ desde: null, hasta: null, diasSemana: [] })).toBe(true);
    expect(
      esVigenciaSiempre({
        desde: null,
        hasta: null,
        diasSemana: [1, 2, 3, 4, 5, 6, 7],
      }),
    ).toBe(true);
    expect(esVigenciaSiempre({ desde: '2027-01-01' })).toBe(false);
    expect(esVigenciaSiempre({ diasSemana: [1, 2] })).toBe(false);
  });
});
