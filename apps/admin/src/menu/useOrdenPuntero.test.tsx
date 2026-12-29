import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect, useState } from 'react';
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
    // Eventos disparados en window (simulando puntero fuera del botón) con pintado entre movimientos
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 85 }));
    });
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientY: 140 }));
    });
    act(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientY: 140 }));
    });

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

  it('múltiples movimientos antes de pintar (hacia arriba y abajo) solo mueven el elemento arrastrado y anuncian la posición real', () => {
    const onConfirmar = vi.fn();
    const onAnunciar = vi.fn();
    const listaLarga: ItemDemo[] = Array.from({ length: 12 }, (_, i) => ({
      id: `p${i + 1}`,
      nombre: `Producto Clásico ${i + 1}`,
    }));

    let listaActual = [...listaLarga];
    const onReordenarLocal = vi.fn((nuevos: ItemDemo[]) => {
      listaActual = nuevos;
    });

    function ArnesSinPintadoInmediato({ items }: { items: ItemDemo[] }) {
      const orden = useOrdenPuntero({
        items,
        onReordenarLocal,
        onConfirmarOrden: onConfirmar,
        onAnunciar,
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

    // 1. Arrastre hacia arriba: Producto Clásico 12 desde último lugar al borde superior
    const { rerender } = render(<ArnesSinPintadoInmediato items={listaLarga} />);
    const agarreUltimo = screen.getByRole('button', { name: 'Mover Producto Clásico 12' });

    fireEvent.pointerDown(agarreUltimo, { pointerId: 2, button: 0, clientY: 575 });
    // Primer movimiento: p12 sube a posición ~8
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientY: 360 }));
    // React pinta una copia atrasada de la misma lista inicial (con los mismos IDs en el orden viejo)
    rerender(<ArnesSinPintadoInmediato items={[...listaLarga]} />);
    // Segundo movimiento hacia el borde superior mientras React aún no pintó el paso anterior
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientY: 10 }));
    // Luego React pinta la lista más reciente
    rerender(<ArnesSinPintadoInmediato items={listaActual} />);
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, clientY: 10 }));

    expect(onConfirmar).toHaveBeenCalledTimes(1);
    const ordenArriba = onConfirmar.mock.calls[0][0] as string[];
    const restoEsperado = Array.from({ length: 11 }, (_, i) => `p${i + 1}`);
    // SOLO p12 cambió de lugar; p1..p11 conservan su orden entre sí
    expect(ordenArriba.filter((id) => id !== 'p12')).toEqual(restoEsperado);
    const posP12 = ordenArriba.indexOf('p12') + 1;
    expect(onAnunciar).toHaveBeenCalledWith(`Producto Clásico 12, posición ${posP12} de 12`);

    // 2. Arrastre hacia abajo: p1 al final con render intermedio atrasado
    onConfirmar.mockClear();
    onAnunciar.mockClear();
    rerender(<ArnesSinPintadoInmediato items={listaLarga} />);
    const agarrePrimero = screen.getByRole('button', { name: 'Mover Producto Clásico 1' });

    fireEvent.pointerDown(agarrePrimero, { pointerId: 3, button: 0, clientY: 25 });
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 3, clientY: 240 }));
    rerender(<ArnesSinPintadoInmediato items={[...listaLarga]} />);
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 3, clientY: 590 }));
    rerender(<ArnesSinPintadoInmediato items={listaActual} />);
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, clientY: 590 }));

    expect(onConfirmar).toHaveBeenCalledTimes(1);
    const ordenAbajo = onConfirmar.mock.calls[0][0] as string[];
    const restoAbajo = Array.from({ length: 11 }, (_, i) => `p${i + 2}`);
    expect(ordenAbajo.filter((id) => id !== 'p1')).toEqual(restoAbajo);
    const posP1 = ordenAbajo.indexOf('p1') + 1;
    expect(onAnunciar).toHaveBeenCalledWith(`Producto Clásico 1, posición ${posP1} de 12`);
  });

  it('si la lista cambia desde afuera durante el arrastre, cancela sin guardar', () => {
    const onConfirmar = vi.fn();
    const onReordenarLocal = vi.fn();

    function ArnesControlado({ items }: { items: ItemDemo[] }) {
      const orden = useOrdenPuntero({
        items,
        onReordenarLocal,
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
            >
              <button
                ref={orden.registrarBoton(item.id)}
                type="button"
                aria-label={`Mover ${item.nombre}`}
                {...orden.obtenerPropsAgarre(idx)}
              >
                Agarre
              </button>
            </li>
          ))}
        </ul>
      );
    }

    const { rerender } = render(<ArnesControlado items={INICIALES} />);
    const agarreUno = screen.getByRole('button', { name: 'Mover Uno' });

    fireEvent.pointerDown(agarreUno, { pointerId: 9, button: 0, clientY: 25 });
    window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 9, clientY: 140 }));

    // Recarga externa con otra lista (otro elemento o cambio de categoría)
    rerender(
      <ArnesControlado
        items={[
          { id: 'x', nombre: 'Otro 1' },
          { id: 'y', nombre: 'Otro 2' },
        ]}
      />,
    );

    // Soltar después no debe guardar nada
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, clientY: 140 }));
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it('usa el orden recién cargado en un useLayoutEffect posterior al hook', () => {
    const onConfirmar = vi.fn();
    let cargar!: (lista: ItemDemo[]) => void;

    function ArnesCargaInmediata() {
      const [items, setItems] = useState<ItemDemo[]>([]);
      cargar = setItems;
      const orden = useOrdenPuntero({
        items,
        onReordenarLocal: setItems,
        onConfirmarOrden: onConfirmar,
        onAnunciar: vi.fn(),
      });

      useLayoutEffect(() => {
        if (items.length === 2) {
          const boton = document.querySelector<HTMLButtonElement>(
            'button[aria-label="Mover Uno"]',
          );
          if (boton) {
            fireEvent.keyDown(boton, { key: 'ArrowDown' });
          }
        }
      }, [items]);

      return (
        <ul>
          {items.map((item, idx) => (
            <li key={item.id} ref={orden.registrarFila(item.id)}>
              <button
                ref={orden.registrarBoton(item.id)}
                type="button"
                aria-label={`Mover ${item.nombre}`}
                {...orden.obtenerPropsAgarre(idx)}
              >
                Agarre
              </button>
            </li>
          ))}
        </ul>
      );
    }

    render(<ArnesCargaInmediata />);
    act(() => {
      cargar([
        { id: 'a', nombre: 'Uno' },
        { id: 'b', nombre: 'Dos' },
      ]);
    });

    expect(onConfirmar).toHaveBeenCalledTimes(1);
    expect(onConfirmar).toHaveBeenCalledWith(['b', 'a']);
  });
});
