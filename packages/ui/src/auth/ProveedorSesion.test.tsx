import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ErrorSesion,
  MENSAJE_SESION_VENCIDA,
  ProveedorSesion,
  useSesion,
  type ContextoSesionValor,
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

describe('ProveedorSesion: refrescos atrasados y fallas del servidor', () => {
  let contexto!: ContextoSesionValor;

  function Captura() {
    contexto = useSesion();
    return <p data-testid="estado">{contexto.estado}</p>;
  }

  function sesionDe(nombre: string): Sesion {
    const base = crearSesionPrueba(`tok-${nombre}`, 600);
    return { ...base, perfil: { ...base.perfil, nombre } };
  }

  function diferido<T>() {
    let resolver!: (valor: T) => void;
    const promesa = new Promise<T>((resolve) => {
      resolver = resolve;
    });
    return { promesa, resolver };
  }

  async function montarAutenticado(servicio: ServicioSesion) {
    render(
      <ProveedorSesion servicio={servicio}>
        <Captura />
      </ProveedorSesion>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    });
  }

  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('salir() con un refresco en curso: la respuesta atrasada no vuelve a autenticar', async () => {
    const atrasado = diferido<Sesion | null>();
    const servicio = crearServicioMock({
      refrescar: vi
        .fn<ServicioSesion['refrescar']>()
        .mockResolvedValueOnce(sesionDe('Ana'))
        .mockReturnValueOnce(atrasado.promesa),
    });
    await montarAutenticado(servicio);

    let refresco!: Promise<Sesion | null>;
    act(() => {
      refresco = contexto.refrescar();
    });
    await act(async () => {
      await contexto.salir();
    });
    expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');

    await act(async () => {
      atrasado.resolver(sesionDe('Vieja'));
      await refresco;
    });

    expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');
    expect(contexto.sesion).toBeNull();
    expect(await refresco).toBeNull();
  });

  it('marcarSesionVencida() con un refresco en curso: la respuesta atrasada no cambia el estado', async () => {
    const atrasado = diferido<Sesion | null>();
    const servicio = crearServicioMock({
      refrescar: vi
        .fn<ServicioSesion['refrescar']>()
        .mockResolvedValueOnce(sesionDe('Ana'))
        .mockReturnValueOnce(atrasado.promesa),
    });
    await montarAutenticado(servicio);

    let refresco!: Promise<Sesion | null>;
    act(() => {
      refresco = contexto.refrescar();
    });
    act(() => {
      contexto.marcarSesionVencida();
    });
    expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');

    await act(async () => {
      atrasado.resolver(sesionDe('Vieja'));
      await refresco;
    });

    expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');
    expect(contexto.sesion).toBeNull();
    expect(contexto.avisoIngreso).toBe(MENSAJE_SESION_VENCIDA);
  });

  it('un ingreso posterior no es pisado por el refresco viejo', async () => {
    const atrasado = diferido<Sesion | null>();
    const servicio = crearServicioMock({
      refrescar: vi
        .fn<ServicioSesion['refrescar']>()
        .mockResolvedValueOnce(sesionDe('Ana'))
        .mockReturnValueOnce(atrasado.promesa),
      ingresar: vi.fn(async () => ({ tipo: 'sesion' as const, sesion: sesionDe('Nueva') })),
    });
    await montarAutenticado(servicio);

    let refresco!: Promise<Sesion | null>;
    act(() => {
      refresco = contexto.refrescar();
    });
    await act(async () => {
      await contexto.salir();
    });
    await act(async () => {
      await contexto.ingresar('dueno@ejemplo.cl', 'prueba123');
    });
    expect(contexto.sesion?.perfil.nombre).toBe('Nueva');

    await act(async () => {
      atrasado.resolver(sesionDe('Vieja'));
      await refresco;
    });

    expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    expect(contexto.sesion?.perfil.nombre).toBe('Nueva');
  });

  it('un ingreso sin salir antes tampoco es pisado por el refresco viejo', async () => {
    const atrasado = diferido<Sesion | null>();
    const servicio = crearServicioMock({
      refrescar: vi
        .fn<ServicioSesion['refrescar']>()
        .mockResolvedValueOnce(sesionDe('Ana'))
        .mockReturnValueOnce(atrasado.promesa),
      ingresar: vi.fn(async () => ({ tipo: 'sesion' as const, sesion: sesionDe('Nueva') })),
    });
    await montarAutenticado(servicio);

    let refresco!: Promise<Sesion | null>;
    act(() => {
      refresco = contexto.refrescar();
    });
    await act(async () => {
      await contexto.ingresar('dueno@ejemplo.cl', 'prueba123');
    });

    await act(async () => {
      atrasado.resolver(sesionDe('Vieja'));
      await refresco;
    });

    expect(contexto.sesion?.perfil.nombre).toBe('Nueva');
  });

  it('un refresco pedido después de salir no recibe la promesa del refresco viejo', async () => {
    const atrasado = diferido<Sesion | null>();
    const refrescar = vi
      .fn<ServicioSesion['refrescar']>()
      .mockResolvedValueOnce(sesionDe('Ana'))
      .mockReturnValueOnce(atrasado.promesa)
      .mockResolvedValueOnce(sesionDe('Refrescada'));
    const servicio = crearServicioMock({ refrescar });
    await montarAutenticado(servicio);

    let viejo!: Promise<Sesion | null>;
    act(() => {
      viejo = contexto.refrescar();
    });
    await act(async () => {
      await contexto.salir();
    });

    let nuevo!: Promise<Sesion | null>;
    await act(async () => {
      nuevo = contexto.refrescar();
      // Si recibiera la promesa vieja (pendiente) nunca terminaría: se espera un tiempo acotado.
      await Promise.race([nuevo, new Promise((resolve) => setTimeout(resolve, 50))]);
    });
    expect(refrescar).toHaveBeenCalledTimes(3);
    expect(nuevo).not.toBe(viejo);
    expect(contexto.sesion?.perfil.nombre).toBe('Refrescada');

    await act(async () => {
      atrasado.resolver(sesionDe('Vieja'));
      await viejo;
    });
    expect(contexto.sesion?.perfil.nombre).toBe('Refrescada');
    expect(screen.getByTestId('estado').textContent).toBe('autenticado');
  });

  it('una falla desconocida del servidor con sesión la conserva, avisa y permite reintentar', async () => {
    const servicio = crearServicioMock({
      refrescar: vi
        .fn<ServicioSesion['refrescar']>()
        .mockResolvedValueOnce(sesionDe('Ana'))
        .mockRejectedValueOnce(new ErrorSesion('desconocido'))
        .mockResolvedValueOnce(sesionDe('Ana')),
    });
    await montarAutenticado(servicio);

    await act(async () => {
      await contexto.refrescar();
    });

    expect(screen.getByTestId('estado').textContent).toBe('autenticado');
    expect(contexto.sesion?.perfil.nombre).toBe('Ana');
    expect(contexto.errorConexion).toMatch(/renovar tu sesión/i);

    await act(async () => {
      await contexto.refrescar();
    });
    expect(contexto.errorConexion).toBeNull();
    expect(screen.getByTestId('estado').textContent).toBe('autenticado');
  });

  it('una falla desconocida sin sesión previa lleva al ingreso', async () => {
    const servicio = crearServicioMock({
      refrescar: vi.fn<ServicioSesion['refrescar']>().mockRejectedValue(new ErrorSesion('desconocido')),
    });
    render(
      <ProveedorSesion servicio={servicio}>
        <Captura />
      </ProveedorSesion>,
    );
    await waitFor(() => {
      expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');
    });
    expect(contexto.errorConexion).toBeNull();
  });

  it('si refrescar() devuelve null con sesión, la sesión se cierra', async () => {
    const servicio = crearServicioMock({
      refrescar: vi
        .fn<ServicioSesion['refrescar']>()
        .mockResolvedValueOnce(sesionDe('Ana'))
        .mockResolvedValueOnce(null),
    });
    await montarAutenticado(servicio);

    await act(async () => {
      await contexto.refrescar();
    });

    expect(screen.getByTestId('estado').textContent).toBe('sin_sesion');
    expect(contexto.sesion).toBeNull();
  });
});

