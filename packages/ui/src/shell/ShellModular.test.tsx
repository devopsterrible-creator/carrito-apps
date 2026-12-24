import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Tarjeta } from '../componentes/Tarjeta';
import { ShellModular } from './ShellModular';
import type { GrupoNavegacion } from './tipos';

const GRUPOS_EJEMPLO: GrupoNavegacion[] = [
  {
    titulo: 'Operación',
    items: [
      { id: 'pedidos', etiqueta: 'Pedidos' },
      { id: 'carta', etiqueta: 'Carta' },
    ],
  },
  {
    titulo: 'Negocio',
    items: [{ id: 'mesas', etiqueta: 'Mesas y QR' }],
  },
];

function simularMovil(esMovil: boolean) {
  const listeners = new Set<(evento: MediaQueryListEvent) => void>();
  const mockMatchMedia = vi.fn((query: string): MediaQueryList => ({
    matches: query.includes('max-width') ? esMovil : !esMovil,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: (_tipo: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') {
        listeners.add(listener as (evento: MediaQueryListEvent) => void);
      }
    },
    removeEventListener: (_tipo: string, listener: EventListenerOrEventListenerObject) => {
      if (typeof listener === 'function') {
        listeners.delete(listener as (evento: MediaQueryListEvent) => void);
      }
    },
    dispatchEvent: () => false,
  }));

  vi.stubGlobal('matchMedia', mockMatchMedia);
  return {
    cambiar(nuevoMovil: boolean) {
      listeners.forEach((fn) => fn({ matches: nuevoMovil } as MediaQueryListEvent));
    },
  };
}

