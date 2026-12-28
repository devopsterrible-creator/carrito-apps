import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialogo } from './Dialogo';

function EjemploDialogo({
  puedeCerrar = true,
  onCerrar,
}: {
  puedeCerrar?: boolean;
  onCerrar: () => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const cancelarRef = useRef<HTMLButtonElement | null>(null);

  return (
    <div>
      <button type="button" onClick={() => setAbierto(true)}>
        Abrir diálogo
      </button>
      <Dialogo
        abierto={abierto}
        titulo="Confirmar acción"
        onCerrar={() => {
          onCerrar();
          setAbierto(false);
        }}
        puedeCerrar={puedeCerrar}
        enfocarInicialRef={cancelarRef}
      >
        <p>Contenido del diálogo</p>
        <button
          ref={cancelarRef}
          type="button"
          onClick={() => {
            onCerrar();
            setAbierto(false);
          }}
        >
          Cancelar
        </button>
        <button type="button">Aceptar</button>
      </Dialogo>
    </div>
  );
}

describe('Dialogo', () => {
  afterEach(() => {
    cleanup();
  });

  it('usa role=dialog, enfoca el elemento inicial, cierra con Escape y devuelve foco', () => {
    const onCerrar = vi.fn();
    render(<EjemploDialogo onCerrar={onCerrar} />);

    const disparador = screen.getByRole('button', { name: 'Abrir diálogo' });
    disparador.focus();
    fireEvent.click(disparador);

    const dialogo = screen.getByRole('dialog', { name: 'Confirmar acción' });
    expect(dialogo.getAttribute('aria-modal')).toBe('true');

    const cancelar = screen.getByRole('button', { name: 'Cancelar' });
    const aceptar = screen.getByRole('button', { name: 'Aceptar' });
    expect(document.activeElement).toBe(cancelar);

    // Atrapa foco hacia adelante y atrás
    aceptar.focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(cancelar);

    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(aceptar);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(disparador);
  });

  it('no se cierra con Escape cuando puedeCerrar es false y mantiene foco en el contenedor', () => {
    const onCerrar = vi.fn();
    render(<EjemploDialogo puedeCerrar={false} onCerrar={onCerrar} />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));
    const dialogo = screen.getByRole('dialog');
    expect(document.activeElement).toBe(dialogo);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCerrar).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('si el foco está fuera del diálogo, Tab y Shift+Tab lo devuelven adentro', () => {
    render(<EjemploDialogo onCerrar={vi.fn()} />);

    const disparador = screen.getByRole('button', { name: 'Abrir diálogo' });
    fireEvent.click(disparador);

    const cancelar = screen.getByRole('button', { name: 'Cancelar' });
    const aceptar = screen.getByRole('button', { name: 'Aceptar' });

    // Simula foco escapado al botón detrás del diálogo o a body
    disparador.focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(cancelar);

    disparador.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(aceptar);
  });
});
