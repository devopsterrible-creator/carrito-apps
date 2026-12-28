import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormularioPersona } from './FormularioPersona';
import { crearServicioPersonalSimulado } from './simulado';
import { ErrorPersonal, type ServicioPersonal } from './tipos';

describe('FormularioPersona', () => {
  afterEach(() => {
    cleanup();
  });

  it('exige correo solo al marcar Administración y avisa cuando no hay correo ni PIN', async () => {
    const servicio = crearServicioPersonalSimulado({ demoraMs: 0 });
    const crearSpy = vi.spyOn(servicio, 'crear');
    const onGuardado = vi.fn();

    render(
      <FormularioPersona
        modo="crear"
        servicio={servicio}
        onGuardado={onGuardado}
        onCancelar={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Correo (opcional)')).toBeTruthy();
    expect(
      screen.getByText('Sin correo ni PIN, esta persona todavía no podrá entrar.'),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Administración' }));
    expect(screen.getByLabelText('Correo')).toBeTruthy();

    // Quita Administración y guarda solo con nombre y Caja (sin correo ni PIN, no bloquea)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Administración' }));
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Elena Prueba' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Caja' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar persona' }));

    await waitFor(() => {
      expect(crearSpy).toHaveBeenCalledWith({
        nombre: 'Elena Prueba',
        roles: ['caja'],
        correo: null,
        pin: null,
      });
      expect(onGuardado).toHaveBeenCalledTimes(1);
    });
  });

  it('muestra correo_en_uso junto al correo y devuelve el foco una vez reactivado', async () => {
    const servicio = crearServicioPersonalSimulado({ demoraMs: 0 });

    render(
      <FormularioPersona
        modo="crear"
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Test Correo' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Caja' }));
    fireEvent.change(screen.getByLabelText('Correo (opcional)'), {
      target: { value: 'ocupado@ejemplo.cl' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar persona' }));

    await waitFor(() => {
      const correo = screen.getByLabelText('Correo (opcional)');
      const idError = correo.getAttribute('aria-describedby')!;
      expect(document.getElementById(idError)?.textContent).toBe(
        'Este correo ya tiene una cuenta.',
      );
      expect(document.activeElement).toBe(correo);
    });
  });

  it('CA_T01.1: al editar no permite quitar el último rol Administración y muestra error junto a roles', async () => {
    const servicio = crearServicioPersonalSimulado({ demoraMs: 0 });
    const primera = await servicio.listar();
    const dueno = primera.elementos.find((p) => p.correo === 'dueno@ejemplo.cl')!;

    render(
      <FormularioPersona
        modo="editar"
        personaInicial={dueno}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('checkbox', { name: 'Administración' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Caja' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Debe quedar al menos una persona con el rol Administración.',
      );
    });
  });

  it('muestra correo_obligatorio del servidor junto al correo y devuelve foco', async () => {
    const servicio: ServicioPersonal = {
      listar: vi.fn(),
      crear: vi.fn(async () => {
        throw new ErrorPersonal('correo_obligatorio');
      }),
      editar: vi.fn(),
      cambiarPin: vi.fn(),
    };

    render(
      <FormularioPersona
        modo="crear"
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Sin Correo' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Caja' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar persona' }));

    await waitFor(() => {
      const correo = screen.getByLabelText('Correo (opcional)');
      const idError = correo.getAttribute('aria-describedby')!;
      expect(document.getElementById(idError)?.textContent).toBe(
        'El rol Administración necesita un correo.',
      );
      expect(document.activeElement).toBe(correo);
    });
  });

  it('evita doble envío al crear', async () => {
    let rechazar!: (e: unknown) => void;
    const crear = vi.fn(
      () =>
        new Promise<never>((_resolve, reject) => {
          rechazar = reject;
        }),
    );

    render(
      <FormularioPersona
        modo="crear"
        servicio={{ listar: vi.fn(), crear, editar: vi.fn(), cambiarPin: vi.fn() }}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Doble Clic' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Cocina' }));
    const boton = screen.getByRole('button', { name: 'Agregar persona' });
    fireEvent.click(boton);
    fireEvent.click(boton);

    expect(crear).toHaveBeenCalledTimes(1);
    rechazar(new ErrorPersonal('sin_conexion'));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/conexión/i);
    });
  });
});
