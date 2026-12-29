export const COLOR_MARCA_POR_DEFECTO = '#c2410c';
export const COLOR_SOBRE_MARCA_CLARO = '#ffffff';
export const COLOR_SOBRE_MARCA_OSCURO = '#1c1917';

const RE_HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizarHex(color: string): string | null {
  const limpio = color.trim();
  const coincidencia = RE_HEX.exec(limpio);
  if (!coincidencia) return null;

  const crudo = coincidencia[1].toLowerCase();
  if (crudo.length === 3) {
    return `#${crudo[0]}${crudo[0]}${crudo[1]}${crudo[1]}${crudo[2]}${crudo[2]}`;
  }
  return `#${crudo}`;
}

function hexARgb(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function canalLineal(valor: number): number {
  const srgb = valor / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function luminanciaRelativa(hex: string): number {
  const [r, g, b] = hexARgb(hex);
  return 0.2126 * canalLineal(r) + 0.7152 * canalLineal(g) + 0.0722 * canalLineal(b);
}

function ratioContraste(l1: number, l2: number): number {
  const mayor = Math.max(l1, l2);
  const menor = Math.min(l1, l2);
  return (mayor + 0.05) / (menor + 0.05);
}

export function elegirColorSobreMarca(hexMarca: string): string {
  const lumMarca = luminanciaRelativa(hexMarca);
  const contrasteClaro = ratioContraste(lumMarca, luminanciaRelativa(COLOR_SOBRE_MARCA_CLARO));
  const contrasteOscuro = ratioContraste(lumMarca, luminanciaRelativa(COLOR_SOBRE_MARCA_OSCURO));
  return contrasteClaro >= contrasteOscuro ? COLOR_SOBRE_MARCA_CLARO : COLOR_SOBRE_MARCA_OSCURO;
}

/**
 * Actualiza `--color-marca` y `--color-sobre-marca` únicamente en `:root`
 * para que las variantes derivadas con `color-mix()` se recalculen en cascada.
 */
export function aplicarColorNegocio(color: string): boolean {
  if (typeof document === 'undefined') return false;

  const hex = normalizarHex(color);
  if (!hex) return false;

  const raiz = document.documentElement.style;
  raiz.setProperty('--color-marca', hex);
  raiz.setProperty('--color-sobre-marca', elegirColorSobreMarca(hex));
  return true;
}

export function restaurarColorNegocio(): void {
  if (typeof document === 'undefined') return;

  const raiz = document.documentElement.style;
  raiz.removeProperty('--color-marca');
  raiz.removeProperty('--color-sobre-marca');
}
