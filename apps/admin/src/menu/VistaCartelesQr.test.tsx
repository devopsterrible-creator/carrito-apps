import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Local, ServicioLocal } from '../local/tipos';
import { ErrorLocal } from '../local/tipos';
import { VistaCartelesQr } from './VistaCartelesQr';

const LOCAL_UNO: Local = {
  id: 'loc-1',
  nombre: 'Local Centro',
  direccion: 'Calle Demo 123',
  urlCarta: 'https://ejemplo.cl/local-centro',
  logoUrl: null,
  colorMarca: '#c2410c',
  expiraPagoMin: 15,
  whatsappActivo: false,
};

const LOCAL_DOS: Local = {
  id: 'loc-2',
  nombre: 'Local Norte',
  direccion: 'Avenida Demo 456',
  urlCarta: 'https://ejemplo.cl/local-norte',
  logoUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  colorMarca: '#0f766e',
  expiraPagoMin: 15,
  whatsappActivo: true,
};

describe('VistaCartelesQr', () => {
  const tituloOriginal = 'Brassa · Administración';
  let printOriginal: typeof window.print | undefined;

  beforeEach(() => {
    document.title = tituloOriginal;
    printOriginal = window.print;
  });

  afterEach(() => {
    cleanup();
    document.title = tituloOriginal;
    if (printOriginal === undefined) {
      delete (window as { print?: typeof window.print }).print;
    } else {
      Object.defineProperty(window, 'print', {
        configurable: true,
        writable: true,
        value: printOriginal,
      });
    }
    vi.restoreAllMocks();
  });

  const obtenerVistaPrevia = () =>
    document.querySelector<HTMLElement>('[data-cartel-variante="vista"]')!;

  it('CA_T05.1: muestra el QR con la urlCarta exacta del local elegido y cambia al elegir otro local', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({
        elementos: [LOCAL_UNO, LOCAL_DOS],
        siguiente: null,
      })),
    };

    try {
      render(<VistaCartelesQr servicio={servicio} />);

      expect(screen.getByRole('heading', { level: 1, name: 'Carteles QR' })).toBeTruthy();

      const selector = await screen.findByLabelText('Local');
      const vista = obtenerVistaPrevia();
      expect(within(vista).getByText('Escanea y pide')).toBeTruthy();
      expect(within(vista).getByText('https://ejemplo.cl/local-centro')).toBeTruthy();
      expect(screen.queryByText(/Pide la carta por WhatsApp/i)).toBeNull();

      const portal = document.querySelector('.cartel-qr-hoja-impresion');
      expect(portal?.getAttribute('aria-hidden')).toBe('true');

      const enlace = screen.getByRole('link', { name: 'Abrir la carta' });
      expect(enlace.getAttribute('href')).toBe('https://ejemplo.cl/local-centro');
      expect(enlace.getAttribute('target')).toBe('_blank');
      expect(enlace.getAttribute('rel')).toBe('noopener noreferrer');

      // El QR visible no debe estar duplicado para lectores de pantalla
      const qrsAccesibles = screen.getAllByRole('img', {
        name: /Código QR de la carta/i,
      });
      expect(qrsAccesibles).toHaveLength(1);
      expect(qrsAccesibles[0].getAttribute('data-qr-valor')).toBe(
        'https://ejemplo.cl/local-centro',
      );

      // Cambiar al segundo local (incluso con whatsappActivo true, no muestra cartel de WhatsApp)
      fireEvent.change(selector, { target: { value: 'loc-2' } });

      await waitFor(() => {
        expect(within(obtenerVistaPrevia()).getByText('https://ejemplo.cl/local-norte')).toBeTruthy();
      });
      const qrActualizado = screen.getByRole('img', {
        name: /Código QR de la carta/i,
      });
      expect(qrActualizado.getAttribute('data-qr-valor')).toBe(
        'https://ejemplo.cl/local-norte',
      );
      expect(screen.queryByText(/Pide la carta por WhatsApp/i)).toBeNull();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('con un solo local no muestra selector y ante urlCarta inválida (ej. javascript:) oculta QR, enlace y botón', async () => {
    const localInvalido: Local = {
      ...LOCAL_UNO,
      urlCarta: 'javascript:alert(1)',
    };
    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({
        elementos: [localInvalido],
        siguiente: null,
      })),
    };

    render(<VistaCartelesQr servicio={servicio} />);

    await waitFor(() => {
      expect(
        screen.getByText('No pudimos leer la dirección de la carta de este local.'),
      ).toBeTruthy();
    });
    expect(screen.queryByLabelText('Local')).toBeNull();
    expect(screen.queryByRole('img', { name: /Código QR/i })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Abrir la carta' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Imprimir cartel' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });

  it('imprime una sola vez aunque haya doble clic y devuelve el título original del documento', async () => {
    const printMock = vi.fn(() => {
      expect(document.title).toBe('Cartel QR - Local Centro');
      window.dispatchEvent(new Event('afterprint'));
    });
    Object.defineProperty(window, 'print', {
      configurable: true,
      writable: true,
      value: printMock,
    });

    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({
        elementos: [LOCAL_UNO],
        siguiente: null,
      })),
    };

    render(<VistaCartelesQr servicio={servicio} />);

    const boton = await screen.findByRole('button', { name: 'Imprimir cartel' });
    fireEvent.click(boton);
    fireEvent.click(boton);

    await waitFor(() => {
      expect(printMock).toHaveBeenCalledTimes(1);
      expect(document.title).toBe(tituloOriginal);
    });
  });

  it('si el logo falla se muestra sin imagen rota y si colorMarca es inválido usa el color de la app', async () => {
    const localLogoRoto: Local = {
      ...LOCAL_UNO,
      logoUrl: 'https://ejemplo.cl/logo-roto.png',
      colorMarca: 'no-es-hex',
    };
    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({
        elementos: [localLogoRoto],
        siguiente: null,
      })),
    };

    render(<VistaCartelesQr servicio={servicio} />);

    await waitFor(() => {
      expect(obtenerVistaPrevia()).toBeTruthy();
    });
    const vista = obtenerVistaPrevia();
    const logo = within(vista).getByAltText('Logo de Local Centro');
    fireEvent.error(logo);

    await waitFor(() => {
      expect(within(vista).queryByAltText('Logo de Local Centro')).toBeNull();
    });
    expect(within(vista).getByText('Escanea y pide')).toBeTruthy();
    expect(vista.getAttribute('data-color-franja')).not.toBe('no-es-hex');
  });

  it('una respuesta atrasada de listarLocales no pisa el resultado más reciente', async () => {
    let resolverPrimera!: (valor: { elementos: Local[]; siguiente: null }) => void;
    let resolverSegunda!: (valor: { elementos: Local[]; siguiente: null }) => void;

    const listarLocales = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolverPrimera = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolverSegunda = resolve;
          }),
      );

    const servicio: ServicioLocal = { listarLocales };
    const { rerender } = render(<VistaCartelesQr servicio={servicio} />);

    // Cambia la instancia del servicio para disparar una segunda carga antes de que llegue la primera
    const servicioNuevo: ServicioLocal = { listarLocales };
    rerender(<VistaCartelesQr servicio={servicioNuevo} />);
    await waitFor(() => {
      expect(listarLocales).toHaveBeenCalledTimes(2);
    });

    // La segunda termina primero con Local Norte
    resolverSegunda({ elementos: [LOCAL_DOS], siguiente: null });
    await waitFor(() => {
      expect(within(obtenerVistaPrevia()).getByText('Local Norte')).toBeTruthy();
    });

    // La primera llega atrasada con Local Centro -> no pisa Local Norte
    resolverPrimera({ elementos: [LOCAL_UNO], siguiente: null });
    await Promise.resolve();
    expect(within(obtenerVistaPrevia()).getByText('Local Norte')).toBeTruthy();
    expect(within(obtenerVistaPrevia()).queryByText('Local Centro')).toBeNull();
  });

  it('maneja error de carga y permite reintentar', async () => {
    const listarLocales = vi
      .fn()
      .mockRejectedValueOnce(new ErrorLocal('sin_conexion'))
      .mockResolvedValueOnce({ elementos: [LOCAL_UNO], siguiente: null });

    const servicio: ServicioLocal = { listarLocales };
    render(<VistaCartelesQr servicio={servicio} />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    await waitFor(() => {
      expect(within(obtenerVistaPrevia()).getByText('Local Centro')).toBeTruthy();
    });
  });

  it('muestra estado vacío cuando no hay locales', async () => {
    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({ elementos: [], siguiente: null })),
    };

    render(<VistaCartelesQr servicio={servicio} />);

    await waitFor(() => {
      expect(screen.getByText('Todavía no tienes locales.')).toBeTruthy();
    });
  });

  it('dos locales con el mismo logo: carga una vez, cambia de local e imprime sin esperar', async () => {
    const mismoLogo = 'https://ejemplo.cl/logo-compartido.png';
    const localA: Local = { ...LOCAL_UNO, id: 'loc-a', nombre: 'Local A', logoUrl: mismoLogo };
    const localB: Local = { ...LOCAL_DOS, id: 'loc-b', nombre: 'Local B', logoUrl: mismoLogo };
    const printMock = vi.fn();
    Object.defineProperty(window, 'print', {
      configurable: true,
      writable: true,
      value: printMock,
    });

    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({ elementos: [localA, localB], siguiente: null })),
    };

    render(<VistaCartelesQr servicio={servicio} />);
    await waitFor(() => {
      expect(obtenerVistaPrevia()).toBeTruthy();
    });

    // Dispara load una sola vez en Local A
    fireEvent.load(within(obtenerVistaPrevia()).getByAltText('Logo de Local A'));

    // Cambia a Local B (mismo logo) e imprime -> debe llamar a print sin esperar los 3 s
    fireEvent.change(screen.getByLabelText('Local'), { target: { value: 'loc-b' } });
    await waitFor(() => {
      expect(within(obtenerVistaPrevia()).getByText('Local B')).toBeTruthy();
    });

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Imprimir cartel' }));
      await Promise.resolve();
      expect(printMock).toHaveBeenCalledTimes(1);
    } finally {
      window.dispatchEvent(new Event('afterprint'));
      vi.useRealTimers();
    }
  });

  it('si el logo falla desaparece de la vista y de la hoja de impresión, e imprime sin esperar', async () => {
    const localLogoRoto: Local = {
      ...LOCAL_UNO,
      logoUrl: 'https://ejemplo.cl/logo-falla.png',
    };
    const printMock = vi.fn();
    Object.defineProperty(window, 'print', {
      configurable: true,
      writable: true,
      value: printMock,
    });

    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({ elementos: [localLogoRoto], siguiente: null })),
    };

    render(<VistaCartelesQr servicio={servicio} />);
    await waitFor(() => {
      expect(obtenerVistaPrevia()).toBeTruthy();
    });

    const vista = obtenerVistaPrevia();
    fireEvent.error(within(vista).getByAltText('Logo de Local Centro'));

    await waitFor(() => {
      expect(within(vista).queryByAltText('Logo de Local Centro')).toBeNull();
      const hoja = document.querySelector<HTMLElement>('[data-cartel-variante="impresion"]')!;
      expect(hoja.querySelector('img')).toBeNull();
    });

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Imprimir cartel' }));
      await Promise.resolve();
      expect(printMock).toHaveBeenCalledTimes(1);
    } finally {
      window.dispatchEvent(new Event('afterprint'));
      vi.useRealTimers();
    }
  });

  it('maneja window.print sin detener la página: con afterprint, sin afterprint (2 s), con error y al desmontar', async () => {
    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({ elementos: [LOCAL_UNO], siguiente: null })),
    };

    // Caso 1: con afterprint (no restaura antes del evento, doble clic llama una sola vez)
    const printMock = vi.fn();
    Object.defineProperty(window, 'print', {
      configurable: true,
      writable: true,
      value: printMock,
    });
    const { unmount } = render(<VistaCartelesQr servicio={servicio} />);
    const boton1 = await screen.findByRole('button', { name: 'Imprimir cartel' });
    fireEvent.click(boton1);
    await waitFor(() => {
      expect(printMock).toHaveBeenCalledTimes(1);
    });
    expect(document.title).toBe('Cartel QR - Local Centro');
    fireEvent.click(boton1);
    expect(printMock).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('afterprint'));
    expect(document.title).toBe(tituloOriginal);
    unmount();

    // Caso 2: sin afterprint -> restaura y libera a los 2 segundos
    printMock.mockClear();
    const { unmount: unmount2 } = render(<VistaCartelesQr servicio={servicio} />);
    const boton2 = await screen.findByRole('button', { name: 'Imprimir cartel' });
    vi.useFakeTimers();
    try {
      fireEvent.click(boton2);
      await Promise.resolve();
      expect(printMock).toHaveBeenCalledTimes(1);
      expect(document.title).toBe('Cartel QR - Local Centro');
      vi.advanceTimersByTime(1999);
      expect(document.title).toBe('Cartel QR - Local Centro');
      vi.advanceTimersByTime(1);
      expect(document.title).toBe(tituloOriginal);
    } finally {
      vi.useRealTimers();
    }
    unmount2();

    // Caso 3: window.print lanza error -> restaura y libera de inmediato
    const printError = vi.fn(() => {
      throw new Error('fallo de impresión');
    });
    Object.defineProperty(window, 'print', {
      configurable: true,
      writable: true,
      value: printError,
    });
    const { unmount: unmount3 } = render(<VistaCartelesQr servicio={servicio} />);
    const boton3 = await screen.findByRole('button', { name: 'Imprimir cartel' });
    fireEvent.click(boton3);
    await waitFor(() => {
      expect(printError).toHaveBeenCalledTimes(1);
      expect(document.title).toBe(tituloOriginal);
      expect((boton3 as HTMLButtonElement).disabled).toBe(false);
    });
    unmount3();

    // Caso 4: al desmontar antes de afterprint -> restaura título y limpia
    const printDesmontar = vi.fn();
    Object.defineProperty(window, 'print', {
      configurable: true,
      writable: true,
      value: printDesmontar,
    });
    const { unmount: unmount4 } = render(<VistaCartelesQr servicio={servicio} />);
    const boton4 = await screen.findByRole('button', { name: 'Imprimir cartel' });
    fireEvent.click(boton4);
    await waitFor(() => {
      expect(printDesmontar).toHaveBeenCalledTimes(1);
      expect(document.title).toBe('Cartel QR - Local Centro');
    });
    unmount4();
    expect(document.title).toBe(tituloOriginal);
  });

  it('recorta espacios en urlCarta para QR, texto y enlace', async () => {
    const localConEspacios: Local = {
      ...LOCAL_UNO,
      urlCarta: '  https://ejemplo.cl/local-centro  ',
    };
    const servicio: ServicioLocal = {
      listarLocales: vi.fn(async () => ({
        elementos: [localConEspacios],
        siguiente: null,
      })),
    };

    render(<VistaCartelesQr servicio={servicio} />);
    await waitFor(() => {
      expect(obtenerVistaPrevia()).toBeTruthy();
    });

    const vista = obtenerVistaPrevia();
    expect(within(vista).getByText('https://ejemplo.cl/local-centro')).toBeTruthy();
    const qr = within(vista).getByRole('img', { name: /Código QR de la carta/i });
    expect(qr.getAttribute('data-qr-valor')).toBe('https://ejemplo.cl/local-centro');
    expect(screen.getByRole('link', { name: 'Abrir la carta' }).getAttribute('href')).toBe(
      'https://ejemplo.cl/local-centro',
    );
    const qrImpresion = document.querySelector<HTMLElement>(
      '[data-cartel-variante="impresion"] svg',
    );
    expect(qrImpresion?.getAttribute('data-qr-valor')).toBe(
      'https://ejemplo.cl/local-centro',
    );
  });
});
