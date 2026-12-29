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
    expect(screen.getByRole('heading', { level: 1, name: 'Carteles QR' })).toBeTruthy();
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

  it('busca en las páginas al entrar directo a /personal/ID y avisa si no existe', async () => {
    const { crearServicioPersonalSimulado } = await import('./personal/simulado');
    const servicioPersonal = crearServicioPersonalSimulado({ demoraMs: 0 });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    // persona-12 está en la segunda página
    window.history.replaceState(null, '', '/personal/persona-12');
    const { unmount } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioPersonal={servicioPersonal} />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Editar a Javiera' })).toBeTruthy();
    });
    unmount();

    // ID inexistente
    window.history.replaceState(null, '', '/personal/no-existe');
    render(
      <AplicacionAdmin servicio={servicioSesion} servicioPersonal={servicioPersonal} />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'No encontramos a esta persona' }),
      ).toBeTruthy();
    });
  });

  it('crea una persona con correo desde /personal/nuevo y vuelve a la lista con el aviso', async () => {
    const { crearServicioPersonalSimulado } = await import('./personal/simulado');
    const servicioPersonal = crearServicioPersonalSimulado({ demoraMs: 0 });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/personal');
    render(
      <AplicacionAdmin servicio={servicioSesion} servicioPersonal={servicioPersonal} />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Agregar persona' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar persona' }));
    expect(window.location.pathname).toBe('/personal/nuevo');

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Martín Demo' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Despacho' }));
    fireEvent.change(screen.getByLabelText('Correo (opcional)'), {
      target: { value: 'martin@ejemplo.cl' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar persona' }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/personal');
      expect(screen.getByRole('status').textContent).toBe(
        'Agregamos a Martín Demo. Enviamos la invitación a martin@ejemplo.cl.',
      );
    });
  });

  it('muestra "El servicio no está disponible por ahora." en Personal sin servicioPersonal', async () => {
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/personal');
    render(<AplicacionAdmin servicio={servicioSesion} servicioPersonal={null} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Personal' })).toBeTruthy();
      expect(screen.getByText('El servicio no está disponible por ahora.')).toBeTruthy();
    });
  });

  it('trata una ruta con porcentaje mal formado (/personal/%E0) como persona no encontrada', async () => {
    const { crearServicioPersonalSimulado } = await import('./personal/simulado');
    const servicioPersonal = crearServicioPersonalSimulado({ demoraMs: 0 });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/personal/%E0');
    render(
      <AplicacionAdmin servicio={servicioSesion} servicioPersonal={servicioPersonal} />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'No encontramos a esta persona' }),
      ).toBeTruthy();
    });
  });

  it('busca productos en páginas al entrar directo a /carta/productos/ID y maneja ruta mal formada', async () => {
    const { crearServicioMenuSimulado } = await import('./menu/simulado');
    const servicioMenu = crearServicioMenuSimulado({ demoraMs: 0 });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/carta/productos/prod-15');
    const { unmount } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Editar Producto Carta 15' }),
      ).toBeTruthy();
    });
    unmount();

    window.history.replaceState(null, '', '/carta/productos/%E0');
    render(<AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'No encontramos este producto' }),
      ).toBeTruthy();
    });
  });

  it('muestra "El servicio no está disponible por ahora." en Carta sin servicioMenu', async () => {
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/carta');
    render(<AplicacionAdmin servicio={servicioSesion} servicioMenu={null} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Carta' })).toBeTruthy();
      expect(screen.getByText('El servicio no está disponible por ahora.')).toBeTruthy();
    });
  });

  it('navega entre pestañas Productos y Opciones, busca grupos en páginas y maneja ruta mal formada', async () => {
    const { crearServicioMenuSimulado } = await import('./menu/simulado');
    const servicioMenu = crearServicioMenuSimulado({ demoraMs: 0 });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/carta');
    const { unmount } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />,
    );

    const tabProductos = await screen.findByRole('link', { name: 'Productos' });
    const tabOpciones = screen.getByRole('link', { name: 'Opciones' });
    expect(tabProductos.getAttribute('aria-current')).toBe('page');
    expect(tabOpciones.getAttribute('aria-current')).toBeNull();

    fireEvent.click(tabOpciones);
    expect(window.location.pathname).toBe('/carta/opciones');
    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Opciones' }).getAttribute('aria-current')).toBe('page');
      expect(screen.getByText('Tamaño')).toBeTruthy();
    });

    // Navegar a crear grupo, guardar y comprobar aviso + foco en h1
    fireEvent.click(screen.getByRole('button', { name: 'Agregar grupo' }));
    expect(window.location.pathname).toBe('/carta/opciones/nuevo');
    fireEvent.change(screen.getByLabelText('Nombre del grupo'), {
      target: { value: 'Extras Prueba' },
    });
    fireEvent.change(screen.getByLabelText('Nombre de opción 1'), {
      target: { value: 'Extra Uno' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear grupo' }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/carta/opciones');
      expect(screen.getByRole('status').textContent).toBe(
        'Agregamos el grupo Extras Prueba.',
      );
      expect(document.activeElement).toBe(
        screen.getByRole('heading', { level: 1, name: 'Carta' }),
      );
    });
    unmount();

    // Entrada directa a un grupo en la página 2
    window.history.replaceState(null, '', '/carta/opciones/grp-12');
    const { unmount: unmount2 } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />,
    );
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Editar Grupo Extra 12' }),
      ).toBeTruthy();
    });
    unmount2();

    // Ruta mal formada
    window.history.replaceState(null, '', '/carta/opciones/%E0');
    render(<AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />);
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'No encontramos este grupo' }),
      ).toBeTruthy();
    });
  });

  it('navega a Combos y promociones, crea combo, bloquea cruce producto/combo y maneja rutas directas', async () => {
    const { crearServicioMenuSimulado } = await import('./menu/simulado');
    const servicioMenu = crearServicioMenuSimulado({
      demoraMs: 0,
      ahora: () => new Date('2026-12-28T15:00:00Z'),
    });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/carta');
    const { unmount } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />,
    );

    const tabCombos = await screen.findByRole('link', { name: 'Combos y promociones' });
    fireEvent.click(tabCombos);
    expect(window.location.pathname).toBe('/carta/combos');
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: 'Combos y promociones' }).getAttribute('aria-current'),
      ).toBe('page');
      expect(screen.getByText('Combo Demo Uno')).toBeTruthy();
    });

    // Crear combo
    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));
    expect(window.location.pathname).toBe('/carta/combos/nuevo');
    fireEvent.change(await screen.findByLabelText('Nombre'), {
      target: { value: 'Combo Especial' },
    });
    fireEvent.change(screen.getByLabelText('Qué trae'), {
      target: { value: '2 sándwiches + bebida' },
    });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '9900' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/carta/combos');
      expect(screen.getByRole('status').textContent).toBe(
        'Agregamos Combo Especial a tus combos.',
      );
      expect(document.activeElement).toBe(
        screen.getByRole('heading', { level: 1, name: 'Carta' }),
      );
    });
    unmount();

    // Producto común en /carta/combos/ID -> No encontramos este combo
    window.history.replaceState(null, '', '/carta/combos/prod-1');
    const { unmount: unmount2 } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />,
    );
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'No encontramos este combo' }),
      ).toBeTruthy();
    });
    unmount2();

    // Combo en /carta/productos/ID -> No encontramos este producto
    window.history.replaceState(null, '', '/carta/productos/combo-1');
    const { unmount: unmount3 } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />,
    );
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'No encontramos este producto' }),
      ).toBeTruthy();
    });
    unmount3();

    // Ruta mal formada en combos
    window.history.replaceState(null, '', '/carta/combos/%E0');
    const { unmount: unmount4 } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />,
    );
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'No encontramos este combo' }),
      ).toBeTruthy();
    });
    unmount4();

    // Combo en página 2
    window.history.replaceState(null, '', '/carta/combos/combo-12');
    render(<AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />);
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Editar Combo Demo 12' }),
      ).toBeTruthy();
    });
  });

  it('no comparte el estado del formulario al pasar de /carta/productos/nuevo a /carta/combos/nuevo', async () => {
    const { crearServicioMenuSimulado } = await import('./menu/simulado');
    const servicioMenu = crearServicioMenuSimulado({ demoraMs: 0 });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/carta/productos/nuevo');
    render(<AplicacionAdmin servicio={servicioSesion} servicioMenu={servicioMenu} />);

    const nombreProducto = (await screen.findByLabelText('Nombre')) as HTMLInputElement;
    fireEvent.change(nombreProducto, { target: { value: 'Producto Temporal' } });
    expect(nombreProducto.value).toBe('Producto Temporal');

    // Simula navegación con Atrás/Adelante hacia /carta/combos/nuevo
    window.history.pushState(null, '', '/carta/combos/nuevo');
    window.dispatchEvent(new PopStateEvent('popstate'));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Agregar combo' })).toBeTruthy();
    });
    expect((screen.getByLabelText('Nombre') as HTMLInputElement).value).toBe('');
  });

  it('muestra el cartel QR en /mesas con el servicio de locales simulado y aviso sin servicio', async () => {
    const { crearServicioLocalSimulado } = await import('./local/simulado');
    const servicioLocal = crearServicioLocalSimulado({ demoraMs: 0 });
    const servicioSesion: ServicioSesion = {
      ingresar: vi.fn(),
      verificarSegundoFactor: vi.fn(),
      refrescar: vi.fn(async () => ({
        tokenAcceso: 'tok-admin',
        venceEn: new Date(Date.now() + 300_000).toISOString(),
        perfil: {
          nombre: 'Dueño Demo',
          esPlataforma: false,
          roles: ['administracion'],
          nombreNegocio: 'Local de prueba',
        },
      })),
      salir: vi.fn(async () => undefined),
      pedirRecuperacion: vi.fn(async () => undefined),
      restablecerClave: vi.fn(async () => undefined),
      aceptarInvitacion: vi.fn(async () => undefined),
    };

    window.history.replaceState(null, '', '/mesas');
    const { unmount } = render(
      <AplicacionAdmin servicio={servicioSesion} servicioLocal={null} />,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Carteles QR' })).toBeTruthy();
      expect(screen.getByText('El servicio no está disponible por ahora.')).toBeTruthy();
    });
    unmount();

    render(<AplicacionAdmin servicio={servicioSesion} servicioLocal={servicioLocal} />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 2, name: 'Escanea y pide' })).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Abrir la carta' }).getAttribute('href')).toBe(
        'https://ejemplo.cl/local-centro',
      );
    });
  });
});
