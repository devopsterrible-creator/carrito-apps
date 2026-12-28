import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AccionSensible, ServicioDispositivo } from './dispositivo';
import { SolicitudPin } from './SolicitudPin';

export interface OpcionesUsePin {
  servicioDispositivo: ServicioDispositivo | null;
  onDispositivoRevocado?: (motivo: string) => void;
}

export interface ResultadoUsePin {
  pedirPin: (accion: AccionSensible) => Promise<string | null>;
  dialogoPin: ReactNode;
}

export function usePin({
  servicioDispositivo,
  onDispositivoRevocado,
}: OpcionesUsePin): ResultadoUsePin {
  const [accionActiva, setAccionActiva] = useState<AccionSensible | null>(null);
  const resolverRef = useRef<((token: string | null) => void) | null>(null);

  const cerrarCon = useCallback((tokenAccion: string | null) => {
    const resolver = resolverRef.current;
    resolverRef.current = null;
    setAccionActiva(null);
    resolver?.(tokenAccion);
  }, []);

  useEffect(() => {
    return () => {
      if (resolverRef.current) {
        resolverRef.current(null);
        resolverRef.current = null;
      }
    };
  }, []);

  const pedirPin = useCallback(
    (accion: AccionSensible): Promise<string | null> => {
      if (!servicioDispositivo) {
        return Promise.resolve(null);
      }
      if (resolverRef.current) {
        resolverRef.current(null);
        resolverRef.current = null;
      }
      return new Promise<string | null>((resolve) => {
        resolverRef.current = resolve;
        setAccionActiva(accion);
      });
    },
    [servicioDispositivo],
  );

  const dialogoPin =
    servicioDispositivo && accionActiva ? (
      <SolicitudPin
        abierto
        accion={accionActiva}
        servicioDispositivo={servicioDispositivo}
        onResultado={cerrarCon}
        onDispositivoRevocado={onDispositivoRevocado}
      />
    ) : null;

  return { pedirPin, dialogoPin };
}
