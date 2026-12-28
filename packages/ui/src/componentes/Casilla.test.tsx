import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Casilla } from './Casilla';

describe('Casilla', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra etiqueta accesible, área táctil de 48 px y dispara onChange', () => {
    const onChange = vi.fn();
    render(
      <Casilla
        etiqueta="Administración"
        checked={false}
        onChange={onChange}
      />,
    );

    const input = screen.getByRole('checkbox', { name: 'Administración' });
    expect(input).toBeTruthy();
    const label = input.closest('label');
    expect(label?.className).toContain('min-h-12');

    fireEvent.click(input);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
