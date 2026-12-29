import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CodigoQr } from './CodigoQr';

describe('CodigoQr', () => {
  afterEach(() => {
    cleanup();
  });

  it('dibuja un SVG con texto alternativo y datos para lector de pantalla', () => {
    const { container } = render(
      <CodigoQr
        valor="https://ejemplo.cl/local-centro"
        textoAlternativo="Código QR de la carta de Local Centro"
      />,
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.querySelector('title')?.textContent).toBe(
      'Código QR de la carta de Local Centro',
    );
  });
});
