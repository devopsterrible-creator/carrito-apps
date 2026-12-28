import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearServicioMenuSimulado } from './simulado';
import { ErrorMenu, type Categoria, type Producto, type ServicioMenu } from './tipos';
import { VistaCarta } from './VistaCarta';

function crearCategoriaPrueba(id: string, nombre: string, visible = true): Categoria {
  return { id, nombre, visible };
}

function crearProductoPrueba(sobreescribir: Partial<Producto> = {}): Producto {
  return {
    id: 'prod-1',
    categoriaId: 'cat-1',
    tipo: 'producto',
    nombre: 'Completo italiano',
    descripcion: 'Palta, tomate y mayo',
    descripcionContenido: null,
    precioClp: 6700,
    fotoUrl: null,
    disponible: true,
    visible: true,
    vigencia: null,
    enVigencia: true,
    gruposIds: [],
    ...sobreescribir,
  };
}

describe('VistaCarta', () => {
  afterEach(() => {
    cleanup();
  });

  it('carga todas las páginas, muestra solo productos (no combos), ayuda y etiquetas Oculto/Agotado', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const servicio = crearServicioMenuSimulado({ demoraMs: 0 });

    try {
      render(
        <VistaCarta
          servicio={servicio}
          onAgregarProducto={vi.fn()}
          onEditarProducto={vi.fn()}
        />,
      );

      expect(screen.getByRole('heading', { level: 1, name: 'Carta' })).toBeTruthy();

      await waitFor(() => {
        expect(screen.getByText('Falla de prueba')).toBeTruthy();
      });

      expect(
        screen.getByText('Oculto no aparece en la carta. Agotado es solo por ahora.'),
      ).toBeTruthy();
      // No muestra combos en esta vista
      expect(screen.queryByText(/Combo Demo/)).toBeNull();
      // Categoría oculta tiene etiqueta Oculta
      expect(screen.getAllByText('Oculta').length).toBeGreaterThan(0);
      // Producto oculto y precio formateado
      expect(screen.getAllByText('Oculto').length).toBeGreaterThan(0);
      expect(screen.getByText('$6.700')).toBeTruthy();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('muestra estado vacío cuando no hay categorías', async () => {
    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByText('Tu carta está vacía. Crea la primera categoría.'),
      ).toBeTruthy();
    });
  });

  it('CA_T04.1: interruptor de un toque revierte si falla y no pisa un estado más nuevo con respuesta atrasada', async () => {
    let rechazarPrimera!: (err: unknown) => void;
    let resolverSegunda!: () => void;

    const cambiarDisponibilidadProducto = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_resolve, reject) => {
            rechazarPrimera = reject;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolverSegunda = resolve;
          }),
      );

    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(async () => ({
        elementos: [crearCategoriaPrueba('cat-1', 'Sándwiches')],
        siguiente: null,
      })),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(async () => ({
        elementos: [crearProductoPrueba()],
        siguiente: null,
      })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto,
      subirFoto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const interruptor = await screen.findByRole('switch', {
      name: 'Disponibilidad de Completo italiano',
    });
    expect(interruptor.getAttribute('aria-checked')).toBe('true');

    // Primer toque: pasa al instante a Agotado (false)
    fireEvent.click(interruptor);
    expect(interruptor.getAttribute('aria-checked')).toBe('false');

    // Segundo toque rápido: pasa al instante a Disponible (true)
    fireEvent.click(interruptor);
    expect(interruptor.getAttribute('aria-checked')).toBe('true');

    // Respuesta atrasada del primer toque falla -> NO debe pisar el segundo estado
    rechazarPrimera(new ErrorMenu('sin_conexion'));
    resolverSegunda();
    await waitFor(() => {
      expect(cambiarDisponibilidadProducto).toHaveBeenCalledTimes(2);
    });
    expect(interruptor.getAttribute('aria-checked')).toBe('true');
  });

  it('al fallar un único cambio de disponibilidad vuelve atrás y avisa cuál producto no cambió', async () => {
    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(async () => ({
        elementos: [crearCategoriaPrueba('cat-1', 'Sándwiches')],
        siguiente: null,
      })),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(async () => ({
        elementos: [crearProductoPrueba()],
        siguiente: null,
      })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(async () => {
        throw new ErrorMenu('sin_conexion');
      }),
      subirFoto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const interruptor = await screen.findByRole('switch', {
      name: 'Disponibilidad de Completo italiano',
    });
    fireEvent.click(interruptor);

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Completo italiano');
    });
    expect(interruptor.getAttribute('aria-checked')).toBe('true');
  });

  it('ordena productos con teclado enviando también ocultos y combos al final y anuncia posición', async () => {
    const ordenarProductos = vi.fn(async () => undefined);
    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(async () => ({
        elementos: [crearCategoriaPrueba('cat-1', 'Clásicos')],
        siguiente: null,
      })),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(async () => ({
        elementos: [
          crearProductoPrueba({ id: 'p-1', nombre: 'Primero' }),
          crearProductoPrueba({ id: 'p-2', nombre: 'Segundo' }),
          crearProductoPrueba({ id: 'p-oculto', nombre: 'Oculto', visible: false }),
          crearProductoPrueba({ id: 'c-1', nombre: 'Combo Uno', tipo: 'combo' }),
        ],
        siguiente: null,
      })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos,
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const agarrePrimero = await screen.findByRole('button', {
      name: /Mover Primero, posición 1 de 3/i,
    });
    fireEvent.keyDown(agarrePrimero, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(ordenarProductos).toHaveBeenCalledWith('cat-1', [
        'p-2',
        'p-1',
        'p-oculto',
        'c-1',
      ]);
      expect(screen.getByText('Primero, posición 2 de 3')).toBeTruthy();
    });
  });

  it('ante orden_desactualizado en categorías recarga y muestra el mensaje esperado', async () => {
    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(async () => ({
        elementos: [
          crearCategoriaPrueba('cat-1', 'Uno'),
          crearCategoriaPrueba('cat-2', 'Dos'),
        ],
        siguiente: null,
      })),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(async () => {
        throw new ErrorMenu('orden_desactualizado');
      }),
      listarProductos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const agarre = await screen.findByRole('button', {
      name: /Mover Uno, posición 1 de 2/i,
    });
    fireEvent.keyDown(agarre, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'La carta cambió mientras la ordenabas. Revisa y vuelve a ordenar.',
      );
    });
    expect(servicio.listarCategorias).toHaveBeenCalledTimes(2);
  });
});
