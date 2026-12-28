import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MENSAJE_SESION_VENCIDA, obtenerCodigoError } from './mensajes';
import type { ResultadoIngreso, ServicioSesion, Sesion } from './tipos';

export type EstadoSesion = 'cargando' | 'sin_sesion' | 'autenticado' | 'error_conexion';

export interface ContextoSesionValor {
  estado: EstadoSesion;
  sesion: Sesion | null;
  errorConexion: string | null;
  avisoIngreso: string | null;
  limpiarAvisoIngreso: () => void;
  ingresar: (correo: string, clave: string) => Promise<ResultadoIngreso>;
  verificarSegundoFactor: (desafio: string, codigo: string) => Promise<Sesion>;
  refrescar: () => Promise<Sesion | null>;
  salir: () => Promise<void>;
  marcarSesionVencida: () => void;
  pedirRecuperacion: (correo: string) => Promise<void>;
  restablecerClave: (token: string, claveNueva: string) => Promise<void>;
  aceptarInvitacion: (token: string, nombre: string, claveNueva: string) => Promise<void>;
}

const ContextoSesion = createContext<ContextoSesionValor | null>(null);

const MARGEN_MAXIMO_MS = 60_000;

const AVISO_SIN_CONEXION = 'No hay conexión. Reintenta para mantener tu sesión.';
const AVISO_FALLA_SERVIDOR = 'No pudimos renovar tu sesión. Reintenta para mantenerla.';

function calcularDemoraRenovacion(venceEnIso: string): number | null {
  const venceMs = Date.parse(venceEnIso);
  if (Number.isNaN(venceMs)) return null;
  const restante = venceMs - Date.now();
  if (restante <= 0) return 0;
  const margen = restante > MARGEN_MAXIMO_MS * 2 ? MARGEN_MAXIMO_MS : Math.floor(restante * 0.2);
  return Math.max(0, restante - margen);
}

export interface ProveedorSesionProps {
  servicio: ServicioSesion;
  children: ReactNode;
}

