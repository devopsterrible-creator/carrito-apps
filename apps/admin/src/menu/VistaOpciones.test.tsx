import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearServicioMenuSimulado } from './simulado';
import { ErrorMenu, type GrupoOpciones, type ServicioMenu } from './tipos';
import { VistaOpciones } from './VistaOpciones';

describe('VistaOpciones', () => {
  afterEach(() => {
    cleanup();
  });

  it('recorre todas las páginas, muestra reglas, precios extra y sin consola de errores', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const servicio = crearServicioMenuSimulado({ demoraMs: 0 });

    try {
      render(
        <VistaOpciones
          servicio={servicio}
          onAgregarGrupo={vi.fn()}
          onEditarGrupo={vi.fn()}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('Tamaño')).toBeTruthy();
        expect(screen.getByText('Agregados')).toBeTruthy();
        expect(screen.getByText('Sin')).toBeTruthy();
      });

      expect(
        screen.getByText(
          'Crea un grupo una vez y úsalo en varios productos. Por ejemplo: Tamaño, Agregados o Sin.',
        ),
      ).toBeTruthy();
      expect(screen.getByText('Obligatorio, elige 1')).toBeTruthy();
      expect(screen.getAllByText('Sin costo').length).toBeGreaterThan(0);
      expect(screen.getByText('+$1.000')).toBeTruthy();
      // Grupo de la página 2 (12 grupos en páginas de 10)
      expect(screen.getByText('Grupo Extra 12')).toBeTruthy();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('muestra estado vacío cuando no hay grupos', async () => {
    const servicio = crearServicioMenuSimulado({ demoraMs: 0 });
    vi.spyOn(servicio, 'listarGrupos').mockResolvedValue({
      elementos: [],
      siguiente: null,
    });

    render(
      <VistaOpciones
        servicio={servicio}
        onAgregarGrupo={vi.fn()}
        onEditarGrupo={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByText('Todavía no tienes grupos de opciones.'),
      ).toBeTruthy();
    });
  });

  it('revierte el interruptor si falla un cambio de disponibilidad y nombra la opción', async () => {
    const grupo: GrupoOpciones = {
      id: 'grp-1',
      nombre: 'Tamaño',
      minSeleccion: 1,
      maxSeleccion: 1,
      opciones: [{ id: 'op-1', nombre: 'Grande', precioExtraClp: 1000, disponible: true }],
    };

    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: [grupo], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion: vi.fn(async () => {
        throw new ErrorMenu('sin_conexion');
      }),
      guardarGruposDeProducto: vi.fn(),
    };

    render(
      <VistaOpciones
        servicio={servicio}
        onAgregarGrupo={vi.fn()}
        onEditarGrupo={vi.fn()}
      />,
    );

    const interruptor = await screen.findByRole('switch', {
      name: 'Disponibilidad de Grande en Tamaño',
    });
    fireEvent.click(interruptor);

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Grande');
      expect(interruptor.getAttribute('aria-checked')).toBe('true');
    });
  });

  it('muestra el error del interruptor dentro de la tarjeta del grupo afectado sin mover el foco y lo limpia al volver a usar un interruptor', async () => {
    const grupos: GrupoOpciones[] = [
      {
        id: 'grp-1',
        nombre: 'Tamaño',
        minSeleccion: 1,
        maxSeleccion: 1,
        opciones: [{ id: 'op-1', nombre: 'Normal', precioExtraClp: 0, disponible: true }],
      },
      {
        id: 'grp-2',
        nombre: 'Agregados',
        minSeleccion: 0,
        maxSeleccion: 2,
        opciones: [{ id: 'op-2', nombre: 'Palta', precioExtraClp: 800, disponible: true }],
      },
    ];

    const cambiarDisponibilidadOpcion = vi
      .fn()
      .mockRejectedValueOnce(new ErrorMenu('sin_conexion'))
      .mockResolvedValueOnce(undefined);

    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: grupos, siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion,
      guardarGruposDeProducto: vi.fn(),
    };

    render(
      <VistaOpciones
        servicio={servicio}
        onAgregarGrupo={vi.fn()}
        onEditarGrupo={vi.fn()}
      />,
    );

    const interruptorPalta = await screen.findByRole('switch', {
      name: 'Disponibilidad de Palta en Agregados',
    });
    const tarjetaTamano = screen.getByRole('heading', { name: 'Tamaño' }).closest('section')!;
    const tarjetaAgregados = screen
      .getByRole('heading', { name: 'Agregados' })
      .closest('section')!;

    interruptorPalta.focus();
    fireEvent.click(interruptorPalta);

    await waitFor(() => {
      const alerta = within(tarjetaAgregados).getByRole('alert');
      expect(alerta.textContent).toContain('Palta');
    });
    expect(within(tarjetaTamano).queryByRole('alert')).toBeNull();
    expect(document.activeElement).toBe(interruptorPalta);

    fireEvent.click(interruptorPalta);
    await waitFor(() => {
      expect(within(tarjetaAgregados).queryByRole('alert')).toBeNull();
    });
  });

  it('serializa tres toques rápidos en una sola solicitud a la vez y gana el último estado', async () => {
    let enVuelo = 0;
    let maxEnVuelo = 0;
    const pendientes: Array<{
      disponible: boolean;
      resolve: () => void;
      reject: (e: unknown) => void;
    }> = [];

    const cambiarDisponibilidadOpcion = vi.fn(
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

    const grupo: GrupoOpciones = {
      id: 'grp-1',
      nombre: 'Tamaño',
      minSeleccion: 1,
      maxSeleccion: 1,
      opciones: [{ id: 'op-1', nombre: 'Grande', precioExtraClp: 1000, disponible: true }],
    };

    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: [grupo], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion,
      guardarGruposDeProducto: vi.fn(),
    };

    render(
      <VistaOpciones
        servicio={servicio}
        onAgregarGrupo={vi.fn()}
        onEditarGrupo={vi.fn()}
      />,
    );

    const interruptor = await screen.findByRole('switch', {
      name: 'Disponibilidad de Grande en Tamaño',
    });

    // Tres toques seguidos: true -> false -> true -> false (gana false)
    fireEvent.click(interruptor); // pide false
    fireEvent.click(interruptor); // pide true (reemplazado por el siguiente)
    fireEvent.click(interruptor); // pide false (último)

    expect(cambiarDisponibilidadOpcion).toHaveBeenCalledTimes(1);
    expect(interruptor.getAttribute('aria-checked')).toBe('false');

    pendientes[0].resolve();
    await waitFor(() => {
      expect(cambiarDisponibilidadOpcion).toHaveBeenCalledTimes(2);
    });
    expect(pendientes[1].disponible).toBe(false);
    pendientes[1].resolve();

    await waitFor(() => {
      expect(interruptor.getAttribute('aria-checked')).toBe('false');
      expect(maxEnVuelo).toBe(1);
    });
  });

  it('si la primera solicitud funciona y la última falla, vuelve al último estado confirmado', async () => {
    let enVuelo = 0;
    let maxEnVuelo = 0;
    const pendientes: Array<{
      disponible: boolean;
      resolve: () => void;
      reject: (e: unknown) => void;
    }> = [];

    const cambiarDisponibilidadOpcion = vi.fn(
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

    const grupo: GrupoOpciones = {
      id: 'grp-1',
      nombre: 'Tamaño',
      minSeleccion: 1,
      maxSeleccion: 1,
      opciones: [{ id: 'op-1', nombre: 'Grande', precioExtraClp: 1000, disponible: true }],
    };

    const servicio: ServicioMenu = {
      listarCategorias: vi.fn(),
      crearCategoria: vi.fn(),
      editarCategoria: vi.fn(),
      ordenarCategorias: vi.fn(),
      listarProductos: vi.fn(),
      crearProducto: vi.fn(),
      editarProducto: vi.fn(),
      ordenarProductos: vi.fn(),
      cambiarDisponibilidadProducto: vi.fn(),
      subirFoto: vi.fn(),
      listarGrupos: vi.fn(async () => ({ elementos: [grupo], siguiente: null })),
      crearGrupo: vi.fn(),
      editarGrupo: vi.fn(),
      cambiarDisponibilidadOpcion,
      guardarGruposDeProducto: vi.fn(),
    };

    render(
      <VistaOpciones
        servicio={servicio}
        onAgregarGrupo={vi.fn()}
        onEditarGrupo={vi.fn()}
      />,
    );

    const interruptor = await screen.findByRole('switch', {
      name: 'Disponibilidad de Grande en Tamaño',
    });

    fireEvent.click(interruptor); // pide false
    fireEvent.click(interruptor); // pide true
    expect(cambiarDisponibilidadOpcion).toHaveBeenCalledTimes(1);

    pendientes[0].resolve(); // false queda confirmado
    await waitFor(() => {
      expect(cambiarDisponibilidadOpcion).toHaveBeenCalledTimes(2);
    });
    expect(maxEnVuelo).toBe(1);

    pendientes[1].reject(new ErrorMenu('sin_conexion')); // true falla -> vuelve a false
    await waitFor(() => {
      expect(interruptor.getAttribute('aria-checked')).toBe('false');
      expect(screen.getByRole('alert').textContent).toContain('Grande');
    });
  });
});
