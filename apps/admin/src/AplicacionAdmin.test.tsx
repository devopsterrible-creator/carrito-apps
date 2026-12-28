import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServicioSesion } from '@carrito/ui/auth';
import { crearServicioSesionSimulado } from '@carrito/ui/auth/simulado';
import { AplicacionAdmin } from './AplicacionAdmin';

describe('AplicacionAdmin', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('CA_T01.2: en /carta sin sesión muestra ingreso sin perder la URL y vuelve a Carta al entrar', async () => {
    window.history.replaceState(null, '', '/carta');
    const servicio = crearServicioSesionSimulado({ demoraMs: 0 });

    render(<AplicacionAdmin servicio={servicio} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /ingresar/i })).toBeTruthy();
    });
    expect(window.location.pathname).toBe('/carta');

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'dueno@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'prueba123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Carta' })).toBeTruthy();
    });
    expect(window.location.pathname).toBe('/carta');

    // Al navegar a otra sección cambia la URL
    fireEvent.click(screen.getByRole('button', { name: 'Mesas y QR' }));
    expect(window.location.pathname).toBe('/mesas');
    expect(screen.getByRole('heading', { level: 1, name: 'Mesas y QR' })).toBeTruthy();
  });

  it('rechaza perfiles sin rol administracion y permite cerrar sesión', async () => {
    const salir = vi.fn(async () => undefined);
    const servicio: ServicioSesion = {
      ingresar: vi.fn(async () => ({
        tipo: 'sesion' as const,
        sesion: {
          tokenAcceso: 'tok-plat',
          venceEn: new Date(Date.now() + 300_000).toISOString(),
          perfil: {
            nombre: 'Operador DAGN',
            esPlataforma: true,
            roles: ['plataforma'],
          },
        },
      })),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-plat',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Operador DAGN',
          esPlataforma: true,
          roles: ['plataforma'],
        },
      })),
      salir,
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    render(<AplicacionAdmin servicio={servicio} />);

    await waitFor(() => {
      expect(screen.getByText('Esta cuenta no tiene acceso aquí.')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => {
      expect(salir).toHaveBeenCalledTimes(1);
    });
  });

  it('muestra mensaje de no disponible cuando no hay servicio en producción', () => {
    render(<AplicacionAdmin servicio={null} />);
    expect(screen.getByText('El servicio no está disponible por ahora.')).toBeTruthy();
  });
});
