import { describe, expect, it } from 'vitest';
import {
  PRECIO_MAXIMO_CLP,
  analizarPrecioClp,
  calcularCursorPrecio,
  formatearPrecioClp,
  leerPrecioClp,
} from './moneda';

describe('Utilidades de moneda CLP', () => {
  it('formatea pesos enteros como $6.700 sin decimales', () => {
    expect(formatearPrecioClp(0)).toBe('$0');
    expect(formatearPrecioClp(950)).toBe('$950');
    expect(formatearPrecioClp(6700)).toBe('$6.700');
    expect(formatearPrecioClp(12500)).toBe('$12.500');
    expect(formatearPrecioClp(1234567)).toBe('$1.234.567');
  });

  it('lee texto con o sin formato y devuelve entero o null', () => {
    expect(leerPrecioClp('')).toBeNull();
    expect(leerPrecioClp('$')).toBeNull();
    expect(leerPrecioClp('abc')).toBeNull();
    expect(leerPrecioClp('-500')).toBeNull();
    expect(leerPrecioClp('0')).toBe(0);
    expect(leerPrecioClp('6700')).toBe(6700);
    expect(leerPrecioClp('$6.700')).toBe(6700);
    expect(leerPrecioClp('$ 6.700')).toBe(6700);
    expect(leerPrecioClp(' 12.500 ')).toBe(12500);
  });

  it('analiza decimales y tope de 99.999.999 sin convertirlos en otro precio', () => {
    expect(PRECIO_MAXIMO_CLP).toBe(99_999_999);
    expect(analizarPrecioClp('6.700,50')).toEqual({ ok: false, motivo: 'decimales' });
    expect(analizarPrecioClp('6700.50')).toEqual({ ok: false, motivo: 'decimales' });
    expect(analizarPrecioClp('100000000')).toEqual({ ok: false, motivo: 'maximo' });
    expect(analizarPrecioClp('99.999.999')).toEqual({ ok: true, valor: 99_999_999 });
    expect(analizarPrecioClp('$ 6.700')).toEqual({ ok: true, valor: 6700 });
  });

  it('mantiene la posición lógica del cursor al formatear mientras se escribe', () => {
    // Escribiendo "1" al inicio antes de "6700" -> "$16.700", cursor tras el "1" (índice 2)
    expect(calcularCursorPrecio('16.700', 1, '$16.700')).toBe(2);
    // Borrando en medio de "$6.700" -> "$600", cursor tras el "6" (índice 2)
    expect(calcularCursorPrecio('$6.00', 2, '$600')).toBe(2);
    // Al final de "$6.700" -> "$6.700"
    expect(calcularCursorPrecio('$6.700', 6, '$6.700')).toBe(6);
  });
});
