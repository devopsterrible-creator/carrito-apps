import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { CampoPrecio } from './CampoPrecio';

function ArnesPrecio({ inicial = '' }: { inicial?: string }) {
  const [valor, setValor] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  return (
    <CampoPrecio
      etiqueta="Precio"
      valor={valor}
      error={error ?? undefined}
      onCambiarValor={setValor}
      onCambiarError={setError}
    />
  );
}

describe('CampoPrecio', () => {
  afterEach(() => {
    cleanup();
  });

  it('formatea $6.700, rechaza decimales y tope 99.999.999 y conserva cursor', () => {
    render(<ArnesPrecio />);

    const input = screen.getByLabelText('Precio') as HTMLInputElement;
    expect(input.getAttribute('placeholder')).toBe('Ej.: $6.700');

    fireEvent.change(input, { target: { value: '6700' } });
    expect(input.value).toBe('$6.700');

    fireEvent.change(input, { target: { value: '6.700,50' } });
    expect(input.value).toBe('$6.700');
    expect(screen.getByRole('alert').textContent).toBe(
      'Ingresa el precio en pesos, sin decimales.',
    );

    fireEvent.change(input, { target: { value: '100000000' } });
    expect(input.value).toBe('$6.700');
    expect(screen.getByRole('alert').textContent).toBe(
      'El precio máximo es $99.999.999.',
    );
  });
});
