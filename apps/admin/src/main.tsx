import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { ServicioSesion } from '@carrito/ui/auth';
import { crearServiciosReales } from '@carrito/ui/auth/real';
import { AplicacionAdmin } from './AplicacionAdmin';
import type { ServicioPersonal } from './personal';
import './estilos.css';

interface EstadoServicios {
  listo: boolean;
  servicio: ServicioSesion | null;
  servicioPersonal: ServicioPersonal | null;
  franjaSuperior: ReactNode;
}

// En desarrollo se usa el servicio simulado, salvo con VITE_API_REAL=1.
// En producción o con VITE_API_REAL=1, la sección Personal queda sin servicio hasta implementar su adaptador real.
function ArranqueAdmin() {
  const [estado, setEstado] = useState<EstadoServicios>(() =>
    import.meta.env.DEV && import.meta.env.VITE_API_REAL !== '1'
      ? { listo: false, servicio: null, servicioPersonal: null, franjaSuperior: null }
      : {
          listo: true,
          servicio: crearServiciosReales().sesion,
          servicioPersonal: null,
          franjaSuperior: null,
        },
  );

  useEffect(() => {
    if (!import.meta.env.DEV || import.meta.env.VITE_API_REAL === '1') return;
    let activo = true;
    void Promise.all([
      import('@carrito/ui/auth/simulado'),
      import('./personal/simulado'),
    ]).then(([authSimulado, personalSimulado]) => {
      if (!activo) return;
      const { FranjaSimulado, crearServicioSesionSimulado } = authSimulado;
      setEstado({
        listo: true,
        servicio: crearServicioSesionSimulado(),
        servicioPersonal: personalSimulado.crearServicioPersonalSimulado(),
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
      servicioPersonal={estado.servicioPersonal}
      franjaSuperior={estado.franjaSuperior}
    />
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ArranqueAdmin />
  </StrictMode>,
);
