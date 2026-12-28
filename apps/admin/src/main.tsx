import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { ServicioSesion } from '@carrito/ui/auth';
import { AplicacionAdmin } from './AplicacionAdmin';
import './estilos.css';

interface EstadoServicio {
  listo: boolean;
  servicio: ServicioSesion | null;
  franjaSuperior: ReactNode;
}

function ArranqueAdmin() {
  const [estado, setEstado] = useState<EstadoServicio>(() => ({
    listo: !import.meta.env.DEV,
    servicio: null,
    franjaSuperior: null,
  }));

  useEffect(() => {
    if (!import.meta.env.DEV) return;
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
    <AplicacionAdmin
      servicio={estado.servicio}
      franjaSuperior={estado.franjaSuperior}
    />
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ArranqueAdmin />
  </StrictMode>,
);
