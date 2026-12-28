import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AceptarInvitacion,
  AltaSegundoFactor,
  ErrorSesion,
  Ingreso,
  RecuperarClave,
  RestablecerClave,
  SegundoFactor,
  obtenerMensajeError,
  type ServicioSesion,
} from './index';
import { crearServicioSesionSimulado } from './simulado';

function crearServicioStub(sobreescribir: Partial<ServicioSesion> = {}): ServicioSesion {
  return {
    ingresar: vi.fn(async () => {
      throw new ErrorSesion('credenciales');
    }),
    verificarSegundoFactor: vi.fn(async () => {
      throw new ErrorSesion('codigo_invalido');
    }),
    refrescar: vi.fn(async () => null),
    salir: vi.fn(async () => undefined),
    pedirRecuperacion: vi.fn(async () => undefined),
    restablecerClave: vi.fn(async () => undefined),
    aceptarInvitacion: vi.fn(async () => undefined),
    ...sobreescribir,
  };
}

describe('Pantallas de autenticación', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  it('muestra el mismo mensaje ante credenciales incorrectas y evita doble envío', async () => {
    let resolver!: (valor: never) => void;
    const ingresar = vi.fn(
      () =>
        new Promise<never>((_resolve, reject) => {
          resolver = () => reject(new ErrorSesion('credenciales'));
        }),
    );

    render(
      <Ingreso
        tituloApp="Administración"
        onIngresar={ingresar}
        onIrRecuperar={vi.fn()}
      />,
    );

    const correo = screen.getByLabelText('Correo electrónico');
    const clave = screen.getByLabelText('Contraseña');
    expect(correo.getAttribute('autocomplete')).toBe('username');
    expect(clave.getAttribute('autocomplete')).toBe('current-password');

    fireEvent.change(correo, { target: { value: 'noexiste@ejemplo.cl' } });
    fireEvent.change(clave, { target: { value: 'otra-clave' } });

    const boton = screen.getByRole('button', { name: 'Ingresar' });
    fireEvent.click(boton);
    fireEvent.click(boton);
    expect(ingresar).toHaveBeenCalledTimes(1);
    expect(boton.hasAttribute('disabled')).toBe(true);

    resolver(undefined as never);
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Correo o contraseña incorrectos.');
    });

    // Alternar visibilidad de contraseña
    const botonMostrar = screen.getByRole('button', { name: 'Mostrar contraseña' });
    fireEvent.click(botonMostrar);
    expect(clave.getAttribute('type')).toBe('text');
  });

  it('RecuperarClave entrega siempre el mismo mensaje exista o no el correo', async () => {
    const pedirRecuperacion = vi.fn(async () => undefined);
    render(
      <RecuperarClave
        onPedirRecuperacion={pedirRecuperacion}
        onVolverIngreso={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'desconocido@ejemplo.cl' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    await waitFor(() => {
      expect(screen.getByText('Si el correo está registrado, te enviamos un enlace. Dura 30 minutos.')).toBeTruthy();
    });
    expect(pedirRecuperacion).toHaveBeenCalledTimes(1);
  });

  it('RestablecerClave valida coincidencia y avisa cierre de otras sesiones', async () => {
    const restablecerClave = vi.fn(async () => undefined);
    const onCompletado = vi.fn();

    render(
      <RestablecerClave
        token="valido"
        onRestablecer={restablecerClave}
        onIrRecuperar={vi.fn()}
        onCompletado={onCompletado}
      />,
    );

    const nueva = screen.getByLabelText('Nueva contraseña');
    const confirmar = screen.getByLabelText('Repetir nueva contraseña');
    expect(nueva.getAttribute('autocomplete')).toBe('new-password');

    fireEvent.change(nueva, { target: { value: 'clave-larga-1' } });
    fireEvent.change(confirmar, { target: { value: 'clave-larga-2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(screen.getByRole('alert').textContent).toMatch(/coinciden/i);
    expect(restablecerClave).not.toHaveBeenCalled();

    fireEvent.change(confirmar, { target: { value: 'clave-larga-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    await waitFor(() => {
      expect(restablecerClave).toHaveBeenCalledWith('valido', 'clave-larga-1');
      expect(onCompletado).toHaveBeenCalledWith(
        expect.stringMatching(/cerraron las demás sesiones/i),
      );
    });
  });

  it('RestablecerClave muestra la regla de 10 caracteres y no envía una clave más corta', () => {
    const restablecerClave = vi.fn(async () => undefined);
    render(
      <RestablecerClave
        token="valido"
        onRestablecer={restablecerClave}
        onIrRecuperar={vi.fn()}
        onCompletado={vi.fn()}
      />,
    );

    const nueva = screen.getByLabelText('Nueva contraseña');
    expect(nueva.getAttribute('aria-describedby')).toBeTruthy();
    const regla = document.getElementById(nueva.getAttribute('aria-describedby') ?? '');
    expect(regla?.textContent).toMatch(/mínimo 10 caracteres/i);

    fireEvent.change(nueva, { target: { value: '123456789' } });
    fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'), {
      target: { value: '123456789' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(screen.getByRole('alert').textContent).toBe(
      'La contraseña debe tener al menos 10 caracteres.',
    );
    expect(restablecerClave).not.toHaveBeenCalled();
  });

  it('RestablecerClave acepta 10 caracteres sin símbolos y muestra el rechazo del servidor', async () => {
    const restablecerClave = vi
      .fn<(token: string, claveNueva: string) => Promise<void>>()
      .mockRejectedValueOnce(new ErrorSesion('clave_debil'))
      .mockResolvedValue(undefined);
    const onCompletado = vi.fn();
    render(
      <RestablecerClave
        token="valido"
        onRestablecer={restablecerClave}
        onIrRecuperar={vi.fn()}
        onCompletado={onCompletado}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'abcdefghij' },
    });
    fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'), {
      target: { value: 'abcdefghij' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'La contraseña debe tener al menos 10 caracteres.',
      );
    });
    expect(restablecerClave).toHaveBeenCalledWith('valido', 'abcdefghij');
    expect(onCompletado).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
    await waitFor(() => {
      expect(onCompletado).toHaveBeenCalledTimes(1);
    });
  });

  it('AceptarInvitacion avisa pedir una nueva invitación cuando el token es inválido', async () => {
    const aceptarInvitacion = vi.fn(async () => {
      throw new ErrorSesion('enlace_invalido');
    });

    render(
      <AceptarInvitacion
        token="malo"
        onAceptar={aceptarInvitacion}
        onVolverIngreso={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: 'Camila Soto' } });
    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'clave-de-prueba' },
    });
    fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'), {
      target: { value: 'clave-de-prueba' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/quien te invitó/i);
    });
  });

  it('AceptarInvitacion pide el nombre, lo envía sin espacios sobrantes y usa autocomplete name', async () => {
    const aceptarInvitacion = vi.fn(async () => undefined);
    const onVolverIngreso = vi.fn();
    render(
      <AceptarInvitacion
        token="valido"
        onAceptar={aceptarInvitacion}
        onVolverIngreso={onVolverIngreso}
      />,
    );

    const nombre = screen.getByLabelText('Tu nombre');
    expect(nombre.getAttribute('autocomplete')).toBe('name');
    expect((nombre as HTMLInputElement).required).toBe(true);

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'clave-de-prueba' },
    });
    fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'), {
      target: { value: 'clave-de-prueba' },
    });

    // Sin nombre, o solo con espacios, no se envía.
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));
    expect(screen.getByRole('alert').textContent).toMatch(/nombre/i);
    fireEvent.change(nombre, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));
    expect(screen.getByRole('alert').textContent).toMatch(/nombre/i);
    expect(aceptarInvitacion).not.toHaveBeenCalled();

    fireEvent.change(nombre, { target: { value: '  Camila Soto  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));

    await waitFor(() => {
      expect(aceptarInvitacion).toHaveBeenCalledWith('valido', 'Camila Soto', 'clave-de-prueba');
      expect(onVolverIngreso).toHaveBeenCalledTimes(1);
    });
  });

  it('AceptarInvitacion muestra la regla de 10 caracteres y valida antes de enviar', async () => {
    const aceptarInvitacion = vi
      .fn<(token: string, nombre: string, claveNueva: string) => Promise<void>>()
      .mockRejectedValueOnce(new ErrorSesion('clave_debil'));
    render(
      <AceptarInvitacion
        token="valido"
        onAceptar={aceptarInvitacion}
        onVolverIngreso={vi.fn()}
      />,
    );

    const nueva = screen.getByLabelText('Nueva contraseña');
    const regla = document.getElementById(nueva.getAttribute('aria-describedby') ?? '');
    expect(regla?.textContent).toMatch(/mínimo 10 caracteres/i);

    fireEvent.change(screen.getByLabelText('Tu nombre'), { target: { value: 'Camila Soto' } });
    fireEvent.change(nueva, { target: { value: '123456789' } });
    fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'), {
      target: { value: '123456789' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));

    expect(screen.getByRole('alert').textContent).toBe(
      'La contraseña debe tener al menos 10 caracteres.',
    );
    expect(aceptarInvitacion).not.toHaveBeenCalled();

    // Con 10 caracteres sin símbolos se envía; si el servidor igual la rechaza, se muestra su mensaje.
    fireEvent.change(nueva, { target: { value: 'abcdefghij' } });
    fireEvent.change(screen.getByLabelText('Repetir nueva contraseña'), {
      target: { value: 'abcdefghij' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));
    await waitFor(() => {
      expect(aceptarInvitacion).toHaveBeenCalledWith('valido', 'Camila Soto', 'abcdefghij');
      expect(screen.getByRole('alert').textContent).toBe(
        'La contraseña debe tener al menos 10 caracteres.',
      );
    });
  });

  it('SegundoFactor rechaza código malo y acepta 123456 con autocomplete one-time-code', async () => {
    const servicio = crearServicioSesionSimulado({ demoraMs: 0 });
    const resultado = await servicio.ingresar('dagn@ejemplo.cl', 'prueba123');
    expect(resultado.tipo).toBe('segundo_factor');
    if (resultado.tipo !== 'segundo_factor') return;

    const onExito = vi.fn();
    render(
      <SegundoFactor
        desafio={resultado.desafio}
        onVerificar={async (desafio, codigo) => {
          const sesion = await servicio.verificarSegundoFactor(desafio, codigo);
          onExito(sesion);
        }}
        onCancelar={vi.fn()}
      />,
    );

    const campo = screen.getByLabelText('Código de 6 dígitos');
    expect(campo.getAttribute('autocomplete')).toBe('one-time-code');
    expect(campo.getAttribute('inputmode')).toBe('numeric');

    fireEvent.change(campo, { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/incorrecto/i);
    });
    expect(onExito).not.toHaveBeenCalled();

    fireEvent.change(campo, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verificar' }));
    await waitFor(() => {
      expect(onExito).toHaveBeenCalledTimes(1);
    });
  });

  it('AltaSegundoFactor muestra QR SVG local oscuro sobre claro y clave en texto para copiar', async () => {
    const servicio = crearServicioSesionSimulado({ demoraMs: 0 });
    const resultado = await servicio.ingresar('nuevo@ejemplo.cl', 'prueba123');
    expect(resultado.tipo).toBe('alta_segundo_factor');
    if (resultado.tipo !== 'alta_segundo_factor') return;

    const escribir = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: escribir },
    });

    const onExito = vi.fn();
    const { container } = render(
      <AltaSegundoFactor
        desafio={resultado.desafio}
        uriOtp={resultado.uriOtp}
        onVerificar={async (desafio, codigo) => {
          const sesion = await servicio.verificarSegundoFactor(desafio, codigo);
          onExito(sesion);
        }}
        onCancelar={vi.fn()}
      />,
    );

    const svg = container.querySelector('svg[data-qr-codigo="true"]');
    expect(svg).toBeTruthy();
    expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Copiar clave' }));
    await waitFor(() => {
      expect(escribir).toHaveBeenCalledWith('JBSWY3DPEHPK3PXP');
    });

    fireEvent.change(screen.getByLabelText('Código de 6 dígitos'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Activar y continuar' }));
    await waitFor(() => {
      expect(onExito).toHaveBeenCalledTimes(1);
    });
  });

  it('simulado bloquea tras 6 intentos fallidos en un minuto', async () => {
    const servicio = crearServicioSesionSimulado({ demoraMs: 0 });
    for (let i = 0; i < 5; i += 1) {
      await expect(servicio.ingresar('dueno@ejemplo.cl', 'mal')).rejects.toMatchObject({
        codigo: 'credenciales',
      });
    }
    await expect(servicio.ingresar('dueno@ejemplo.cl', 'mal')).rejects.toMatchObject({
      codigo: 'demasiados_intentos',
    });

    const stub = crearServicioStub({
      ingresar: vi.fn(async () => {
        throw new ErrorSesion('demasiados_intentos');
      }),
    });
    render(
      <Ingreso
        tituloApp="Administración"
        onIngresar={async (c, p) => {
          await stub.ingresar(c, p);
        }}
        onIrRecuperar={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'dueno@ejemplo.cl' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'mal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Demasiados intentos. Espera un minuto y vuelve a probar.',
      );
    });
  });

  it('el simulado rechaza claves nuevas cortas con clave_debil y acepta las de 10 caracteres', async () => {
    const servicio = crearServicioSesionSimulado({ demoraMs: 0 });

    await expect(servicio.restablecerClave('valido', '123456789')).rejects.toMatchObject({
      codigo: 'clave_debil',
    });
    await expect(
      servicio.aceptarInvitacion('valido', 'Camila Soto', '123456789'),
    ).rejects.toMatchObject({ codigo: 'clave_debil' });

    await expect(servicio.restablecerClave('valido', 'abcdefghij')).resolves.toBeUndefined();
    await expect(
      servicio.aceptarInvitacion('valido', 'Camila Soto', 'abcdefghij'),
    ).resolves.toBeUndefined();

    // Un enlace inválido se informa antes que la clave.
    await expect(servicio.restablecerClave('malo', '1')).rejects.toMatchObject({
      codigo: 'enlace_invalido',
    });
    // Las cuentas de prueba no cambian.
    await expect(servicio.ingresar('dueno@ejemplo.cl', 'prueba123')).resolves.toMatchObject({
      tipo: 'sesion',
    });
  });

  it('tiene mensajes en español para clave_debil y desafio_vencido', () => {
    expect(obtenerMensajeError(new ErrorSesion('clave_debil'))).toBe(
      'La contraseña debe tener al menos 10 caracteres.',
    );
    expect(obtenerMensajeError(new ErrorSesion('desafio_vencido'))).toBe(
      'Pasó mucho tiempo. Vuelve a ingresar tu correo y contraseña.',
    );
  });
});
