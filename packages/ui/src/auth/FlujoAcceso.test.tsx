import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ErrorSesion,
  FlujoAcceso,
  ProveedorSesion,
  type ServicioSesion,
  type Sesion,
} from './index';

function crearSesion(): Sesion {
  return {
    tokenAcceso: 'tok-en-memoria',
    venceEn: new Date(Date.now() + 300_000).toISOString(),
    perfil: { nombre: 'Ana Pérez', esPlataforma: true, roles: [] },
  };
}

function crearServicio(sobreescribir: Partial<ServicioSesion> = {}): ServicioSesion {
  return {
    ingresar: vi.fn(async () => ({ tipo: 'segundo_factor' as const, desafio: 'desafio-1' })),
    verificarSegundoFactor: vi.fn(async () => crearSesion()),
    refrescar: vi.fn(async () => null),
    salir: vi.fn(async () => undefined),
    pedirRecuperacion: vi.fn(async () => undefined),
    restablecerClave: vi.fn(async () => undefined),
    aceptarInvitacion: vi.fn(async () => undefined),
    ...sobreescribir,
  };
}

function montar(servicio: ServicioSesion, ruta = '/') {
  const navegar = vi.fn();
  render(
    <ProveedorSesion servicio={servicio}>
      <FlujoAcceso
        tituloApp="Plataforma"
        ruta={ruta}
        navegar={navegar}
        permitirInvitacion
        tieneAcceso={() => true}
      >
        <p>Contenido protegido</p>
      </FlujoAcceso>
    </ProveedorSesion>,
  );
  return { navegar };
}

describe('FlujoAcceso con el contrato real', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  it('con desafio_vencido vuelve al ingreso y explica qué hacer', async () => {
    const servicio = crearServicio({
      verificarSegundoFactor: vi.fn(async () => {
        throw new ErrorSesion('desafio_vencido');
      }),
    });
    montar(servicio);

    fireEvent.change(await screen.findByLabelText('Correo electrónico'), {
      target: { value: 'dagn@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'prueba123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    fireEvent.change(await screen.findByLabelText('Código de 6 dígitos'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Correo electrónico')).toBeTruthy();
    });
    expect(screen.queryByLabelText('Código de 6 dígitos')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(
      'Pasó mucho tiempo. Vuelve a ingresar tu correo y contraseña.',
    );
  });

  it('con código incorrecto se queda en el segundo factor', async () => {
    const servicio = crearServicio({
      verificarSegundoFactor: vi.fn(async () => {
        throw new ErrorSesion('codigo_invalido');
      }),
    });
    montar(servicio);

    fireEvent.change(await screen.findByLabelText('Correo electrónico'), {
      target: { value: 'dagn@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'prueba123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    fireEvent.change(await screen.findByLabelText('Código de 6 dígitos'), {
      target: { value: '000000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/incorrecto/i);
    });
    expect(screen.getByLabelText('Código de 6 dígitos')).toBeTruthy();
  });

  it('la invitación envía token, nombre y contraseña al servicio, en ese orden', async () => {
    window.history.replaceState(null, '', '/invitacion#token=enlace-del-correo');
    const servicio = crearServicio();
    const { navegar } = montar(servicio, '/invitacion');

    fireEvent.change(await screen.findByLabelText('Tu nombre'), {
      target: { value: ' Camila Soto ' },
    });
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'clave-de-prueba' },
    });
    fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'), {
      target: { value: 'clave-de-prueba' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));

    await waitFor(() => {
      expect(servicio.aceptarInvitacion).toHaveBeenCalledWith(
        'enlace-del-correo',
        'Camila Soto',
        'clave-de-prueba',
      );
    });
    await waitFor(() => {
      expect(navegar).toHaveBeenCalledWith('/', { reemplazar: true });
    });
  });

  it('si el servidor falla al renovar, la sesión sigue abierta con un aviso y Reintentar', async () => {
    vi.useFakeTimers();
    try {
      const sesionCorta: Sesion = {
        ...crearSesion(),
        venceEn: new Date(Date.now() + 10_000).toISOString(),
      };
      const refrescar = vi
        .fn<ServicioSesion['refrescar']>()
        .mockResolvedValueOnce(sesionCorta)
        .mockRejectedValueOnce(new ErrorSesion('desconocido'))
        .mockResolvedValueOnce(crearSesion());
      montar(crearServicio({ refrescar }));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByText('Contenido protegido')).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(9_000);
      });
      expect(refrescar).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Contenido protegido')).toBeTruthy();
      expect(screen.getByRole('alert').textContent).toMatch(/renovar tu sesión/i);

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(refrescar).toHaveBeenCalledTimes(3);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText('Contenido protegido')).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});

