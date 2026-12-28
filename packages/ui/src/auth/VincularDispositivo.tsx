import { Monitor } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Boton } from '../componentes';
import {
  obtenerMensajeErrorPin,
  type CajaDisponible,
  type DispositivoVinculado,
  type ServicioDispositivo,
} from './dispositivo';
import { Ingreso } from './Ingreso';
import { MarcoAcceso } from './MarcoAcceso';
import type { ServicioSesion } from './tipos';

type PasoVinculacion = 'ingreso' | 'elegir_caja';

export interface VincularDispositivoProps {
  servicioSesion: ServicioSesion;
  servicioDispositivo: ServicioDispositivo;
  motivoRevocado?: string | null;
  franjaSuperior?: ReactNode;
  onVinculado: (dispositivo: DispositivoVinculado) => void;
}

export function VincularDispositivo({
  servicioSesion,
  servicioDispositivo,
  motivoRevocado,
  franjaSuperior,
  onVinculado,
}: VincularDispositivoProps) {
  const [paso, setPaso] = useState<PasoVinculacion>('ingreso');
  const [cajas, setCajas] = useState<CajaDisponible[]>([]);
  const [cajaSeleccionadaId, setCajaSeleccionadaId] = useState<string | null>(null);
  const [cargandoCajas, setCargandoCajas] = useState(false);
  const [vinculando, setVinculando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCajas, setErrorCajas] = useState<string | null>(null);

  const sesionAdminAbiertaRef = useRef(false);

  const cerrarSesionAdmin = useCallback(async () => {
    if (!sesionAdminAbiertaRef.current) return;
    sesionAdminAbiertaRef.current = false;
    try {
      await servicioSesion.salir();
    } catch {
      // Aunque falle la red, se limpia el estado local para no dejar abierta la cuenta del dueño.
    }
  }, [servicioSesion]);

  const cargarCajas = useCallback(async () => {
    setCargandoCajas(true);
    setErrorCajas(null);
    try {
      const lista = await servicioDispositivo.listarCajas();
      setCajas(lista);
      setCajaSeleccionadaId(lista.length === 1 ? lista[0].id : null);
    } catch (err: unknown) {
      setErrorCajas(obtenerMensajeErrorPin(err));
    } finally {
      setCargandoCajas(false);
    }
  }, [servicioDispositivo]);

  useEffect(() => {
    return () => {
      if (sesionAdminAbiertaRef.current) {
        sesionAdminAbiertaRef.current = false;
        void servicioSesion.salir().catch(() => undefined);
      }
    };
  }, [servicioSesion]);

  const manejarIngreso = async (correo: string, clave: string) => {
    setError(null);
    const resultado = await servicioSesion.ingresar(correo, clave);

    if (resultado.tipo !== 'sesion') {
      await servicioSesion.salir().catch(() => undefined);
      setError('Usa una cuenta de administración sin segundo factor pendiente para vincular este equipo.');
      return;
    }

    if (!resultado.sesion.perfil.roles.includes('administracion')) {
      await servicioSesion.salir().catch(() => undefined);
      setError('Solo una cuenta con rol de administración puede vincular equipos.');
      return;
    }

    sesionAdminAbiertaRef.current = true;
    setPaso('elegir_caja');
    await cargarCajas();
  };

  const manejarCancelar = async () => {
    await cerrarSesionAdmin();
    setCajas([]);
    setCajaSeleccionadaId(null);
    setErrorCajas(null);
    setPaso('ingreso');
  };

  const manejarVincular = async () => {
    if (!cajaSeleccionadaId || vinculando) return;

    setVinculando(true);
    setError(null);

    try {
      const dispositivo = await servicioDispositivo.vincular(cajaSeleccionadaId);
      onVinculado(dispositivo);
    } catch (err: unknown) {
      setError(obtenerMensajeErrorPin(err));
      setCajas([]);
      setCajaSeleccionadaId(null);
      setPaso('ingreso');
    } finally {
      setVinculando(false);
      await cerrarSesionAdmin();
    }
  };

  if (paso === 'ingreso') {
    return (
      <Ingreso
        tituloApp="Operación"
        titulo="Vincular este equipo"
        subtitulo="Vincula este computador a una caja del local. Ingresa con una cuenta de administración para elegirla."
        errorExterno={error ?? motivoRevocado ?? null}
        franjaSuperior={franjaSuperior}
        vidrio={false}
        onIngresar={manejarIngreso}
      />
    );
  }

  return (
    <MarcoAcceso
      etiquetaApp="Operación"
      titulo="Elegir caja"
      subtitulo="Selecciona la caja que usará este equipo. Al terminar se cerrará la sesión de administración."
      franjaSuperior={franjaSuperior}
      vidrio={false}
    >
      {error ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
        >
          {error}
        </div>
      ) : null}

      {cargandoCajas ? (
        <p role="status" className="text-sm text-texto-secundario">
          Cargando cajas disponibles…
        </p>
      ) : errorCajas ? (
        <div className="space-y-3">
          <div
            role="alert"
            className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
          >
            {errorCajas}
          </div>
          <div className="flex gap-2">
            <Boton onClick={() => void cargarCajas()} className="flex-1">
              Reintentar
            </Boton>
            <Boton variante="secundario" onClick={() => void manejarCancelar()} className="flex-1">
              Cancelar
            </Boton>
          </div>
        </div>
      ) : cajas.length === 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-texto-secundario">
            No hay cajas disponibles para vincular.
          </p>
          <div className="flex gap-2">
            <Boton variante="secundario" onClick={() => void cargarCajas()} className="flex-1">
              Reintentar
            </Boton>
            <Boton variante="fantasma" onClick={() => void manejarCancelar()} className="flex-1">
              Cancelar
            </Boton>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2.5">
            {cajas.map((caja) => {
              const seleccionada = caja.id === cajaSeleccionadaId;
              return (
                <button
                  key={caja.id}
                  type="button"
                  aria-pressed={seleccionada}
                  disabled={vinculando}
                  onClick={() => setCajaSeleccionadaId(caja.id)}
                  className={`min-h-12 w-full flex items-center gap-3 rounded-control border px-4 py-3 text-left transition-colors outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca cursor-pointer ${
                    seleccionada
                      ? 'border-marca bg-marca-suave text-texto font-medium'
                      : 'border-borde-fuerte bg-superficie text-texto hover:bg-superficie-sutil'
                  }`}
                >
                  <Monitor aria-hidden="true" className="size-5 shrink-0 text-texto-secundario" />
                  <div className="min-w-0">
                    <p className="font-medium truncate">{caja.nombreCaja}</p>
                    <p className="text-xs text-texto-secundario truncate">{caja.nombreLocal}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <Boton
            onClick={() => void manejarVincular()}
            disabled={!cajaSeleccionadaId || vinculando}
            className="w-full"
          >
            {vinculando ? 'Vinculando…' : 'Vincular'}
          </Boton>

          <Boton
            variante="fantasma"
            onClick={() => void manejarCancelar()}
            disabled={vinculando}
            className="w-full"
          >
            Cancelar
          </Boton>
        </div>
      )}
    </MarcoAcceso>
  );
}
