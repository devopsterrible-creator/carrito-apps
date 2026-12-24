import { afterEach, describe, expect, it } from 'vitest';
import {
  COLOR_SOBRE_MARCA_CLARO,
  COLOR_SOBRE_MARCA_OSCURO,
  aplicarColorNegocio,
  restaurarColorNegocio,
} from './marca';

function leerVar(nombre: string): string {
  return document.documentElement.style.getPropertyValue(nombre);
}

describe('aplicarColorNegocio', () => {
  afterEach(() => {
    restaurarColorNegocio();
  });

  it('aplica un color oscuro en :root y elige texto claro para --color-sobre-marca', () => {
    const aplicado = aplicarColorNegocio('#0f172a');

    expect(aplicado).toBe(true);
    expect(leerVar('--color-marca')).toBe('#0f172a');
    expect(leerVar('--color-sobre-marca')).toBe(COLOR_SOBRE_MARCA_CLARO);
  });

  it('aplica un color claro en :root y elige texto oscuro para --color-sobre-marca', () => {
    const aplicado = aplicarColorNegocio('#fde047');

    expect(aplicado).toBe(true);
    expect(leerVar('--color-marca')).toBe('#fde047');
    expect(leerVar('--color-sobre-marca')).toBe(COLOR_SOBRE_MARCA_OSCURO);
  });

  it('normaliza colores hexadecimales cortos, mayúsculas y espacios', () => {
    expect(aplicarColorNegocio('  #FFF  ')).toBe(true);
    expect(leerVar('--color-marca')).toBe('#ffffff');
    expect(leerVar('--color-sobre-marca')).toBe(COLOR_SOBRE_MARCA_OSCURO);

    expect(aplicarColorNegocio(' #000 ')).toBe(true);
    expect(leerVar('--color-marca')).toBe('#000000');
    expect(leerVar('--color-sobre-marca')).toBe(COLOR_SOBRE_MARCA_CLARO);
  });

  it('selecciona contraste legible para un azul de marca estándar', () => {
    expect(aplicarColorNegocio('#1f6feb')).toBe(true);
    expect(leerVar('--color-marca')).toBe('#1f6feb');
    expect(leerVar('--color-sobre-marca')).toBe(COLOR_SOBRE_MARCA_CLARO);
  });

  it('no acepta un segundo parámetro de destino (solo actúa sobre :root)', () => {
    expect(aplicarColorNegocio.length).toBe(1);
  });

  it.each([
    '',
    '   ',
    'azul',
    '#12',
    '#1234',
    '#12345',
    '#gggggg',
    '#123456; color: red',
    'rgb(255, 0, 0)',
    'var(--color-ok)',
  ])('rechaza valor inválido %j sin sobrescribir las variables en :root', (invalido) => {
    expect(aplicarColorNegocio('#1a7f37')).toBe(true);

    expect(aplicarColorNegocio(invalido)).toBe(false);
    expect(leerVar('--color-marca')).toBe('#1a7f37');
    expect(leerVar('--color-sobre-marca')).toBe(COLOR_SOBRE_MARCA_CLARO);
  });

  it('restaurarColorNegocio elimina los overrides de marca en :root', () => {
    aplicarColorNegocio('#facc15');
    expect(leerVar('--color-marca')).toBe('#facc15');
    expect(leerVar('--color-sobre-marca')).toBe(COLOR_SOBRE_MARCA_OSCURO);

    restaurarColorNegocio();
    expect(leerVar('--color-marca')).toBe('');
    expect(leerVar('--color-sobre-marca')).toBe('');
  });
});
