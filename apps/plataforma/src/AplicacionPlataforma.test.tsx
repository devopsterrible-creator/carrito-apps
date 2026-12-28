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

  it('muestra "El servicio no está disponible por ahora." en Altas si no hay servicioNegocios', async () => {
    const servicio: ServicioSesion = {
      ingresar: vi.fn(),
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
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    render(<AplicacionPlataforma servicio={servicio} servicioNegocios={null} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Altas' })).toBeTruthy();
      expect(screen.getByText('El servicio no está disponible por ahora.')).toBeTruthy();
    });
  });

  it('navega de /altas a /altas/nuevo, vuelve con Cancelar y crea negocio mostrando el aviso', async () => {
    const { crearServicioNegociosSimulado } = await import('./negocios/simulado');
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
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
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };
    const servicioNegocios = crearServicioNegociosSimulado({ demoraMs: 0 });

    render(
      <AplicacionPlataforma
        servicio={servicioSesion}
        servicioNegocios={servicioNegocios}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Nuevo negocio' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo negocio' }));
    expect(window.location.pathname).toBe('/altas/nuevo');
    expect(screen.getByRole('heading', { level: 1, name: 'Nuevo negocio' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(window.location.pathname).toBe('/altas');

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo negocio' }));
    fireEvent.change(screen.getByLabelText('RUT'), { target: { value: '76.086.428-5' } });
    fireEvent.change(screen.getByLabelText('Razón social'), {
      target: { value: 'Nueva Empresa Demo SpA' },
    });
    fireEvent.change(screen.getByLabelText('Nombre de fantasía'), {
      target: { value: 'Nuevo Local Demo' },
    });
    fireEvent.change(screen.getByLabelText('Nombre del local'), {
      target: { value: 'Sucursal Norte' },
    });
    fireEvent.change(screen.getByLabelText('Correo del administrador'), {
      target: { value: 'dueno-nuevo@ejemplo.cl' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/altas');
      expect(screen.getByRole('status').textContent).toBe(
        'Negocio creado con su local y Caja 1. Enviamos la invitación a dueno-nuevo@ejemplo.cl.',
      );
      expect(screen.getAllByText('Nuevo Local Demo').length).toBeGreaterThan(0);
    });
  });
});
