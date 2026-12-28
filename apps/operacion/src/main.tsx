import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { AccionSensible, ServicioDispositivo, ServicioSesion } from '@carrito/ui/auth';
import { crearServiciosReales } from '@carrito/ui/auth/real';
import { AplicacionOperacion } from './AplicacionOperacion';
import './estilos.css';

interface EstadoServicios {
  listo: boolean;
  servicioSesion: ServicioSesion | null;
  servicioDispositivo: ServicioDispositivo | null;
  franjaSuperior: ReactNode;
  renderPanelPruebas?: (
    pedirPin: (accion: AccionSensible) => Promise<string | null>,
  ) => ReactNode;
}

// En desarrollo se usa el servicio simulado, salvo con VITE_API_REAL=1. En producción siempre el real.
function ArranqueOperacion() {
  const [estado, setEstado] = useState<EstadoServicios>(() => {
    if (import.meta.env.DEV && import.meta.env.VITE_API_REAL !== '1') {
      return {
        listo: false,
        servicioSesion: null,
        servicioDispositivo: null,
        franjaSuperior: null,
      };
    }
    const servicios = crearServiciosReales();
    return {
      listo: true,
      servicioSesion: servicios.sesion,
      servicioDispositivo: servicios.dispositivo,
      franjaSuperior: null,
    };
  });

  useEffect(() => {
    if (!import.meta.env.DEV || import.meta.env.VITE_API_REAL === '1') return;
    let activo = true;
    void import('@carrito/ui/auth/simulado').then(
      ({
        FranjaSimulado,
        PanelPruebasPinSimulado,
        crearServicioDispositivoSimulado,
        crearServicioSesionSimulado,
      }) => {
        if (!activo) return;
        setEstado({
          listo: true,
          servicioSesion: crearServicioSesionSimulado(),
          servicioDispositivo: crearServicioDispositivoSimulado(),
          franjaSuperior: <FranjaSimulado />,
          renderPanelPruebas: (pedirPin) => (
            <PanelPruebasPinSimulado pedirPin={pedirPin} />
          ),
        });
      },
    );
    return () => {
      activo = false;
    };
  }, []);

  if (!estado.listo) return null;

  return (
    <AplicacionOperacion
      servicioSesion={estado.servicioSesion}
      servicioDispositivo={estado.servicioDispositivo}
      franjaSuperior={estado.franjaSuperior}
      renderPanelPruebas={estado.renderPanelPruebas}
    />
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ArranqueOperacion />
  </StrictMode>,
);
