import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { ServicioSesion } from '@carrito/ui/auth';
import { crearServiciosReales } from '@carrito/ui/auth/real';
import { AplicacionPlataforma } from './AplicacionPlataforma';
import type { ServicioNegocios } from './negocios';
import './estilos.css';

interface EstadoServicios {
  listo: boolean;
  servicio: ServicioSesion | null;
  servicioNegocios: ServicioNegocios | null;
  franjaSuperior: ReactNode;
}

// En desarrollo se usa el servicio simulado, salvo con VITE_API_REAL=1.
// En producción o con VITE_API_REAL=1, la sección Altas queda sin servicio hasta implementar su adaptador real.
function ArranquePlataforma() {
  const [estado, setEstado] = useState<EstadoServicios>(() =>
    import.meta.env.DEV && import.meta.env.VITE_API_REAL !== '1'
      ? { listo: false, servicio: null, servicioNegocios: null, franjaSuperior: null }
      : {
          listo: true,
          servicio: crearServiciosReales().sesion,
          servicioNegocios: null,
          franjaSuperior: null,
        },
  );

  useEffect(() => {
    if (!import.meta.env.DEV || import.meta.env.VITE_API_REAL === '1') return;
    let activo = true;
    void Promise.all([
      import('@carrito/ui/auth/simulado'),
      import('./negocios/simulado'),
    ]).then(([authSimulado, negociosSimulado]) => {
      if (!activo) return;
      const { FranjaSimulado, crearServicioSesionSimulado } = authSimulado;
      setEstado({
        listo: true,
        servicio: crearServicioSesionSimulado(),
        servicioNegocios: negociosSimulado.crearServicioNegociosSimulado(),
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
      servicioNegocios={estado.servicioNegocios}
      franjaSuperior={estado.franjaSuperior}
    />
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ArranquePlataforma />
  </StrictMode>,
);
