import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ErrorPin,
  VincularDispositivo,
  type ServicioDispositivo,
  type ServicioSesion,
} from './index';

function crearSesionAdmin(roles: string[] = ['administracion']) {
  return {
    tokenAcceso: 'tok-admin-temp',
    venceEn: new Date(Date.now() + 300_000).toISOString(),
    perfil: {
      nombre: 'Dueño Demo',
      esPlataforma: false,
      roles,
      nombreNegocio: 'Local de prueba',
    },
  };
}

function crearMocks(sobreescribir: Partial<ServicioDispositivo> = {}, roles = ['administracion']) {
  const salir = vi.fn(async () => undefined);
  const servicioSesion: ServicioSesion = {
    ingresar: vi.fn(async () => ({ tipo: 'sesion' as const, sesion: crearSesionAdmin(roles) })),
    verificarSegundoFactor: vi.fn(async () => crearSesionAdmin(roles)),
    refrescar: vi.fn(async () => null),
    salir,
    pedirRecuperacion: vi.fn(async () => undefined),
    restablecerClave: vi.fn(async () => undefined),
    aceptarInvitacion: vi.fn(async () => undefined),
  };

  const servicioDispositivo: ServicioDispositivo = {
    obtenerDispositivo: vi.fn(async () => null),
    listarCajas: vi.fn(async () => [
      { id: 'caja-1', nombreLocal: 'Local de prueba', nombreCaja: 'Caja 1' },
      { id: 'caja-2', nombreLocal: 'Local de prueba', nombreCaja: 'Caja 2' },
    ]),
    vincular: vi.fn(async (cajaId: string) => ({
      id: 'disp-1',
      nombreLocal: 'Local de prueba',
      nombreCaja: cajaId === 'caja-2' ? 'Caja 2' : 'Caja 1',
    })),
    listarPersonas: vi.fn(async () => []),
    verificarPin: vi.fn(),
    ...sobreescribir,
  };

  return { servicioSesion, servicioDispositivo, salir };
}

describe('VincularDispositivo', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('vincula el equipo y cierra siempre la sesión del administrador al terminar', async () => {
    const { servicioSesion, servicioDispositivo, salir } = crearMocks();
    const onVinculado = vi.fn();

    render(
      <VincularDispositivo
        servicioSesion={servicioSesion}
        servicioDispositivo={servicioDispositivo}
        onVinculado={onVinculado}
      />,
    );

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'dueno@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'prueba123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Caja 1/ })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Caja 2/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Vincular' }));

    await waitFor(() => {
      expect(onVinculado).toHaveBeenCalledWith({
        id: 'disp-1',
        nombreLocal: 'Local de prueba',
        nombreCaja: 'Caja 2',
      });
    });
    expect(salir).toHaveBeenCalledTimes(1);
  });

  it('también cierra la sesión del administrador si la vinculación falla', async () => {
    const { servicioSesion, servicioDispositivo, salir } = crearMocks({
      vincular: vi.fn(async () => {
        throw new ErrorPin('sin_conexion');
      }),
    });
    const onVinculado = vi.fn();

    render(
      <VincularDispositivo
        servicioSesion={servicioSesion}
        servicioDispositivo={servicioDispositivo}
        onVinculado={onVinculado}
      />,
    );

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'dueno@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'prueba123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Caja 1/ })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Caja 1/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Vincular' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/conexión/i);
    });
    expect(onVinculado).not.toHaveBeenCalled();
    expect(salir).toHaveBeenCalledTimes(1);
  });

  it('impide vincular a alguien sin rol administracion y cierra su sesión', async () => {
    const { servicioSesion, servicioDispositivo, salir } = crearMocks({}, ['cocina']);

    render(
      <VincularDispositivo
        servicioSesion={servicioSesion}
        servicioDispositivo={servicioDispositivo}
        onVinculado={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'cocina@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'prueba123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/administración/i);
    });
    expect(servicioDispositivo.listarCajas).not.toHaveBeenCalled();
    expect(salir).toHaveBeenCalledTimes(1);
  });
});
