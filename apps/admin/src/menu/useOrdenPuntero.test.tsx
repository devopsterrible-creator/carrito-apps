import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOrdenPuntero } from './useOrdenPuntero';

interface ItemDemo {
  id: string;
  nombre: string;
}

const INICIALES: ItemDemo[] = [
  { id: 'a', nombre: 'Uno' },
  { id: 'b', nombre: 'Dos' },
  { id: 'c', nombre: 'Tres' },
];

function ArnesArrastre({
  onConfirmar,
}: {
  onConfirmar: (ids: string[]) => void;
}) {
  const [items, setItems] = useState<ItemDemo[]>(INICIALES);
  const orden = useOrdenPuntero({
    items,
    onReordenarLocal: setItems,
    onConfirmarOrden: onConfirmar,
    onAnunciar: vi.fn(),
  });

  return (
    <ul>
      {items.map((item, idx) => (
        <li
          key={item.id}
          ref={(el) => {
            orden.registrarFila(item.id)(el);
            if (el) {
              Object.defineProperty(el, 'getBoundingClientRect', {
                configurable: true,
                value: () => ({
                  top: idx * 50,
                  bottom: (idx + 1) * 50,
                  height: 50,
                  left: 0,
                  right: 200,
                  width: 200,
                  x: 0,
                  y: idx * 50,
                  toJSON: () => ({}),
                }),
              });
            }
          }}
          data-orden={item.id}
        >
          <button
            ref={orden.registrarBoton(item.id)}
            type="button"
            aria-label={`Mover ${item.nombre}`}
            {...orden.obtenerPropsAgarre(idx)}
          >
            Agarre
          </button>
          <span>{item.nombre}</span>
        </li>
      ))}
    </ul>
  );
}

describe('useOrdenPuntero', () => {
  afterEach(() => {
    cleanup();
  });

  it('arrastra varias posiciones con eventos en window fuera del botón y deja foco en el agarre', () => {
    const onConfirmar = vi.fn();
    render(<ArnesArrastre onConfirmar={onConfirmar} />);

    const agarreUno = screen.getByRole('button', { name: 'Mover Uno' });

    fireEvent.pointerDown(agarreUno, { pointerId: 1, button: 0, clientY: 25 });
    // Eventos disparados en window (simulando puntero fuera del botón)
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 85 }));
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 140 }));
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientY: 140 }));

    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(onConfirmar).toHaveBeenCalledWith(['b', 'c', 'a']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mover Uno' }));
  });

  it('pointercancel vuelve al orden inicial y no guarda', () => {
    const onConfirmar = vi.fn();
    const { container } = render(<ArnesArrastre onConfirmar={onConfirmar} />);

    const agarreUno = screen.getByRole('button', { name: 'Mover Uno' });
    fireEvent.pointerDown(agarreUno, { pointerId: 7, button: 0, clientY: 25 });
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientY: 140 }));
    window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, clientY: 140 }));

    expect(onConfirmar).not.toHaveBeenCalled();
    const idsFinales = Array.from(container.querySelectorAll('li')).map((li) =>
      li.getAttribute('data-orden'),
    );
    expect(idsFinales).toEqual(['a', 'b', 'c']);
  });
});
