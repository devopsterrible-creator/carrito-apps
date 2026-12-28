import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServicioSesion } from '@carrito/ui/auth';
import { crearServicioSesionSimulado } from '@carrito/ui/auth/simulado';
import { AplicacionPlataforma } from './AplicacionPlataforma';

describe('AplicacionPlataforma', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('exige segundo factor y permite entrar con código 123456', async () => {
    const servicio = crearServicioSesionSimulado({ demoraMs: 0 });
    render(<AplicacionPlataforma servicio={servicio} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /ingresar/i })).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'dagn@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'prueba123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Código de 6 dígitos')).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Código de 6 dígitos'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Altas' })).toBeTruthy();
    });
  });

  it('rechaza perfiles que no sean de Plataforma y permite cerrar sesión', async () => {
    const salir = vi.fn(async () => undefined);
    const servicio: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-dueno',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir,
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    render(<AplicacionPlataforma servicio={servicio} />);

    await waitFor(() => {
      expect(screen.getByText('Esta cuenta no tiene acceso aquí.')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => {
      expect(salir).toHaveBeenCalledTimes(1);
    });
  });

  it('no expone la ruta pública /invitacion en Plataforma', async () => {
    window.history.replaceState(null, '', '/invitacion');
    const servicio = crearServicioSesionSimulado({ demoraMs: 0 });
    render(<AplicacionPlataforma servicio={servicio} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /ingresar/i })).toBeTruthy();
    });
    expect(screen.queryByRole('heading', { level: 1, name: /aceptar invitación/i })).toBeNull();
  });
});
