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
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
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
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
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

    // Respuesta del primer toque falla -> como hay un segundo toque pendiente, se envía luego sin pisar el estado
    rechazarPrimera(new ErrorMenu('sin_conexion'));
    await waitFor(() => {
      expect(cambiarDisponibilidadProducto).toHaveBeenCalledTimes(2);
    });
    resolverSegunda();
    await waitFor(() => {
      expect(interruptor.getAttribute('aria-checked')).toBe('true');
    });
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
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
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
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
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
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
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

  it('serializa toques rápidos de agotado: correcta luego fallida y fallida luego correcta', async () => {
    let enVuelo = 0;
    let maxEnVuelo = 0;
    const pendientes: Array<{
      disponible: boolean;
      resolve: () => void;
      reject: (e: unknown) => void;
    }> = [];

    const cambiarDisponibilidadProducto = vi.fn(
      (_id: string, disponible: boolean) =>
        new Promise<void>((resolve, reject) => {
          enVuelo += 1;
          maxEnVuelo = Math.max(maxEnVuelo, enVuelo);
          pendientes.push({
            disponible,
            resolve: () => {
              enVuelo -= 1;
              resolve();
            },
            reject: (e) => {
              enVuelo -= 1;
              reject(e);
            },
          });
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
        elementos: [crearProductoPrueba({ disponible: true })],
        siguiente: null,
      })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto,
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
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

    // Caso A: correcta (false) y luego fallida (true) -> debe volver a false (último confirmado)
    fireEvent.click(interruptor); // pide false
    fireEvent.click(interruptor); // pide true (queda pendiente, no paralelo)
    expect(cambiarDisponibilidadProducto).toHaveBeenCalledTimes(1);

    pendientes[0].resolve(); // false queda confirmado en servidor
    await waitFor(() => {
      expect(cambiarDisponibilidadProducto).toHaveBeenCalledTimes(2);
    });
    expect(maxEnVuelo).toBe(1);

    pendientes[1].reject(new ErrorMenu('sin_conexion')); // true falla -> revierte a false
    await waitFor(() => {
      expect(interruptor.getAttribute('aria-checked')).toBe('false');
      expect(screen.getByRole('alert').textContent).toContain('Completo italiano');
    });

    // Caso B: fallida (true) y luego correcta (false) -> queda false
    fireEvent.click(interruptor); // pide true
    fireEvent.click(interruptor); // pide false
    expect(cambiarDisponibilidadProducto).toHaveBeenCalledTimes(3);

    pendientes[2].reject(new ErrorMenu('sin_conexion'));
    await waitFor(() => {
      expect(cambiarDisponibilidadProducto).toHaveBeenCalledTimes(4);
    });
    pendientes[3].resolve();
    await waitFor(() => {
      expect(interruptor.getAttribute('aria-checked')).toBe('false');
      expect(maxEnVuelo).toBe(1);
    });
  });

  it('al cambiar de categoría con orden en curso guarda ambas y no pisa la lista visible con orden_desactualizado', async () => {
    let rechazarOrdenA!: (e: unknown) => void;
    const ordenarProductos = vi.fn((catId: string) => {
      if (catId === 'cat-a') {
        return new Promise<void>((_resolve, reject) => {
          rechazarOrdenA = reject;
        });
      }
      return Promise.resolve();
    });

    const prodA1 = crearProductoPrueba({ id: 'a1', categoriaId: 'cat-a', nombre: 'Prod A1' });
    const prodA2 = crearProductoPrueba({ id: 'a2', categoriaId: 'cat-a', nombre: 'Prod A2' });
    const prodB1 = crearProductoPrueba({ id: 'b1', categoriaId: 'cat-b', nombre: 'Prod B1' });
    const prodB2 = crearProductoPrueba({ id: 'b2', categoriaId: 'cat-b', nombre: 'Prod B2' });

    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(async () => ({
        elementos: [
          crearCategoriaPrueba('cat-a', 'Cat A'),
          crearCategoriaPrueba('cat-b', 'Cat B'),
        ],
        siguiente: null,
      })),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(async ({ categoriaId } = {}) => ({
        elementos: categoriaId === 'cat-a' ? [prodA1, prodA2] : [prodB1, prodB2],
        siguiente: null,
      })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos,
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const agarreA = await screen.findByRole('button', {
      name: /Mover Prod A1, posición 1 de 2/i,
    });
    fireEvent.keyDown(agarreA, { key: 'ArrowDown' });

    // Cambia a categoría B y ordena también B antes de que termine A
    fireEvent.click(screen.getByRole('button', { name: 'Cat B' }));
    const agarreB = await screen.findByRole('button', {
      name: /Mover Prod B1, posición 1 de 2/i,
    });
    fireEvent.keyDown(agarreB, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(ordenarProductos).toHaveBeenCalledWith('cat-a', ['a2', 'a1']);
      expect(ordenarProductos).toHaveBeenCalledWith('cat-b', ['b2', 'b1']);
    });

    // Ahora A responde orden_desactualizado -> avisa, pero NO reemplaza los productos de B
    rechazarOrdenA(new ErrorMenu('orden_desactualizado'));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'La carta cambió mientras la ordenabas. Revisa y vuelve a ordenar.',
      );
    });
    expect(screen.getByText('Prod B1')).toBeTruthy();
    expect(screen.queryByText('Prod A1')).toBeNull();
  });

  it('enfoca el título h1 Carta cuando se solicita tras volver de guardar un producto', async () => {
    const servicio = crearServicioMenuSimulado({ demoraMs: 0 });
    render(
      <VistaCarta
        servicio={servicio}
        claveFocoTitulo={1}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const h1 = await screen.findByRole('heading', { level: 1, name: 'Carta' });
    await waitFor(() => {
      expect(document.activeElement).toBe(h1);
    });
  });

  it('al revertir orden por error no deshace un cambio de disponibilidad hecho mientras tanto', async () => {
    let rechazarOrden!: (e: unknown) => void;
    const ordenarProductos = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rechazarOrden = reject;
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
        elementos: [
          crearProductoPrueba({ id: 'p-1', nombre: 'Primero', disponible: true }),
          crearProductoPrueba({ id: 'p-2', nombre: 'Segundo', disponible: true }),
        ],
        siguiente: null,
      })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos,
      cambiarDisponibilidadProducto: vi.fn(async () => undefined),
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const agarrePrimero = await screen.findByRole('button', {
      name: /Mover Primero, posición 1 de 2/i,
    });
    fireEvent.keyDown(agarrePrimero, { key: 'ArrowDown' });

    // Mientras ordena, marca "Primero" como Agotado
    const switchPrimero = screen.getByRole('switch', { name: 'Disponibilidad de Primero' });
    fireEvent.click(switchPrimero);
    await waitFor(() => {
      expect(switchPrimero.getAttribute('aria-checked')).toBe('false');
    });

    // El orden falla -> revierte el orden pero NO revierte disponibilidad
    rechazarOrden(new ErrorMenu('sin_conexion'));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    expect(switchPrimero.getAttribute('aria-checked')).toBe('false');
  });

  it('corta nombres largos sin espacios con wrap-anywhere y contenedor min-w-0', async () => {
    const nombreLargo = 'ProductoSuperLargoSinEspaciosParaProbarCelular360px'.repeat(2);
    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(async () => ({
        elementos: [crearCategoriaPrueba('cat-1', 'Sándwiches')],
        siguiente: null,
      })),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(async () => ({
        elementos: [crearProductoPrueba({ nombre: nombreLargo })],
        siguiente: null,
      })),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(),
      guardarGruposDeProducto: vi.fn(),
    };

    render(
      <VistaCarta
        servicio={servicio}
        onAgregarProducto={vi.fn()}
        onEditarProducto={vi.fn()}
      />,
    );

    const texto = await screen.findByText(nombreLargo);
    expect(texto.className).toContain('wrap-anywhere');
    expect(texto.className).toContain('min-w-0');
    expect(texto.parentElement?.className).toContain('min-w-0');
  });
});