export function ProveedorSesion({ servicio, children }: ProveedorSesionProps) {
  const [estado, setEstado] = useState<EstadoSesion>('cargando');
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [errorConexion, setErrorConexion] = useState<string | null>(null);
  const [avisoIngreso, setAvisoIngreso] = useState<string | null>(null);

  const montadoRef = useRef(true);
  /** Sube con cada salida, vencimiento o ingreso: un refresco de una generación anterior se descarta. */
  const generacionRef = useRef(0);
  const promesaRefrescoRef = useRef<Promise<Sesion | null> | null>(null);
  const sesionRef = useRef<Sesion | null>(null);
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    sesionRef.current = sesion;
  }, [sesion]);

  const cancelarTemporizador = useCallback(() => {
    if (temporizadorRef.current !== null) {
      clearTimeout(temporizadorRef.current);
      temporizadorRef.current = null;
    }
  }, []);

  const limpiarAvisoIngreso = useCallback(() => {
    setAvisoIngreso(null);
  }, []);

  const aplicarSesion = useCallback((nuevaSesion: Sesion) => {
    sesionRef.current = nuevaSesion;
    setSesion(nuevaSesion);
    setEstado('autenticado');
    setErrorConexion(null);
    setAvisoIngreso(null);
  }, []);

  const invalidarRefrescos = useCallback(() => {
    generacionRef.current += 1;
    promesaRefrescoRef.current = null;
  }, []);

  const marcarSesionVencida = useCallback(() => {
    invalidarRefrescos();
    cancelarTemporizador();
    sesionRef.current = null;
    setSesion(null);
    setErrorConexion(null);
    setEstado('sin_sesion');
    setAvisoIngreso(MENSAJE_SESION_VENCIDA);
  }, [cancelarTemporizador, invalidarRefrescos]);

  const refrescar = useCallback((): Promise<Sesion | null> => {
    if (promesaRefrescoRef.current !== null) {
      return promesaRefrescoRef.current;
    }

    const generacion = generacionRef.current;
    const promesa: Promise<Sesion | null> = servicio
      .refrescar()
      .then((nuevaSesion) => {
        if (generacion !== generacionRef.current) return null;
        if (!montadoRef.current) return nuevaSesion;
        if (nuevaSesion) {
          aplicarSesion(nuevaSesion);
        } else {
          cancelarTemporizador();
          sesionRef.current = null;
          setSesion(null);
          setErrorConexion(null);
          setEstado('sin_sesion');
        }
        return nuevaSesion;
      })
      .catch((error: unknown) => {
        if (generacion !== generacionRef.current) return null;
        if (!montadoRef.current) return null;
        const codigo = obtenerCodigoError(error);
        if (codigo === 'sin_conexion') {
          setErrorConexion(AVISO_SIN_CONEXION);
          if (!sesionRef.current) {
            setEstado('error_conexion');
          }
          return null;
        }
        if (codigo === 'desconocido' && sesionRef.current) {
          // Una falla del servidor no cierra una sesión que ya existe: se avisa y se puede reintentar.
          setErrorConexion(AVISO_FALLA_SERVIDOR);
          return null;
        }
        cancelarTemporizador();
        sesionRef.current = null;
        setSesion(null);
        setErrorConexion(null);
        setEstado('sin_sesion');
        return null;
      })
      .finally(() => {
        if (promesaRefrescoRef.current === promesa) {
          promesaRefrescoRef.current = null;
        }
      });

    promesaRefrescoRef.current = promesa;
    return promesa;
  }, [aplicarSesion, cancelarTemporizador, servicio]);

  useEffect(() => {
    montadoRef.current = true;
    void refrescar();
    return () => {
      montadoRef.current = false;
      cancelarTemporizador();
    };
  }, [cancelarTemporizador, refrescar]);

  useEffect(() => {
    cancelarTemporizador();
    if (!sesion || estado !== 'autenticado') return;
    const demora = calcularDemoraRenovacion(sesion.venceEn);
    if (demora === null) return;
    temporizadorRef.current = setTimeout(() => {
      void refrescar();
    }, demora);
    return cancelarTemporizador;
  }, [cancelarTemporizador, estado, refrescar, sesion]);

  const ingresar = useCallback(
    async (correo: string, clave: string): Promise<ResultadoIngreso> => {
      const resultado = await servicio.ingresar(correo, clave);
      if (resultado.tipo === 'sesion' && montadoRef.current) {
        invalidarRefrescos();
        aplicarSesion(resultado.sesion);
      }
      return resultado;
    },
    [aplicarSesion, invalidarRefrescos, servicio],
  );

  const verificarSegundoFactor = useCallback(
    async (desafio: string, codigo: string): Promise<Sesion> => {
      const nuevaSesion = await servicio.verificarSegundoFactor(desafio, codigo);
      if (montadoRef.current) {
        invalidarRefrescos();
        aplicarSesion(nuevaSesion);
      }
      return nuevaSesion;
    },
    [aplicarSesion, invalidarRefrescos, servicio],
  );

  const salir = useCallback(async (): Promise<void> => {
    invalidarRefrescos();
    cancelarTemporizador();
    try {
      await servicio.salir();
    } finally {
      invalidarRefrescos();
      if (montadoRef.current) {
        sesionRef.current = null;
        setSesion(null);
        setErrorConexion(null);
        setAvisoIngreso(null);
        setEstado('sin_sesion');
      }
    }
  }, [cancelarTemporizador, invalidarRefrescos, servicio]);

  const pedirRecuperacion = useCallback(
    (correo: string) => servicio.pedirRecuperacion(correo),
    [servicio],
  );

  const restablecerClave = useCallback(
    (token: string, claveNueva: string) => servicio.restablecerClave(token, claveNueva),
    [servicio],
  );

  const aceptarInvitacion = useCallback(
    (token: string, nombre: string, claveNueva: string) =>
      servicio.aceptarInvitacion(token, nombre, claveNueva),
    [servicio],
  );

  const valor = useMemo<ContextoSesionValor>(
    () => ({
      estado,
      sesion,
      errorConexion,
      avisoIngreso,
      limpiarAvisoIngreso,
      ingresar,
      verificarSegundoFactor,
      refrescar,
      salir,
      marcarSesionVencida,
      pedirRecuperacion,
      restablecerClave,
      aceptarInvitacion,
    }),
    [
      estado,
      sesion,
      errorConexion,
      avisoIngreso,
      limpiarAvisoIngreso,
      ingresar,
      verificarSegundoFactor,
      refrescar,
      salir,
      marcarSesionVencida,
      pedirRecuperacion,
      restablecerClave,
      aceptarInvitacion,
    ],
  );

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>;
}

export function useSesion(): ContextoSesionValor {
  const contexto = useContext(ContextoSesion);
  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de ProveedorSesion');
  }
  return contexto;
}
