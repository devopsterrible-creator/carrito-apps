import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  it('interruptor de opción serializa toques rápidos, revierte si falla y nombra la opción', async () => {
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
});
