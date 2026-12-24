import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ_UI_SRC = resolve(import.meta.dirname);
const RUTA_TOKENS_CSS = resolve(RAIZ_UI_SRC, '../../ui-tokens/tokens.css');

function listarArchivosCodigo(dir: string): string[] {
  const resultado: string[] = [];
  for (const entrada of readdirSync(dir)) {
    const ruta = join(dir, entrada);
    const info = statSync(ruta);
    if (info.isDirectory()) {
      resultado.push(...listarArchivosCodigo(ruta));
    } else if (/\.(ts|tsx|css)$/.test(entrada) && !/\.test\.(ts|tsx)$/.test(entrada)) {
      resultado.push(ruta);
    }
  }
  return resultado;
}

const PALETAS_FIJAS =
  '(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\\d{2,3})?|white|black';
const RE_CLASE_COLOR_FIJO = new RegExp(
  `(?:^|[\\s"'\`:])(?:bg|text|border|ring|outline|fill|stroke|from|via|to|divide|placeholder|accent|caret|decoration|shadow)-(?:${PALETAS_FIJAS})(?=$|[\\s"'\`/])`,
);
const RE_HEX = /#[0-9a-fA-F]{3,8}\b/;
const RE_FUNCION_COLOR = /\b(?:rgba?|hsla?|oklch|oklab)\s*\(/i;
const RE_LUCIDE_IMPORT = /import\s+([^;]+?)\s+from\s+['"]lucide-react['"]/g;
const RE_PRELINE_JS = /(?:from\s+['"]preline(?:\/[^'"]*)?['"]|HSStaticMethods)/;

describe('Cumplimiento de tokens, íconos y Preline sin JS en packages/ui', () => {
  it('no contiene colores escritos a mano ni paletas fijas fuera de ui-tokens', () => {
    const archivos = listarArchivosCodigo(RAIZ_UI_SRC);
    const violaciones: string[] = [];

    for (const archivo of archivos) {
      const contenido = readFileSync(archivo, 'utf8');
      if (RE_HEX.test(contenido)) {
        violaciones.push(`${archivo}: contiene color hexadecimal`);
      }
      if (RE_FUNCION_COLOR.test(contenido)) {
        violaciones.push(`${archivo}: contiene función de color literal`);
      }
      if (RE_CLASE_COLOR_FIJO.test(contenido)) {
        violaciones.push(`${archivo}: contiene clase de color fija de Tailwind`);
      }
    }

    expect(violaciones).toEqual([]);
  });

  it('importa íconos de lucide-react uno a uno (sin comodín)', () => {
    const archivos = listarArchivosCodigo(RAIZ_UI_SRC);
    const violaciones: string[] = [];

    for (const archivo of archivos) {
      const contenido = readFileSync(archivo, 'utf8');
      for (const coincidencia of contenido.matchAll(RE_LUCIDE_IMPORT)) {
        const clausula = coincidencia[1].trim();
        if (clausula.includes('*') || !clausula.startsWith('{') || !clausula.endsWith('}')) {
          violaciones.push(`${archivo}: importación inválida de lucide-react -> ${clausula}`);
        }
      }
    }

    expect(violaciones).toEqual([]);
  });

  it('no importa ni inicializa el JavaScript de Preline', () => {
    const archivos = listarArchivosCodigo(RAIZ_UI_SRC);
    const violaciones: string[] = [];

    for (const archivo of archivos) {
      const contenido = readFileSync(archivo, 'utf8');
      if (RE_PRELINE_JS.test(contenido)) {
        violaciones.push(`${archivo}: importa o usa JavaScript de Preline`);
      }
    }

    expect(violaciones).toEqual([]);
  });

  it('tokens.css define la paleta del brief, Inter autoalojada, vidrio y accesibilidad', () => {
    const css = readFileSync(RUTA_TOKENS_CSS, 'utf8');

    const requeridos = [
      '@import "@fontsource-variable/inter";',
      '"Inter Variable"',
      '--color-marca: #c2410c;',
      '--color-marca-clara: #f97316;',
      '--color-marca-oscura: #9a3412;',
      '--color-ok: #15803d;',
      '--color-alerta: #b45309;',
      '--color-error: #b91c1c;',
      '--color-fondo: #fafaf9;',
      '--color-fondo-oscuro: #0c0a09;',
      '--color-superficie-oscuro: #1c1917;',
      '--color-texto: #1c1917;',
      '--color-texto-secundario: #57534e;',
      '--color-texto-secundario-oscuro: #d6d3d1;',
      '--vidrio-opacidad-min: 55%;',
      '--vidrio-opacidad: 62%;',
      '--vidrio-blur: 16px;',
      '--vidrio-saturacion: 180%;',
      '--vidrio-borde: rgba(255, 255, 255, 0.22);',
      'border-color: var(--color-borde);',
      '--color-borde: var(--color-borde-oscuro);',
      'prefers-reduced-transparency: reduce',
      'prefers-contrast: more',
      'prefers-reduced-motion: reduce',
      '.boton-resalte',
      '.superficie-vidrio',
    ];

    for (const token of requeridos) {
      expect(css).toContain(token);
    }

    const bloqueVidrio = /\.superficie-vidrio\s*\{([^}]*)\}/.exec(css);
    expect(bloqueVidrio?.[1]).toContain('border-color: var(--color-borde);');
  });
});
