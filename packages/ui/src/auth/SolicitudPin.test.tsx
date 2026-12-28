import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLAVE_ULTIMA_PERSONA,
  ErrorPin,
  SolicitudPin,
  usePin,
  type AccionSensible,
  type ServicioDispositivo,
} from './index';
import { crearServicioDispositivoSimulado } from './simulado';

function crearServicioStub(sobreescribir: Partial<ServicioDispositivo> = {}): ServicioDispositivo {
  return {
    obtenerDispositivo: vi.fn(async () => ({
      id: 'disp-1',
      nombreLocal: 'Local de prueba',
      nombreCaja: 'Caja 1',
    })),
    listarCajas: vi.fn(async () => []),
    vincular: vi.fn(),
    listarPersonas: vi.fn(async () => [
      { id: 'persona-camila', nombre: 'Camila' },
      { id: 'persona-diego', nombre: 'Diego' },
    ]),
    verificarPin: vi.fn(async () => ({
      tokenAccion: 'tok-accion-secreto-999',
      venceEn: new Date(Date.now() + 120_000).toISOString(),
    })),
    ...sobreescribir,
  };
}

describe('SolicitudPin y TecladoPin', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  it('recuerda solo el id de la última persona en localStorage y no expone PIN ni token', async () => {
    const servicio = crearServicioDispositivoSimulado({ demoraMs: 0 });
    const onResultado = vi.fn();

    const { container } = render(
      <SolicitudPin
        abierto
        accion="cobrar"
        servicioDispositivo={servicio}
        onResultado={onResultado}
      />,
    );

    const dialogo = await screen.findByRole('dialog');
    expect(dialogo.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Tu PIN para cobrar' })).toBeTruthy();

    fireEvent.click(await screen.findByRole('button', { name: 'Camila' }));

    fireEvent.click(screen.getByRole('button', { name: '1' }));
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    fireEvent.click(screen.getByRole('button', { name: '3' }));
    fireEvent.click(screen.getByRole('button', { name: '4' }));

    await waitFor(() => {
      expect(onResultado).toHaveBeenCalledTimes(1);
    });

    const tokenDevuelto = onResultado.mock.calls[0][0] as string;
    expect(typeof tokenDevuelto).toBe('string');
    expect(tokenDevuelto.length).toBeGreaterThan(0);

    // localStorage contiene solo el id de la última persona
    expect(window.localStorage.getItem(CLAVE_ULTIMA_PERSONA)).toBe('persona-camila');
    const todoLocal = JSON.stringify(window.localStorage);
    const todoSesion = JSON.stringify(window.sessionStorage);
    expect(todoLocal).not.toContain('Camila');
    expect(todoLocal).not.toContain('1234');
    expect(todoLocal).not.toContain(tokenDevuelto);
    expect(todoSesion).not.toContain('1234');
    expect(todoSesion).not.toContain(tokenDevuelto);
    expect(window.location.href).not.toContain('1234');
    expect(window.location.href).not.toContain(tokenDevuelto);
    expect(container.textContent).not.toContain(tokenDevuelto);
  });

  it('preselecciona la última persona recordada y permite ignorarla si ya no está', async () => {
    window.localStorage.setItem(CLAVE_ULTIMA_PERSONA, 'persona-camila');
    const servicio = crearServicioDispositivoSimulado({ demoraMs: 0 });

    const { unmount } = render(
      <SolicitudPin
        abierto
        accion="abrir_caja"
        servicioDispositivo={servicio}
        onResultado={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cambiar persona' })).toBeTruthy();
      expect(screen.getByText('Camila')).toBeTruthy();
    });
    unmount();

    // Si el id ya no está en la lista, se ignora y pide elegir
    window.localStorage.setItem(CLAVE_ULTIMA_PERSONA, 'persona-eliminada');
    render(
      <SolicitudPin
        abierto
        accion="abrir_caja"
        servicioDispositivo={servicio}
        onResultado={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Camila' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Diego' })).toBeTruthy();
    });
  });

  it('al cuarto dígito verifica una sola vez incluso con doble toque', async () => {
    let resolver!: (valor: { tokenAccion: string; venceEn: string }) => void;
    const verificarPin = vi.fn(
      () =>
        new Promise<{ tokenAccion: string; venceEn: string }>((resolve) => {
          resolver = resolve;
        }),
    );
    const servicio = crearServicioStub({ verificarPin });
    const onResultado = vi.fn();

    render(
      <SolicitudPin
        abierto
        accion="cobrar"
        servicioDispositivo={servicio}
        onResultado={onResultado}
      />,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Camila' }));
    fireEvent.click(screen.getByRole('button', { name: '1' }));
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    fireEvent.click(screen.getByRole('button', { name: '3' }));
    const boton4 = screen.getByRole('button', { name: '4' });
    fireEvent.click(boton4);
    fireEvent.click(boton4);

    expect(verificarPin).toHaveBeenCalledTimes(1);

    resolver({
      tokenAccion: 'tok-unico',
      venceEn: new Date(Date.now() + 120_000).toISOString(),
    });
    await waitFor(() => {
      expect(onResultado).toHaveBeenCalledWith('tok-unico');
    });
  });

  it('limpia los dígitos en PIN incorrecto, bloquea al 5° error y deja entrar a otra persona', async () => {
    const servicio = crearServicioDispositivoSimulado({ demoraMs: 0 });
    const onResultado = vi.fn();

    render(
      <SolicitudPin
        abierto
        accion="cobrar"
        servicioDispositivo={servicio}
        onResultado={onResultado}
      />,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Camila' }));

    const ingresarPin = (digitos: string) => {
      for (const d of digitos) {
        fireEvent.click(screen.getByRole('button', { name: d }));
      }
    };

    // Primer error: limpia y avisa
    ingresarPin('9999');
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/incorrecto/i);
    });
    expect(screen.getByText('0 de 4 dígitos ingresados')).toBeTruthy();

    // Siguientes 4 errores -> bloqueo en el 5°
    for (let i = 0; i < 4; i += 1) {
      ingresarPin('9999');
      await waitFor(() => {
        expect(screen.getByText('0 de 4 dígitos ingresados')).toBeTruthy();
      });
    }

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/bloquead/i);
    });

    // Otra persona puede seguir y recibir el mensaje de sin permiso (Diego es solo cocina)
    fireEvent.click(screen.getByRole('button', { name: 'Elegir otra persona' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Diego' }));
    ingresarPin('2345');

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(
        /No tienes permiso para esto\. Pide ayuda a alguien de caja o al administrador\./,
      );
    });
    expect(onResultado).not.toHaveBeenCalled();
  });

  it('funciona con teclado físico (números, Backspace, Escape) y Cancelar devuelve null', async () => {
    const servicio = crearServicioDispositivoSimulado({ demoraMs: 0 });
    const onResultado = vi.fn();

    render(
      <SolicitudPin
        abierto
        accion="anular"
        servicioDispositivo={servicio}
        onResultado={onResultado}
      />,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Camila' }));
    expect(screen.getByRole('heading', { name: 'Tu PIN para anular' })).toBeTruthy();

    fireEvent.keyDown(window, { key: '1' });
    fireEvent.keyDown(window, { key: '2' });
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(screen.getByText('1 de 4 dígitos ingresados')).toBeTruthy();

    fireEvent.keyDown(window, { key: '2' });
    fireEvent.keyDown(window, { key: '3' });
    fireEvent.keyDown(window, { key: '4' });

    await waitFor(() => {
      expect(onResultado).toHaveBeenCalledTimes(1);
    });

    // Escape devuelve null
    onResultado.mockClear();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onResultado).toHaveBeenCalledWith(null);
  });
});

