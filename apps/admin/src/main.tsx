import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { ServicioSesion } from '@carrito/ui/auth';
import { crearServiciosReales } from '@carrito/ui/auth/real';
import { AplicacionAdmin } from './AplicacionAdmin';
import type { ServicioLocal } from './local';
import type { ServicioMenu } from './menu';
import type { ServicioPersonal } from './personal';
import './estilos.css';

interface EstadoServicios {
  listo: boolean;
  servicio: ServicioSesion | null;
  servicioPersonal: ServicioPersonal | null;
  servicioMenu: ServicioMenu | null;
  servicioLocal: ServicioLocal | null;
  franjaSuperior: ReactNode;
}

// En desarrollo se usa el servicio simulado, salvo con VITE_API_REAL=1.
// En producción o con VITE_API_REAL=1, Personal, Carta y Locales quedan sin servicio hasta implementar sus adaptadores reales.
function ArranqueAdmin() {
  const [estado, setEstado] = useState<EstadoServicios>(() =>
    import.meta.env.DEV && import.meta.env.VITE_API_REAL !== '1'
      ? {
          listo: false,
          servicio: null,
          servicioPersonal: null,
          servicioMenu: null,
          servicioLocal: null,
          franjaSuperior: null,
        }
      : {
          listo: true,
          servicio: crearServiciosReales().sesion,
          servicioPersonal: null,
          servicioMenu: null,
          servicioLocal: null,
          franjaSuperior: null,
        },
  );

  useEffect(() => {
    if (!import.meta.env.DEV || import.meta.env.VITE_API_REAL === '1') return;
    let activo = true;
    void Promise.all([
      import('@carrito/ui/auth/simulado'),
      import('./personal/simulado'),
      import('./menu/simulado'),
      import('./local/simulado'),
    ]).then(([authSimulado, personalSimulado, menuSimulado, localSimulado]) => {
      if (!activo) return;
      const { FranjaSimulado, crearServicioSesionSimulado } = authSimulado;
      setEstado({
        listo: true,
        servicio: crearServicioSesionSimulado(),
        servicioPersonal: personalSimulado.crearServicioPersonalSimulado(),
        servicioMenu: menuSimulado.crearServicioMenuSimulado(),
        servicioLocal: localSimulado.crearServicioLocalSimulado(),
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
      servicioMenu={estado.servicioMenu}
      servicioLocal={estado.servicioLocal}
      franjaSuperior={estado.franjaSuperior}
    />
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <ArranqueAdmin />
  </StrictMode>,
);
