import { describe, expect, it } from 'vitest';
import {
  calcularDigitoVerificador,
  formatearFechaChile,
  formatearRut,
  normalizarRut,
  sugerirSlugLocal,
  validarCorreo,
  validarRut,
} from './validaciones';

describe('Validaciones de alta de negocio', () => {
  describe('RUT chileno', () => {
    it('calcula correctamente el dígito verificador numérico, 0 y K', () => {
      expect(calcularDigitoVerificador('11111111')).toBe('1');
      expect(calcularDigitoVerificador('76086428')).toBe('5');
      expect(calcularDigitoVerificador('10000000')).toBe('8');
      expect(calcularDigitoVerificador('10000004')).toBe('0');
      expect(calcularDigitoVerificador('10000013')).toBe('K');
    });

    it('valida RUT con o sin puntos y guion, incluyendo K minúscula y mayúscula', () => {
      expect(validarRut('11111111-1')).toBe(true);
      expect(validarRut('11.111.111-1')).toBe(true);
      expect(validarRut('111111111')).toBe(true);
      expect(validarRut('10.000.013-k')).toBe(true);
      expect(validarRut('10000013-K')).toBe(true);
      expect(validarRut('10000013k')).toBe(true);
      expect(validarRut('10.000.004-0')).toBe(true);
      expect(validarRut('76.086.428-5')).toBe(true);
    });

    it('rechaza RUT con dígito verificador inválido, más de 8 dígitos o formato incorrecto', () => {
      expect(validarRut('')).toBe(false);
      expect(validarRut('11111111-2')).toBe(false);
      expect(validarRut('12.345.678-0')).toBe(false);
      expect(validarRut('abc-1')).toBe(false);
      expect(validarRut('00000000-0')).toBe(false);
      expect(validarRut('1')).toBe(false);
      // 9 dígitos antes del verificador, aunque el módulo 11 calce
      expect(validarRut('111111111-8')).toBe(false);
      expect(normalizarRut('111111111-8')).toBeNull();
      // 8 dígitos sí es válido
      expect(validarRut('99.999.999-9')).toBe(true);
    });

    it('normaliza al formato sin puntos y con guion', () => {
      expect(normalizarRut('11.111.111-1')).toBe('11111111-1');
      expect(normalizarRut(' 10.000.000-k ')).toBe('10000000-K');
      expect(normalizarRut('111111111')).toBe('11111111-1');
      expect(normalizarRut('invalido')).toBeNull();
    });

    it('formatea con puntos y guion', () => {
      expect(formatearRut('11111111-1')).toBe('11.111.111-1');
      expect(formatearRut('76086428-5')).toBe('76.086.428-5');
      expect(formatearRut('10000000-k')).toBe('10.000.000-K');
    });
  });

  describe('sugerirSlugLocal', () => {
    it('convierte a minúsculas, quita tildes y ñ, usa guiones y elimina símbolos', () => {
      expect(sugerirSlugLocal('Café Ñuñoa #1!')).toBe('cafe-nunoa-1');
      expect(sugerirSlugLocal('  Local   Providencia & Centro  ')).toBe(
        'local-providencia-centro',
      );
      expect(sugerirSlugLocal('Parrilla Árbol — Patio 2')).toBe('parrilla-arbol-patio-2');
      expect(sugerirSlugLocal('---')).toBe('');
    });
  });

  describe('validarCorreo y formatearFechaChile', () => {
    it('valida correos básicos', () => {
      expect(validarCorreo('persona@ejemplo.cl')).toBe(true);
      expect(validarCorreo('sin-arroba')).toBe(false);
      expect(validarCorreo('a@b')).toBe(false);
    });

    it('formatea fechas en zona horaria America/Santiago', () => {
      // 2026-12-28T01:30:00Z corresponde al 27-12-2026 en America/Santiago (UTC-3)
      const texto = formatearFechaChile('2026-12-28T01:30:00Z');
      expect(texto).toContain('27');
      expect(texto).toContain('12');
      expect(texto).toContain('2026');
    });
  });
});
