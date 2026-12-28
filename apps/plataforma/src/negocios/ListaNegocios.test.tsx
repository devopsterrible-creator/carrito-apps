import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListaNegocios } from './ListaNegocios';
import { crearServicioNegociosSimulado } from './simulado';
import { ErrorNegocio, type ServicioNegocios } from './tipos';

describe('ListaNegocios', () => {
  afterEach(() => {
    cleanup();
  });

  it('CA_T02.1: pagina en el servidor con "Cargar más" usando cursor y muestra los cuatro estados', async () => {
    const servicio = crearServicioNegociosSimulado({ demoraMs: 0 });
    const listarSpy = vi.spyOn(servicio, 'listar');

    render(
      <ListaNegocios
        servicio={servicio}
        onNuevoNegocio={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Altas' })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cargar más' })).toBeTruthy();
    });
    expect(listarSpy).toHaveBeenCalledTimes(1);
    expect(listarSpy).toHaveBeenNthCalledWith(1, undefined);

    // Verifica las 4 etiquetas de estado con texto (no solo color)
    expect(screen.getAllByText('Prueba').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Activo').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Atrasado').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Suspendido').length).toBeGreaterThan(0);

    // Cargar segunda página
    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));
    await waitFor(() => {
      expect(listarSpy).toHaveBeenCalledTimes(2);
    });
    expect(listarSpy.mock.calls[1][0]).toBeTruthy();

    // Cargar tercera y última página (25 elementos totales, sin botón Cargar más)
    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Cargar más' })).toBeNull();
    });
    expect(listarSpy).toHaveBeenCalledTimes(3);
  });

  it('muestra estado vacío cuando no hay negocios', async () => {
    const servicio: ServicioNegocios = {
      listar: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crear: vi.fn(),
    };

    render(
      <ListaNegocios servicio={servicio} onNuevoNegocio={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText('Todavía no hay negocios. Crea el primero.')).toBeTruthy();
    });
  });

  it('muestra error inicial con Reintentar y recupera al reintentar', async () => {
    const servicio: ServicioNegocios = {
      listar: vi
        .fn()
        .mockRejectedValueOnce(new ErrorNegocio('sin_conexion'))
        .mockResolvedValueOnce({
          elementos: [
            {
              id: 'neg-1',
              rut: '76086428-5',
              razonSocial: 'Ejemplo Uno SpA',
              nombreFantasia: 'Local Ejemplo 1',
              estado: 'activo',
              creadoEn: '2026-12-20T15:00:00Z',
            },
          ],
          siguiente: null,
        }),
      crear: vi.fn(),
    };

    render(
      <ListaNegocios servicio={servicio} onNuevoNegocio={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => {
      expect(screen.getAllByText('Local Ejemplo 1').length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('76.086.428-5').length).toBeGreaterThan(0);
  });

  it('conserva lo ya cargado si falla una página siguiente y permite reintentar', async () => {
    const servicio: ServicioNegocios = {
      listar: vi
        .fn()
        .mockResolvedValueOnce({
          elementos: [
            {
              id: 'neg-1',
              rut: '76086428-5',
              razonSocial: 'Ejemplo Uno SpA',
              nombreFantasia: 'Local Persistente',
              estado: 'prueba',
              creadoEn: '2026-12-20T15:00:00Z',
            },
          ],
          siguiente: 'cursor-2',
        })
        .mockRejectedValueOnce(new ErrorNegocio('sin_conexion'))
        .mockResolvedValueOnce({
          elementos: [
            {
              id: 'neg-2',
              rut: '11111111-1',
              razonSocial: 'Ejemplo Dos SpA',
              nombreFantasia: 'Local Pagina Dos',
              estado: 'activo',
              creadoEn: '2026-12-21T15:00:00Z',
            },
          ],
          siguiente: null,
        }),
      crear: vi.fn(),
    };

    render(
      <ListaNegocios servicio={servicio} onNuevoNegocio={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Local Persistente').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    // Conserva lo ya cargado
    expect(screen.getAllByText('Local Persistente').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => {
      expect(screen.getAllByText('Local Pagina Dos').length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('Local Persistente').length).toBeGreaterThan(0);
  });

  it('muestra aviso con role="status" cuando se entrega aviso', async () => {
    const servicio: ServicioNegocios = {
      listar: vi.fn(async () => ({ elementos: [], siguiente: null })),
      crear: vi.fn(),
    };

    render(
      <ListaNegocios
        servicio={servicio}
        aviso="Negocio creado con su local y Caja 1. Enviamos la invitación a admin@ejemplo.cl."
        onNuevoNegocio={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(
        'Negocio creado con su local y Caja 1. Enviamos la invitación a admin@ejemplo.cl.',
      );
    });
  });
});
