import { Monitor } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Boton, Tarjeta } from '@carrito/ui';
import {
  MarcoAcceso,
  PantallaServicioNoDisponible,
  VincularDispositivo,
  obtenerMensajeErrorPin,
  usePin,
  type AccionSensible,
  type DispositivoVinculado,
  type ServicioDispositivo,
  type ServicioSesion,
} from '@carrito/ui/auth';

export interface AplicacionOperacionProps {
  servicioSesion: ServicioSesion | null;
  servicioDispositivo: ServicioDispositivo | null;
  franjaSuperior?: ReactNode;
  renderPanelPruebas?: (
    pedirPin: (accion: AccionSensible) => Promise<string | null>,
  ) => ReactNode;
}

export function AplicacionOperacion({
  servicioSesion,
  servicioDispositivo,
  franjaSuperior,
  renderPanelPruebas,
}: AplicacionOperacionProps) {
  const [cargando, setCargando] = useState(Boolean(servicioDispositivo));
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [dispositivo, setDispositivo] = useState<DispositivoVinculado | null>(null);
  const [motivoRevocado, setMotivoRevocado] = useState<string | null>(null);

  const cargarDispositivo = useCallback(async () => {
    if (!servicioDispositivo) return;
    setCargando(true);
    setErrorCarga(null);
    try {
      const encontrado = await servicioDispositivo.obtenerDispositivo();
      setDispositivo(encontrado);
    } catch (error: unknown) {
      setErrorCarga(obtenerMensajeErrorPin(error));
    } finally {
      setCargando(false);
    }
  }, [servicioDispositivo]);

  useEffect(() => {
    void cargarDispositivo();
  }, [cargarDispositivo]);

  const manejarRevocado = useCallback((motivo: string) => {
    setDispositivo(null);
    setMotivoRevocado(motivo);
  }, []);

  const { pedirPin, dialogoPin } = usePin({
    servicioDispositivo,
    onDispositivoRevocado: manejarRevocado,
  });

  if (!servicioSesion || !servicioDispositivo) {
    return (
      <PantallaServicioNoDisponible
        tituloApp="Operación"
        franjaSuperior={franjaSuperior}
        vidrio={false}
      />
    );
  }

  if (cargando) {
    return (
      <MarcoAcceso
        etiquetaApp="Operación"
        titulo="Cargando equipo…"
        subtitulo="Revisando si este computador está vinculado a una caja."
        franjaSuperior={franjaSuperior}
        vidrio={false}
      >
        <p role="status" className="text-sm text-texto-secundario">
          Espera un momento…
        </p>
      </MarcoAcceso>
    );
  }

  if (errorCarga) {
    return (
      <MarcoAcceso
        etiquetaApp="Operación"
        titulo="No pudimos cargar el equipo"
        franjaSuperior={franjaSuperior}
        vidrio={false}
      >
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {errorCarga}
        </div>
        <Boton onClick={() => void cargarDispositivo()} className="w-full">
          Reintentar
        </Boton>
      </MarcoAcceso>
    );
  }

  if (!dispositivo) {
    return (
      <VincularDispositivo
        servicioSesion={servicioSesion}
        servicioDispositivo={servicioDispositivo}
        motivoRevocado={motivoRevocado}
        franjaSuperior={franjaSuperior}
        onVinculado={(vinculado) => {
          setMotivoRevocado(null);
          setDispositivo(vinculado);
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-fondo text-texto flex flex-col">
      {franjaSuperior}

      <header className="h-header shrink-0 bg-superficie border-b border-borde-fuerte px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor aria-hidden="true" className="size-5 shrink-0 text-marca-texto" />
          <span className="font-semibold text-texto truncate">
            {dispositivo.nombreLocal}
          </span>
        </div>
        <span className="text-sm font-medium text-texto-secundario whitespace-nowrap">
          {dispositivo.nombreCaja}
        </span>
      </header>

      <main className="flex-1 p-4 sm:p-6 max-w-3xl w-full mx-auto space-y-6">
        <Tarjeta as="section" className="p-6 space-y-2 border-borde-fuerte">
          <h1 className="text-2xl font-semibold text-texto">Operación</h1>
          <p className="text-base text-texto-secundario">
            La caja se construye en APP-H12.
          </p>
        </Tarjeta>

        {renderPanelPruebas ? renderPanelPruebas(pedirPin) : null}
      </main>

      {dialogoPin}
    </div>
  );
}