describe('ShellModular', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renderiza header fijo de ancho completo con ruta, buscador y botones de paneles', () => {
    simularMovil(false);
    const alBuscar = vi.fn();

    render(
      <ShellModular
        tituloApp="Administración"
        ruta={['Inicio', 'Pedidos']}
        gruposNavegacion={GRUPOS_EJEMPLO}
        itemActivo="pedidos"
        placeholderBuscador="Buscar pedido o producto…"
        onBuscar={alBuscar}
      >
        <p>Contenido principal</p>
      </ShellModular>,
    );

    const header = screen.getByRole('banner');
    expect(header.className).toContain('h-header');
    expect(header.className).toContain('shrink-0');
    expect(within(header).getByText('Administración')).toBeTruthy();
    expect(within(header).getByText('/ Inicio / Pedidos')).toBeTruthy();

    expect(within(header).getByRole('button', { name: 'Mostrar u ocultar menú' })).toBeTruthy();
    expect(within(header).getByRole('button', { name: 'Ayuda' })).toBeTruthy();
    expect(within(header).getByRole('button', { name: 'Configuración del sistema' })).toBeTruthy();
    expect(within(header).getByRole('button', { name: 'Cuenta y perfil' })).toBeTruthy();

    const buscador = within(header).getByRole('searchbox', { name: 'Buscar pedido o producto…' });
    fireEvent.change(buscador, { target: { value: 'mesa 2' } });
    expect(alBuscar).toHaveBeenCalledWith('mesa 2');
  });

  it('en escritorio inicia con menú abierto y panel derecho cerrado, y reacomoda como hermanos flex', () => {
    simularMovil(false);
    const alNavegar = vi.fn();

    render(
      <ShellModular
        tituloApp="Administración"
        gruposNavegacion={GRUPOS_EJEMPLO}
        itemActivo="pedidos"
        onNavegar={alNavegar}
      >
        <p>Contenido central</p>
      </ShellModular>,
    );

    const main = screen.getByRole('main');
    const panelIzq = screen.getByLabelText('Navegación principal');
    const btnMenu = screen.getByRole('button', { name: 'Mostrar u ocultar menú' });

    expect(btnMenu.getAttribute('aria-expanded')).toBe('true');
    expect(panelIzq.parentElement).toBe(main.parentElement);
    expect(main.className).toContain('flex-1');
    expect(main.className).toContain('min-w-0');
    expect(panelIzq.className).toContain('shrink-0');
    expect(panelIzq.className).toContain('overflow-hidden');
    expect(panelIzq.className).toContain('superficie-vidrio');
    expect(panelIzq.className).toContain('border');
    expect(panelIzq.className).toContain('border-borde');
    expect(panelIzq.querySelector('.scroll-fino.overflow-y-auto')).toBeTruthy();
    expect(screen.queryByLabelText('Panel de información')).toBeNull();

    const enlacePedidos = within(panelIzq).getByRole('button', { name: 'Pedidos' });
    expect(enlacePedidos.className).toContain('bg-marca-suave');
    expect(enlacePedidos.className).toContain('text-marca-texto');

    fireEvent.click(within(panelIzq).getByRole('button', { name: 'Carta' }));
    expect(alNavegar).toHaveBeenCalledWith('carta');

    fireEvent.click(btnMenu);
    expect(btnMenu.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByLabelText('Navegación principal')).toBeNull();

    fireEvent.click(btnMenu);
    expect(btnMenu.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByLabelText('Navegación principal')).toBeTruthy();
  });

  it('abre y cierra el panel derecho con sus 5 pestañas y atribución a Preline UI en Acerca de', () => {
    simularMovil(false);

    render(
      <ShellModular
        tituloApp="Plataforma"
        gruposNavegacion={GRUPOS_EJEMPLO}
        contenidoPaneles={{
          perfil: <p>Datos del perfil</p>,
          cuenta: <p>Resumen de cuenta</p>,
          sistema: <p>Preferencias del sistema</p>,
          ayuda: <p>Preguntas frecuentes</p>,
          acerca: <p>Versión BETA</p>,
        }}
      >
        <p>Contenido central</p>
      </ShellModular>,
    );

    const main = screen.getByRole('main');
    fireEvent.click(screen.getByRole('button', { name: 'Ayuda' }));

    const panelDer = screen.getByLabelText('Panel de información');
    expect(panelDer.parentElement).toBe(main.parentElement);
    expect(panelDer.className).toContain('shrink-0');
    expect(panelDer.className).toContain('overflow-hidden');
    expect(panelDer.className).toContain('superficie-vidrio');
    expect(panelDer.className).toContain('border');
    expect(panelDer.className).toContain('border-borde');
    expect(panelDer.querySelector('.scroll-fino.overflow-y-auto')).toBeTruthy();

    const listaTabs = within(panelDer).getByRole('tablist');
    expect(listaTabs.className).toContain('flex-wrap');
    expect(listaTabs.className).not.toContain('overflow-x-auto');
    expect(within(panelDer).getByRole('tabpanel')).toBeTruthy();
    expect(within(panelDer).getByText('Preguntas frecuentes')).toBeTruthy();

    const pestanas = within(panelDer).getAllByRole('tab').map((t) => t.textContent);
    expect(pestanas).toEqual(['Perfil', 'Cuenta', 'Sistema', 'Ayuda', 'Acerca de']);

    fireEvent.click(within(panelDer).getByRole('tab', { name: 'Perfil' }));
    expect(within(panelDer).getByText('Datos del perfil')).toBeTruthy();

    fireEvent.click(within(panelDer).getByRole('tab', { name: 'Cuenta' }));
    expect(within(panelDer).getByText('Resumen de cuenta')).toBeTruthy();

    fireEvent.click(within(panelDer).getByRole('tab', { name: 'Sistema' }));
    expect(within(panelDer).getByText('Preferencias del sistema')).toBeTruthy();

    fireEvent.click(within(panelDer).getByRole('tab', { name: 'Acerca de' }));
    expect(within(panelDer).getByText('Versión BETA')).toBeTruthy();
    const enlacePreline = within(panelDer).getByRole('link', { name: 'Preline UI' }) as HTMLAnchorElement;
    expect(enlacePreline.getAttribute('href')).toBe('https://github.com/htmlstreamofficial/preline');
    expect(enlacePreline.getAttribute('rel')).toContain('noopener');

    fireEvent.click(within(panelDer).getByRole('button', { name: 'Cerrar panel' }));
    expect(screen.queryByLabelText('Panel de información')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Configuración del sistema' }));
    expect(screen.getByLabelText('Panel de información')).toBeTruthy();
    expect(within(screen.getByLabelText('Panel de información')).getByText('Preferencias del sistema')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Configuración del sistema' }));
    expect(screen.queryByLabelText('Panel de información')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Cuenta y perfil' }));
    expect(within(screen.getByLabelText('Panel de información')).getByText('Resumen de cuenta')).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByLabelText('Panel de información')).toBeNull();
  });

  it('en celular ambos paneles inician cerrados, se superponen y se cierran con su botón o con Escape', () => {
    simularMovil(true);

    render(
      <ShellModular
        tituloApp="Administración"
        gruposNavegacion={GRUPOS_EJEMPLO}
      >
        <p>Vista móvil</p>
      </ShellModular>,
    );

    expect(screen.queryByLabelText('Navegación principal')).toBeNull();
    expect(screen.queryByLabelText('Panel de información')).toBeNull();

    const btnMenu = screen.getByRole('button', { name: 'Mostrar u ocultar menú' });
    expect(btnMenu.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(btnMenu);
    const panelIzq = screen.getByLabelText('Navegación principal');
    expect(panelIzq.className).toContain('max-md:absolute');
    expect(panelIzq.className).toContain('overflow-hidden');

    fireEvent.click(within(panelIzq).getByRole('button', { name: 'Cerrar menú' }));
    expect(screen.queryByLabelText('Navegación principal')).toBeNull();

    fireEvent.click(btnMenu);
    expect(screen.getByLabelText('Navegación principal')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByLabelText('Navegación principal')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Ayuda' }));
    const panelDer = screen.getByLabelText('Panel de información');
    expect(panelDer.className).toContain('max-md:absolute');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByLabelText('Panel de información')).toBeNull();
  });

  it('exige borde de 1 px (--color-borde) en todas las tarjetas flotantes del shell', () => {
    simularMovil(false);

    render(
      <ShellModular tituloApp="Brassa" gruposNavegacion={GRUPOS_EJEMPLO}>
        <Tarjeta as="section" vidrio data-testid="tarjeta-central">
          <h1>Resumen</h1>
        </Tarjeta>
      </ShellModular>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ayuda' }));

    const tarjetas = [
      screen.getByLabelText('Navegación principal'),
      screen.getByLabelText('Panel de información'),
      screen.getByTestId('tarjeta-central'),
    ];

    for (const tarjeta of tarjetas) {
      const clases = tarjeta.className.split(/\s+/);
      expect(clases).toContain('border');
      expect(clases).toContain('border-borde');
    }
  });
});
