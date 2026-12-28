import { describe, expect, it } from 'vitest';
import { calcularDimensionesFoto, validarTipoFoto } from './foto';

describe('Utilidades de foto de producto', () => {
  it('acepta solo jpg, png y webp', () => {
    expect(validarTipoFoto('image/jpeg')).toBe(true);
    expect(validarTipoFoto('image/png')).toBe(true);
    expect(validarTipoFoto('image/webp')).toBe(true);
    expect(validarTipoFoto('image/gif')).toBe(false);
    expect(validarTipoFoto('application/pdf')).toBe(false);
    expect(validarTipoFoto('')).toBe(false);
  });

  it('reduce el lado mayor a 1200 px sin agrandar imágenes pequeñas', () => {
    expect(calcularDimensionesFoto(800, 600)).toEqual({ ancho: 800, alto: 600 });
    expect(calcularDimensionesFoto(1200, 900)).toEqual({ ancho: 1200, alto: 900 });
    expect(calcularDimensionesFoto(2400, 1200)).toEqual({ ancho: 1200, alto: 600 });
    expect(calcularDimensionesFoto(1500, 3000)).toEqual({ ancho: 600, alto: 1200 });
  });
});
