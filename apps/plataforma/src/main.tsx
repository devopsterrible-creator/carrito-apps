import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { ServicioSesion } from '@carrito/ui/auth';
import { crearServiciosReales } from '@carrito/ui/auth/real';
import { AplicacionPlataforma } from './AplicacionPlataforma';
import './estilos.css';

interface EstadoServicio {
  listo: boolean;
  servicio: ServicioSesion | null;
  franjaSuperior: ReactNode;
}

// En desarrollo se usa el servicio simulado, salvo con VITE_API_REAL=1. En producción siempre el real.
function ArranquePlataforma() {
  const [estado, setEstado] = useState<EstadoServicio>(() =>
    import.meta.env.DEV && import.meta.env.VITE_API_REAL !== '1'
      ? { listo: false, servicio: null, franjaSuperior: null }
      : { listo: true, servicio: crearServiciosReales().sesion, franjaSuperior: null },
  );

  useEffect(() => {
    if (!import.meta.env.DEV || import.meta.env.VITE_API_REAL === '1') return;
    let activo = true;
    void import('@carrito/ui/auth/simulado').then(({ FranjaSimulado, crearServicioSesionSimulado }) => {
      if (!activo) return;
      setEstado({
        listo: true,
        servicio: crearServicioSesionSimulado(),
        franjaSuperior: <FranjaSimulado />,
      });
    });
    return () => {
      activo = false;
    };
  }, []);

  if (!estado.listo) return null;

  return (
    <AplicacionPlataforma
      servicio={estado.servicio}
      franjaSuperior={estado.franjaSuperior}
    />
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ArranquePlataforma />
  </StrictMode>,
);
