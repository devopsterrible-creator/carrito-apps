import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServicioDispositivo, ServicioSesion } from '@carrito/ui/auth';
import {
  PanelPruebasPinSimulado,
  crearServicioDispositivoSimulado,
  crearServicioSesionSimulado,
} from '@carrito/ui/auth/simulado';
import { AplicacionOperacion } from './AplicacionOperacion';

describe('AplicacionOperacion', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('CA_T02.1: con el equipo vinculado, mirar Operación no pide PIN y cada acción sensible sí', async () => {
    const verificarPin = vi.fn(async () => ({
      tokenAccion: 'tok-accion-123',
      venceEn: new Date(Date.now() + 120_000).toISOString(),
    }));
    const listarPersonas = vi.fn(async () => [{ id: 'persona-camila', nombre: 'Camila' }]);
    const servicioDispositivo: ServicioDispositivo = {
      obtenerDispositivo: vi.fn(async () => ({
        id: 'disp-1',
        nombreLocal: 'Local de prueba',
        nombreCaja: 'Caja 1',
      })),
      listarCajas: vi.fn(async () => []),
      vincular: vi.fn(),
      listarPersonas,
      verificarPin,
    };
    const servicioSesion: ServicioSesion = crearServicioSesionSimulado({ demoraMs: 0 });

    render(
      <AplicacionOperacion
        servicioSesion={servicioSesion}
        servicioDispositivo={servicioDispositivo}
        renderPanelPruebas={(pedirPin) => <PanelPruebasPinSimulado pedirPin={pedirPin} />}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Local de prueba')).toBeTruthy();
      expect(screen.getByText('Caja 1')).toBeTruthy();
      expect(screen.getByText('La caja se construye en APP-H12.')).toBeTruthy();
    });

    // Mirar la pantalla no pide PIN ni consulta personas
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(listarPersonas).not.toHaveBeenCalled();
    expect(verificarPin).not.toHaveBeenCalled();

    const acciones: Array<[string, string]> = [
      ['Probar abrir caja', 'Tu PIN para abrir la caja'],
      ['Probar cobrar', 'Tu PIN para cobrar'],
      ['Probar anular', 'Tu PIN para anular'],
      ['Probar mover plata', 'Tu PIN para mover plata'],
      ['Probar cerrar caja', 'Tu PIN para cerrar la caja'],
    ];

    for (const [etiquetaBoton, tituloDialogo] of acciones) {
      fireEvent.click(screen.getByRole('button', { name: etiquetaBoton }));
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: tituloDialogo })).toBeTruthy();
      });
      fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).toBeNull();
      });
    }
  });

  it('si no hay equipo vinculado, pide vincular con un administrador', async () => {
    const servicioSesion = crearServicioSesionSimulado({ demoraMs: 0 });
    const servicioDispositivo = crearServicioDispositivoSimulado({ demoraMs: 0 });

    render(
      <AplicacionOperacion
        servicioSesion={servicioSesion}
        servicioDispositivo={servicioDispositivo}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /vincular/i })).toBeTruthy();
    });
  });

  it('en producción sin servicios muestra no disponible', () => {
    render(
      <AplicacionOperacion servicioSesion={null} servicioDispositivo={null} />,
    );
    expect(screen.getByText('El servicio no está disponible por ahora.')).toBeTruthy();
  });
});
