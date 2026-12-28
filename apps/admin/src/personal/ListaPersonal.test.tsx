import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListaPersonal } from './ListaPersonal';
import { crearServicioPersonalSimulado } from './simulado';
import { ErrorPersonal, type Persona, type ServicioPersonal } from './tipos';

function crearPersona(sobreescribir: Partial<Persona> = {}): Persona {
  return {
    id: 'per-1',
    nombre: 'Camila',
    correo: 'camila@ejemplo.cl',
    roles: ['caja'],
    tienePin: true,
    invitacionPendiente: false,
    activo: true,
    ...sobreescribir,
  };
}

describe('ListaPersonal', () => {
  afterEach(() => {
    cleanup();
  });

  it('pagina en el servidor (10 + 4), muestra roles y estados con texto', async () => {
    const servicio = crearServicioPersonalSimulado({ demoraMs: 0 });
    const listarSpy = vi.spyOn(servicio, 'listar');

    render(
      <ListaPersonal
        servicio={servicio}
        onAgregar={vi.fn()}
        onEditar={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Personal' })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cargar más' })).toBeTruthy();
    });
    expect(listarSpy).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Dueño Demo').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Camila').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Diego').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Administración').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sin PIN').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Invitación pendiente').length).toBeGreaterThan(0);

    // Acciones con nombre accesible incluyendo a la persona
    expect(screen.getAllByRole('button', { name: 'Editar a Camila' }).length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: 'Cambiar PIN de Camila' }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: 'Desactivar a Camila' }).length,
    ).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Cargar más' })).toBeNull();
    });
    expect(listarSpy).toHaveBeenCalledTimes(2);
    expect(screen.getAllByText('Inactivo').length).toBeGreaterThan(0);
  });

  it('conserva lo cargado si falla una página siguiente y permite reintentar', async () => {
    const servicio: ServicioPersonal = {
      listar: vi
        .fn()
        .mockResolvedValueOnce({
          elementos: [crearPersona({ id: 'p-1', nombre: 'Camila' })],
          siguiente: '1',
        })
        .mockRejectedValueOnce(new ErrorPersonal('sin_conexion'))
        .mockResolvedValueOnce({
          elementos: [crearPersona({ id: 'p-2', nombre: 'Diego', roles: ['cocina'] })],
          siguiente: null,
        }),
      crear: vi.fn(),
      editar: vi.fn(),
      cambiarPin: vi.fn(),
    };

    render(
      <ListaPersonal
        servicio={servicio}
        onAgregar={vi.fn()}
        onEditar={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Camila').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    expect(screen.getAllByText('Camila').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => {
      expect(screen.getAllByText('Diego').length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('Camila').length).toBeGreaterThan(0);
  });

  it('reactivar una persona inactiva no pide confirmación y envía los 4 campos', async () => {
    const inactiva = crearPersona({
      id: 'per-inactiva',
      nombre: 'Laura',
      correo: null,
      roles: ['despacho'],
      activo: false,
    });
    const editar = vi.fn(async () => ({ ...inactiva, activo: true }));
    const servicio: ServicioPersonal = {
      listar: vi.fn(async () => ({ elementos: [inactiva], siguiente: null })),
      crear: vi.fn(),
      editar,
      cambiarPin: vi.fn(),
    };

    render(
      <ListaPersonal
        servicio={servicio}
        onAgregar={vi.fn()}
        onEditar={vi.fn()}
      />,
    );

    const boton = await screen.findAllByRole('button', { name: 'Reactivar a Laura' });
    fireEvent.click(boton[0]);

    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => {
      expect(editar).toHaveBeenCalledWith('per-inactiva', {
        nombre: 'Laura',
        roles: ['despacho'],
        activo: true,
        correo: null,
      });
    });
  });

  it('ignora una respuesta atrasada si una carga más nueva ya terminó', async () => {
    let resolverPrimera!: (valor: { elementos: Persona[]; siguiente: null }) => void;
    const listar = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolverPrimera = resolve;
          }),
      )
      .mockResolvedValueOnce({
        elementos: [crearPersona({ id: 'nuevo', nombre: 'Persona Reciente' })],
        siguiente: null,
      });

    const servicio: ServicioPersonal = {
      listar,
      crear: vi.fn(),
      editar: vi.fn(),
      cambiarPin: vi.fn(),
    };

    const { rerender } = render(
      <ListaPersonal
        servicio={servicio}
        claveRecarga={1}
        onAgregar={vi.fn()}
        onEditar={vi.fn()}
      />,
    );

    rerender(
      <ListaPersonal
        servicio={servicio}
        claveRecarga={2}
        onAgregar={vi.fn()}
        onEditar={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Persona Reciente').length).toBeGreaterThan(0);
    });

    resolverPrimera({
      elementos: [crearPersona({ id: 'viejo', nombre: 'Persona Atrasada' })],
      siguiente: null,
    });

    await waitFor(() => {
      expect(screen.getAllByText('Persona Reciente').length).toBeGreaterThan(0);
    });
    expect(screen.queryByText('Persona Atrasada')).toBeNull();
  });

  it('usa avisos específicos, enfoca Reactivar tras desactivar y no emite errores de consola', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const servicio = crearServicioPersonalSimulado({ demoraMs: 0 });

    function ContenedorConEstadoPadre() {
      const [, setCache] = useState<Persona[]>([]);
      return (
        <ListaPersonal
          servicio={servicio}
          onPersonasCargadas={(lista) => setCache(lista)}
          onAgregar={vi.fn()}
          onEditar={vi.fn()}
        />
      );
    }

    try {
      render(<ContenedorConEstadoPadre />);

      // 1. Cargar más
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Cargar más' })).toBeTruthy();
      });
      fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));
      await waitFor(() => {
        expect(screen.queryByRole('button', { name: 'Cargar más' })).toBeNull();
      });

      // 2. Desactivar a Camila -> aviso específico y foco en "Reactivar a Camila"
      const botonesDesactivar = screen.getAllByRole('button', { name: 'Desactivar a Camila' });
      fireEvent.click(botonesDesactivar[0]);
      fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }));

      await waitFor(() => {
        expect(screen.getByRole('status').textContent).toBe('Desactivamos a Camila.');
        const botonesReactivar = screen.getAllByRole('button', { name: 'Reactivar a Camila' });
        expect(botonesReactivar).toContain(document.activeElement);
      });

      // 3. Reactivar a Camila -> aviso específico
      fireEvent.click(screen.getAllByRole('button', { name: 'Reactivar a Camila' })[0]);
      await waitFor(() => {
        expect(screen.getByRole('status').textContent).toBe('Reactivamos a Camila.');
      });

      // 4. Cambiar PIN de Camila -> aviso específico
      fireEvent.click(screen.getAllByRole('button', { name: 'Cambiar PIN de Camila' })[0]);
      fireEvent.change(screen.getByLabelText('Nuevo PIN'), { target: { value: '5678' } });
      fireEvent.change(screen.getByLabelText('Repetir nuevo PIN'), { target: { value: '5678' } });
      fireEvent.click(screen.getByRole('button', { name: 'Guardar PIN' }));

      await waitFor(() => {
        expect(screen.getByRole('status').textContent).toBe('Cambiamos el PIN de Camila.');
      });

      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });
});
