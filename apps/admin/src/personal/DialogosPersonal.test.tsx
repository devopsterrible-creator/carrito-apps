import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DialogoCambiarPin } from './DialogoCambiarPin';
import { DialogoDesactivar } from './DialogoDesactivar';
import { ErrorPersonal, type Persona } from './tipos';

const DUENO: Persona = {
  id: 'per-dueno',
  nombre: 'Dueño Demo',
  correo: 'dueno@ejemplo.cl',
  roles: ['administracion'],
  tienePin: true,
  invitacionPendiente: false,
  activo: true,
};

describe('Diálogos de Personal', () => {
  afterEach(() => {
    cleanup();
  });

  it('DialogoCambiarPin valida 4 dígitos coincidentes, oculta entrada y no guarda PIN en storage/URL', async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    const cambiarPin = vi.fn(async () => undefined);
    const onGuardado = vi.fn();

    render(
      <DialogoCambiarPin
        persona={DUENO}
        servicio={{ listar: vi.fn(), crear: vi.fn(), editar: vi.fn(), cambiarPin }}
        onGuardado={onGuardado}
        onCerrar={vi.fn()}
      />,
    );

    const pin1 = screen.getByLabelText('Nuevo PIN');
    const pin2 = screen.getByLabelText('Repetir nuevo PIN');
    expect(pin1.getAttribute('type')).toBe('password');
    expect(pin1.getAttribute('inputmode')).toBe('numeric');
    expect(pin1.getAttribute('autocomplete')).toBe('off');
    expect(screen.getByText(/PIN anterior deja de servir/i)).toBeTruthy();

    fireEvent.change(pin1, { target: { value: '4321' } });
    fireEvent.change(pin2, { target: { value: '9999' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar PIN' }));

    expect(screen.getByRole('alert').textContent).toMatch(/coinciden/i);
    expect(document.activeElement).toBe(pin2);
    expect(cambiarPin).not.toHaveBeenCalled();

    fireEvent.change(pin2, { target: { value: '4321' } });
    const botonGuardar = screen.getByRole('button', { name: 'Guardar PIN' });
    fireEvent.click(botonGuardar);
    fireEvent.click(botonGuardar);

    await waitFor(() => {
      expect(cambiarPin).toHaveBeenCalledTimes(1);
      expect(cambiarPin).toHaveBeenCalledWith('per-dueno', '4321');
      expect(onGuardado).toHaveBeenCalledTimes(1);
    });
    expect(JSON.stringify(window.localStorage)).not.toContain('4321');
    expect(JSON.stringify(window.sessionStorage)).not.toContain('4321');
    expect(window.location.href).not.toContain('4321');
  });

  it('CA_T01.2: DialogoDesactivar pide confirmación, enfoca Cancelar y muestra ultimo_administrador dentro', async () => {
    const editar = vi.fn(async () => {
      throw new ErrorPersonal('ultimo_administrador');
    });
    const onDesactivado = vi.fn();

    render(
      <DialogoDesactivar
        persona={DUENO}
        servicio={{ listar: vi.fn(), crear: vi.fn(), editar, cambiarPin: vi.fn() }}
        onDesactivado={onDesactivado}
        onCerrar={vi.fn()}
      />,
    );

    expect(
      screen.getByText(
        '¿Desactivar a Dueño Demo? No podrá entrar con su PIN ni con su contraseña. Su historial se conserva.',
      ),
    ).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }));

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Debe quedar al menos una persona con el rol Administración.',
      );
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }));
    });
    expect(editar).toHaveBeenCalledWith('per-dueno', {
      nombre: 'Dueño Demo',
      roles: ['administracion'],
      activo: false,
      correo: 'dueno@ejemplo.cl',
    });
    expect(onDesactivado).not.toHaveBeenCalled();
  });
});
