import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Interruptor } from './Interruptor';

describe('Interruptor', () => {
  afterEach(() => {
    cleanup();
  });

  it('expone role="switch", aria-checked, texto visible y tamaño táctil de 48 px', () => {
    const onCambiar = vi.fn();
    const { rerender } = render(
      <Interruptor
        encendido
        nombreAccesible="Disponibilidad de Completo italiano"
        etiquetaEncendido="Disponible"
        etiquetaApagado="Agotado"
        onCambiar={onCambiar}
      />,
    );

    const switchBtn = screen.getByRole('switch', {
      name: 'Disponibilidad de Completo italiano',
    });
    expect(switchBtn.getAttribute('aria-checked')).toBe('true');
    expect(switchBtn.textContent).toContain('Disponible');
    expect(switchBtn.className).toContain('min-h-12');

    fireEvent.click(switchBtn);
    expect(onCambiar).toHaveBeenCalledWith(false);

    rerender(
      <Interruptor
        encendido={false}
        nombreAccesible="Disponibilidad de Completo italiano"
        etiquetaEncendido="Disponible"
        etiquetaApagado="Agotado"
        onCambiar={onCambiar}
      />,
    );

    expect(switchBtn.getAttribute('aria-checked')).toBe('false');
    expect(switchBtn.textContent).toContain('Agotado');
  });
});