describe('SolicitudPin: reintento inmediato y respuestas atrasadas', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * Observa el DOM y, en el instante exacto en que aparecen la alerta de error y
   * "0 de 4 dígitos ingresados", ejecuta `marcar`. Un MutationObserver corre como
   * microtarea justo después de pintar, antes de los efectos pasivos de React.
   * No se usa fireEvent ni act() porque ocultarían la ventana del error.
   */
  function alAparecerErrorYTecladoLimpio(marcar: () => void): () => void {
    let disparado = false;
    const observador = new MutationObserver(() => {
      if (disparado) return;
      const hayAlerta = document.querySelector('[role="alert"]') !== null;
      const hayLimpio = Array.from(document.querySelectorAll('[role="status"]')).some(
        (el) => el.textContent === '0 de 4 dígitos ingresados',
      );
      if (hayAlerta && hayLimpio) {
        disparado = true;
        observador.disconnect();
        marcar();
      }
    });
    observador.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observador.disconnect();
  }

  function boton(nombre: string): HTMLButtonElement {
    const encontrado = Array.from(document.querySelectorAll('button')).find(
      (el) => el.textContent === nombre,
    );
    if (!encontrado) throw new Error(`No se encontró el botón ${nombre}`);
    return encontrado;
  }

  function servicioConUnErrorYLuegoPendiente() {
    const verificarPin = vi
      .fn<ServicioDispositivo['verificarPin']>()
      .mockRejectedValueOnce(new ErrorPin('pin_incorrecto'))
      .mockImplementation(() => new Promise(() => {}));
    return { servicio: crearServicioStub({ verificarPin }), verificarPin };
  }

  it('con toque: los dígitos marcados justo tras un PIN incorrecto no se pierden', async () => {
    const { servicio, verificarPin } = servicioConUnErrorYLuegoPendiente();
    render(
      <SolicitudPin abierto accion="cobrar" servicioDispositivo={servicio} onResultado={vi.fn()} />,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Camila' }));

    const detener = alAparecerErrorYTecladoLimpio(() => {
      for (const d of '5678') boton(d).click();
    });

    for (const d of '9999') fireEvent.click(screen.getByRole('button', { name: d }));

    await waitFor(() => {
      expect(verificarPin).toHaveBeenCalledTimes(2);
    });
    detener();
  });

  it('con teclado físico: los dígitos marcados justo tras un PIN incorrecto no se pierden', async () => {
    const { servicio, verificarPin } = servicioConUnErrorYLuegoPendiente();
    render(
      <SolicitudPin abierto accion="cobrar" servicioDispositivo={servicio} onResultado={vi.fn()} />,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Camila' }));

    const detener = alAparecerErrorYTecladoLimpio(() => {
      for (const key of '5678') window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    });

    for (const d of '9999') fireEvent.click(screen.getByRole('button', { name: d }));

    await waitFor(() => {
      expect(verificarPin).toHaveBeenCalledTimes(2);
    });
    detener();
  });

  it('usePin: la respuesta atrasada de un pedido cancelado no resuelve el pedido siguiente', async () => {
    let resolverPrimera!: (valor: { tokenAccion: string; venceEn: string }) => void;
    const verificarPin = vi
      .fn<ServicioDispositivo['verificarPin']>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolverPrimera = resolve;
          }),
      )
      .mockImplementation(() => new Promise(() => {}));
    const servicio = crearServicioStub({ verificarPin });

    let pedirPin!: (accion: AccionSensible) => Promise<string | null>;
    function Arnes() {
      const resultado = usePin({ servicioDispositivo: servicio });
      pedirPin = resultado.pedirPin;
      return <>{resultado.dialogoPin}</>;
    }
    render(<Arnes />);

    let primero!: Promise<string | null>;
    act(() => {
      primero = pedirPin('cobrar');
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Camila' }));
    for (const d of '1234') fireEvent.click(screen.getByRole('button', { name: d }));
    expect(verificarPin).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await primero).toBeNull();

    let segundoResuelto = false;
    let segundoValor: string | null | undefined;
    act(() => {
      void pedirPin('anular').then((valor) => {
        segundoResuelto = true;
        segundoValor = valor;
      });
    });
    expect(await screen.findByRole('heading', { name: 'Tu PIN para anular' })).toBeTruthy();

    await act(async () => {
      resolverPrimera({
        tokenAccion: 'token-de-la-primera-verificacion',
        venceEn: new Date(Date.now() + 120_000).toISOString(),
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(segundoResuelto).toBe(false);
    expect(segundoValor).toBeUndefined();
    expect(screen.getByRole('heading', { name: 'Tu PIN para anular' })).toBeTruthy();
  });
});
