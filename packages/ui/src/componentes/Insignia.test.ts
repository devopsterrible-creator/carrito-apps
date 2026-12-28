import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const RUTA_TOKENS = resolve(import.meta.dirname, '../../../ui-tokens/tokens.css');
const RUTA_INSIGNIA = resolve(import.meta.dirname, 'Insignia.tsx');

type Rgb = [number, number, number];

function extraerTokensTema(css: string): Map<string, string> {
  const mapa = new Map<string, string>();
  const bloqueTema = /@theme\s*\{([\s\S]*?)\n\}/.exec(css);
  if (!bloqueTema) {
    throw new Error('No se encontró bloque @theme en tokens.css');
  }
  for (const linea of bloqueTema[1].matchAll(/(--color-[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    mapa.set(linea[1], linea[2].trim());
  }
  return mapa;
}

function hexARgb(hex: string): Rgb {
  const limpio = hex.trim().replace('#', '');
  return [
    Number.parseInt(limpio.slice(0, 2), 16),
    Number.parseInt(limpio.slice(2, 4), 16),
    Number.parseInt(limpio.slice(4, 6), 16),
  ];
}

function resolverColor(valor: string, tokens: Map<string, string>, profundidad = 0): Rgb {
  if (profundidad > 10) {
    throw new Error(`Referencia circular resolviendo ${valor}`);
  }
  const limpio = valor.trim();
  if (/^#[0-9a-f]{6}$/i.test(limpio)) {
    return hexARgb(limpio);
  }
  const refVar = /^var\((--color-[a-z0-9-]+)\)$/i.exec(limpio);
  if (refVar) {
    const destino = tokens.get(refVar[1]);
    if (!destino) throw new Error(`Token no encontrado: ${refVar[1]}`);
    return resolverColor(destino, tokens, profundidad + 1);
  }
  const mix = /^color-mix\(\s*in\s+srgb\s*,\s*(.+?)\s+(\d+(?:\.\d+)?)%\s*,\s*(.+)\s*\)$/i.exec(
    limpio,
  );
  if (mix) {
    const colorA = resolverColor(mix[1], tokens, profundidad + 1);
    const peso = Number.parseFloat(mix[2]) / 100;
    const colorB = resolverColor(mix[3], tokens, profundidad + 1);
    return [
      Math.round(colorA[0] * peso + colorB[0] * (1 - peso)),
      Math.round(colorA[1] * peso + colorB[1] * (1 - peso)),
      Math.round(colorA[2] * peso + colorB[2] * (1 - peso)),
    ];
  }
  throw new Error(`Formato de color no soportado en prueba: ${limpio}`);
}

function canalLineal(valor: number): number {
  const srgb = valor / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function luminanciaRelativa([r, g, b]: Rgb): number {
  return 0.2126 * canalLineal(r) + 0.7152 * canalLineal(g) + 0.0722 * canalLineal(b);
}

function contrasteWcag(a: Rgb, b: Rgb): number {
  const l1 = luminanciaRelativa(a);
  const l2 = luminanciaRelativa(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function extraerVariantesInsignia(codigo: string): Array<{
  variante: string;
  fondoToken: string;
  textoToken: string;
}> {
  const bloque = /CLASES_VARIANTE[^=]*=\s*\{([\s\S]*?)\};/.exec(codigo);
  if (!bloque) {
    throw new Error('No se encontró CLASES_VARIANTE en Insignia.tsx');
  }
  const resultado: Array<{ variante: string; fondoToken: string; textoToken: string }> = [];
  for (const linea of bloque[1].matchAll(/(\w+)\s*:\s*'([^']+)'/g)) {
    const variante = linea[1];
    const clases = linea[2];
    const fondo = /\bbg-([a-z0-9-]+)/.exec(clases);
    const texto = /\btext-([a-z0-9-]+)/.exec(clases);
    if (!fondo || !texto) {
      throw new Error(`No se pudieron extraer clases bg/text de ${variante}: ${clases}`);
    }
    resultado.push({
      variante,
      fondoToken: `--color-${fondo[1]}`,
      textoToken: `--color-${texto[1]}`,
    });
  }
  return resultado;
}

describe('Contraste de Insignia en tema claro', () => {
  it('todas las variantes cumplen mínimo WCAG AA (4,5:1)', () => {
    const tokens = extraerTokensTema(readFileSync(RUTA_TOKENS, 'utf8'));
    const variantes = extraerVariantesInsignia(readFileSync(RUTA_INSIGNIA, 'utf8'));

    expect(variantes.length).toBe(5);

    for (const { variante, fondoToken, textoToken } of variantes) {
      const valorFondo = tokens.get(fondoToken);
      const valorTexto = tokens.get(textoToken);
      expect(valorFondo, `Falta ${fondoToken} en tokens.css`).toBeTruthy();
      expect(valorTexto, `Falta ${textoToken} en tokens.css`).toBeTruthy();

      const rgbFondo = resolverColor(valorFondo!, tokens);
      const rgbTexto = resolverColor(valorTexto!, tokens);
      const ratio = contrasteWcag(rgbTexto, rgbFondo);

      expect(
        ratio,
        `Variante "${variante}" (${textoToken} sobre ${fondoToken}) tiene contraste ${ratio.toFixed(2)}:1 (< 4.5:1)`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
