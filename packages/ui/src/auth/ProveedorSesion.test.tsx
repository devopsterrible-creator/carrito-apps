import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ErrorSesion,
  ProveedorSesion,
  useSesion,
  type ServicioSesion,
  type Sesion,
} from './index';

function crearSesionPrueba(
  tokenAcceso = 'tok-secreto-en-memoria-123',
  segundosVigencia = 300,
): Sesion {
  return {
    tokenAcceso,
    venceEn: new Date(Date.now() + segundosVigencia * 1000).toISOString(),
    perfil: {
      nombre: 'Ana Pérez',
      esPlataforma: false,
      roles: ['administracion'],
      nombreNegocio: 'Local Centro',
    },
  };
}

function crearServicioMock(sobreescribir: Partial<ServicioSesion> = {}): ServicioSesion {
  return {
    ingresar: vi.fn(async () => ({ tipo: 'sesion' as const, sesion: crearSesionPrueba() })),
    verificarSegundoFactor: vi.fn(async () => crearSesionPrueba()),
    refrescar: vi.fn(async () => null),
    salir: vi.fn(async () => undefined),
    pedirRecuperacion: vi.fn(async () => undefined),
    restablecerClave: vi.fn(async () => undefined),
    aceptarInvitacion: vi.fn(async () => undefined),
    ...sobreescribir,
  };
}

function InspectorSesion() {
  const {
    estado,
    sesion,
    errorConexion,
    ingresar,
    refrescar,
    salir,
    marcarSesionVencida,
  } = useSesion();

  return (
    <div>
      <p data-testid="estado">{estado}</p>
      <p data-testid="nombre">{sesion?.perfil.nombre ?? 'ninguno'}</p>
      <p data-testid="token-presente">{sesion ? 'si' : 'no'}</p>
      {errorConexion ? <p role="alert">{errorConexion}</p> : null}
      <button type="button" onClick={() => void ingresar('dueno@ejemplo.cl', 'prueba123')}>
        Ingresar prueba
      </button>
      <button type="button" onClick={() => void refrescar()}>
        Refrescar ahora
      </button>
      <button type="button" onClick={() => void salir()}>
        Salir ahora
      </button>
      <button type="button" onClick={() => marcarSesionVencida()}>
        Marcar vencida
      </button>
    </div>
  );
}

describe('ProveedorSesion y useSesion', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('CA_T01.1: tras ingresar y refrescar, el token no aparece en storage, cookies ni URL', async () => {
    const tokenInicial = 'tok-inicial-muy-secreto';
    const tokenRefrescado = 'tok-refrescado-muy-secreto';
    const servicio = crearServicioMock({
      ingresar: vi.fn(async () => ({
        tipo: 'sesion' as const,
        sesion: crearSesionPrueba(tokenInicial),
      })),
      refrescar: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(crearSesionPrueba(tokenRefrescado)),
    });

    render(
      <ProveedorSesion servicio={servicio}>
        <InspectorSesion />
      </ProveedorSesion>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Ingresar prueba' }));
    await waitFor(() => {
      expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Refrescar ahora' }));
    await waitFor(() => {
      expect(servicio.refrescar).toHaveBeenCalledTimes(2);
    });

    const almacenamientoLocal = JSON.stringify(window.localStorage);
    const almacenamientoSesion = JSON.stringify(window.sessionStorage);
    for (const token of [tokenInicial, tokenRefrescado]) {
      expect(almacenamientoLocal).not.toContain(token);
      expect(almacenamientoSesion).not.toContain(token);
      expect(document.cookie).not.toContain(token);
      expect(window.location.href).not.toContain(token);
    }
  });

  it('comparte la misma promesa cuando hay refrescos simultáneos (incluyendo StrictMode)', async () => {
    let resolver!: (valor: Sesion | null) => void;
    const promesaPendiente = new Promise<Sesion | null>((resolve) => {
      resolver = resolve;
    });
    const refrescar = vi.fn(() => promesaPendiente);
    const servicio = crearServicioMock({ refrescar });

    render(
      <StrictMode>
        <ProveedorSesion servicio={servicio}>
          <InspectorSesion />
        </ProveedorSesion>
      </StrictMode>,
    );

    expect(screen.getByTestId('estado').textContent).toBe('cargando');
    expect(refrescar).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Refrescar ahora' }));
    fireEvent.click(screen.getByRole('button', { name: 'Refrescar ahora' }));
    expect(refrescar).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolver(crearSesionPrueba());
      await promesaPendiente;
    });

    await waitFor(() => {
      expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    });
    expect(refrescar).toHaveBeenCalledTimes(1);
  });

  it('un fallo de conexión al refrescar no cierra la sesión y avisa al usuario', async () => {
    const servicio = crearServicioMock({
      refrescar: vi
        .fn()
        .mockResolvedValueOnce(crearSesionPrueba('tok-ok', 300))
        .mockRejectedValueOnce(new ErrorSesion('sin_conexion', 'Sin red')),
    });

    render(
      <ProveedorSesion servicio={servicio}>
        <InspectorSesion />
      </ProveedorSesion>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Refrescar ahora' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/conexión/i);
    });
    expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    expect(screen.getByTestId('token-presente').textContent).toBe('si');
  });

  it('renueva la sesión automáticamente antes de venceEn', async () => {
    vi.useFakeTimers();
    const servicio = crearServicioMock({
      refrescar: vi
        .fn()
        .mockResolvedValueOnce(crearSesionPrueba('tok-1', 10))
        .mockResolvedValueOnce(crearSesionPrueba('tok-2', 300)),
    });

    render(
      <ProveedorSesion servicio={servicio}>
        <InspectorSesion />
      </ProveedorSesion>,
    );

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    expect(servicio.refrescar).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(9000);
    });
    expect(servicio.refrescar).toHaveBeenCalledTimes(2);
  });

  it('marcarSesionVencida pasa a sin_sesion sin cambiar la URL', async () => {
    window.history.replaceState(null, '', '/carta');
    const servicio = crearServicioMock({
      refrescar: vi.fn(async () => crearSesionPrueba()),
    });

    render(
      <ProveedorSesion servicio={servicio}>
        <InspectorSesion />
      </ProveedorSesion>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Marcar vencida' }));

    expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');
    expect(window.location.pathname).toBe('/carta');
  });

  it('entrega token, nombre y contraseña nueva al servicio al aceptar una invitación', async () => {
    const servicio = crearServicioMock();
    let aceptar!: (token: string, nombre: string, claveNueva: string) => Promise<void>;
    function Captura() {
      aceptar = useSesion().aceptarInvitacion;
      return null;
    }
    render(
      <ProveedorSesion servicio={servicio}>
        <Captura />
      </ProveedorSesion>,
    );

    await act(async () => {
      await aceptar('enlace', 'Camila Soto', 'clave-de-prueba');
    });
    expect(servicio.aceptarInvitacion).toHaveBeenCalledWith(
      'enlace',
      'Camila Soto',
      'clave-de-prueba',
    );
  });
});

