import { describe, expect, it } from 'vitest';
import { validarCorreo } from './validaciones';

describe('validarCorreo compartido', () => {
  it('acepta correos válidos', () => {
    expect(validarCorreo('persona@ejemplo.cl')).toBe(true);
    expect(validarCorreo('  admin@local.cl  ')).toBe(true);
  });

  it('rechaza correos inválidos', () => {
    expect(validarCorreo('')).toBe(false);
    expect(validarCorreo('sin-arroba')).toBe(false);
    expect(validarCorreo('a@b')).toBe(false);
    expect(validarCorreo('con espacio@ejemplo.cl')).toBe(false);
  });
});
