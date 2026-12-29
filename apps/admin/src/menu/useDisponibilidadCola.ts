import { useCallback, useMemo, useRef } from 'react';
import { obtenerMensajeErrorMenu } from './tipos';

export interface OpcionesUseDisponibilidadCola {
  ejecutarCambio: (id: string, disponible: boolean) => Promise<void>;
  aplicarLocal: (id: string, disponible: boolean) => void;
  onError: (mensaje: string, id: string) => void;
  onInicio?: () => void;
}

/**
 * Cola serializada por elemento para interruptores de disponibilidad.
 * Envía una solicitud a la vez por id, conserva solo el último estado pedido
 * y revierte al último valor confirmado si falla la última solicitud.
 */
export function useDisponibilidadCola({
  ejecutarCambio,
  aplicarLocal,
  onError,
  onInicio,
}: OpcionesUseDisponibilidadCola) {
  const colasRef = useRef<Map<string, { enCurso: boolean; pendiente: boolean | null }>>(
    new Map(),
  );
  const confirmadosRef = useRef<Map<string, boolean>>(new Map());
  const ejecutarCambioRef = useRef(ejecutarCambio);
  const aplicarLocalRef = useRef(aplicarLocal);
  const onErrorRef = useRef(onError);
  const onInicioRef = useRef(onInicio);

  ejecutarCambioRef.current = ejecutarCambio;
  aplicarLocalRef.current = aplicarLocal;
  onErrorRef.current = onError;
  onInicioRef.current = onInicio;

  const registrarConfirmado = useCallback((id: string, disponible: boolean) => {
    confirmadosRef.current.set(id, disponible);
  }, []);

  const alternar = useCallback(
    async (
      id: string,
      nombre: string,
      disponibleActual: boolean,
      siguiente: boolean,
    ) => {
      onInicioRef.current?.();

      if (!confirmadosRef.current.has(id)) {
        confirmadosRef.current.set(id, disponibleActual);
      }

      aplicarLocalRef.current(id, siguiente);

      let cola = colasRef.current.get(id);
      if (!cola) {
        cola = { enCurso: false, pendiente: null };
        colasRef.current.set(id, cola);
      }
      cola.pendiente = siguiente;
      if (cola.enCurso) return;

      cola.enCurso = true;
      try {
        while (cola.pendiente !== null) {
          const valor = cola.pendiente;
          cola.pendiente = null;
          try {
            await ejecutarCambioRef.current(id, valor);
            // Cada respuesta correcta actualiza el confirmado aunque exista un toque más nuevo.
            confirmadosRef.current.set(id, valor);
          } catch (error: unknown) {
            // Solo si no hay un cambio más nuevo en cola, revierte al último confirmado.
            if (cola.pendiente === null) {
              const confirmado = confirmadosRef.current.get(id) ?? disponibleActual;
              aplicarLocalRef.current(id, confirmado);
              onErrorRef.current(
                `No pudimos cambiar la disponibilidad de ${nombre}. ${obtenerMensajeErrorMenu(error)}`,
                id,
              );
            }
          }
        }
      } finally {
        cola.enCurso = false;
      }
    },
    [],
  );

  return useMemo(
    () => ({ registrarConfirmado, alternar }),
    [registrarConfirmado, alternar],
  );
}
