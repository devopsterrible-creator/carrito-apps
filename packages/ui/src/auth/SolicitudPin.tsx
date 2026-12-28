import { UserRound } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Boton } from '../componentes';
import {
  CLAVE_ULTIMA_PERSONA,
  ErrorPin,
  MENSAJE_DISPOSITIVO_REVOCADO,
  TITULOS_ACCION_PIN,
  obtenerMensajeErrorPin,
  type AccionSensible,
  type PersonaDispositivo,
  type ServicioDispositivo,
} from './dispositivo';
import { TecladoPin } from './TecladoPin';

function leerUltimaPersonaId(): string | null {
  try {
    return window.localStorage.getItem(CLAVE_ULTIMA_PERSONA);
  } catch {
    return null;
  }
}

function guardarUltimaPersonaId(id: string): void {
  try {
    window.localStorage.setItem(CLAVE_ULTIMA_PERSONA, id);
  } catch {
    // Si el navegador bloquea el almacenamiento, se ignora sin interrumpir el flujo.
  }
}

function obtenerElementosEnfocables(contenedor: HTMLElement): HTMLElement[] {
  const selector = [
    'button:not([disabled])',
    '[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(contenedor.querySelectorAll<HTMLElement>(selector));
}

export interface SolicitudPinProps {
  abierto: boolean;
  accion: AccionSensible;
  servicioDispositivo: ServicioDispositivo;
  onResultado: (tokenAccion: string | null) => void;
  onDispositivoRevocado?: (motivo: string) => void;
}

export function SolicitudPin({
  abierto,
  accion,
  servicioDispositivo,
  onResultado,
  onDispositivoRevocado,
}: SolicitudPinProps) {
  const idTitulo = useId();
  const dialogoRef = useRef<HTMLDivElement | null>(null);
  const elementoPrevioRef = useRef<HTMLElement | null>(null);
  const verificandoRef = useRef(false);
  const intentoRef = useRef(0);

  const [cargandoPersonas, setCargandoPersonas] = useState(false);
  const [errorPersonas, setErrorPersonas] = useState<string | null>(null);
  const [personas, setPersonas] = useState<PersonaDispositivo[]>([]);
  const [personaSeleccionada, setPersonaSeleccionada] = useState<PersonaDispositivo | null>(
    null,
  );
  const [digitos, setDigitos] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [errorPin, setErrorPin] = useState<string | null>(null);
  const [bloqueado, setBloqueado] = useState(false);

  const limpiarPin = useCallback(() => {
    setDigitos('');
  }, []);

  const cancelar = useCallback(() => {
    intentoRef.current += 1;
    limpiarPin();
    verificandoRef.current = false;
    setVerificando(false);
    setErrorPin(null);
    setBloqueado(false);
    onResultado(null);
  }, [limpiarPin, onResultado]);

  const cargarPersonas = useCallback(async () => {
    setCargandoPersonas(true);
    setErrorPersonas(null);
    try {
      const lista = await servicioDispositivo.listarPersonas();
      setPersonas(lista);
      const idGuardado = leerUltimaPersonaId();
      const recordada = idGuardado
        ? lista.find((persona) => persona.id === idGuardado) ?? null
        : null;
      setPersonaSeleccionada(recordada);
    } catch (error: unknown) {
      if (error instanceof ErrorPin && error.codigo === 'dispositivo_revocado') {
        limpiarPin();
        onResultado(null);
        onDispositivoRevocado?.(MENSAJE_DISPOSITIVO_REVOCADO);
        return;
      }
      setErrorPersonas(obtenerMensajeErrorPin(error));
    } finally {
      setCargandoPersonas(false);
    }
  }, [limpiarPin, onDispositivoRevocado, onResultado, servicioDispositivo]);

  useEffect(() => {
    return () => {
      intentoRef.current += 1;
    };
  }, [abierto, accion]);

  useEffect(() => {
    if (!abierto) return;

    elementoPrevioRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    limpiarPin();
    setErrorPin(null);
    setBloqueado(false);
    setVerificando(false);
    verificandoRef.current = false;

    void cargarPersonas();

    return () => {
      limpiarPin();
      const previo = elementoPrevioRef.current;
      elementoPrevioRef.current = null;
      if (previo && previo.isConnected) {
        previo.focus();
      }
    };
  }, [abierto, accion, cargarPersonas, limpiarPin]);

  useEffect(() => {
    if (!abierto) return;
    const contenedor = dialogoRef.current;
    if (!contenedor) return;

    const enfocarPrimero = () => {
      const enfocables = obtenerElementosEnfocables(contenedor);
      if (enfocables.length > 0) {
        enfocables[0].focus();
      } else {
        contenedor.focus();
      }
    };
    enfocarPrimero();

    const manejarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape' && !personaSeleccionada) {
        evento.preventDefault();
        cancelar();
        return;
      }
      if (evento.key !== 'Tab') return;

      const enfocables = obtenerElementosEnfocables(contenedor);
      if (enfocables.length === 0) {
        evento.preventDefault();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const activo = document.activeElement;

      if (evento.shiftKey && activo === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && activo === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };

    window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, [abierto, cancelar, personaSeleccionada, cargandoPersonas]);

  const elegirPersona = (persona: PersonaDispositivo) => {
    limpiarPin();
    setErrorPin(null);
    setBloqueado(false);
    setPersonaSeleccionada(persona);
  };

  const cambiarPersona = () => {
    intentoRef.current += 1;
    verificandoRef.current = false;
    setVerificando(false);
    limpiarPin();
    setErrorPin(null);
    setBloqueado(false);
    setPersonaSeleccionada(null);
  };

  const verificar = async (pinIngresado: string) => {
    if (!personaSeleccionada || verificandoRef.current) return;

    const intento = ++intentoRef.current;
    verificandoRef.current = true;
    setVerificando(true);
    setErrorPin(null);

    try {
      const resultado = await servicioDispositivo.verificarPin(
        personaSeleccionada.id,
        pinIngresado,
        accion,
      );
      if (intento !== intentoRef.current) return;
      guardarUltimaPersonaId(personaSeleccionada.id);
      limpiarPin();
      onResultado(resultado.tokenAccion);
    } catch (error: unknown) {
      if (intento !== intentoRef.current) return;
      limpiarPin();
      if (error instanceof ErrorPin && error.codigo === 'dispositivo_revocado') {
        onResultado(null);
        onDispositivoRevocado?.(MENSAJE_DISPOSITIVO_REVOCADO);
        return;
      }
      if (error instanceof ErrorPin && error.codigo === 'bloqueado') {
        setBloqueado(true);
      }
      setErrorPin(obtenerMensajeErrorPin(error));
    } finally {
      if (intento === intentoRef.current) {
        verificandoRef.current = false;
        setVerificando(false);
      }
    }
  };

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-texto/60 p-4">
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className="w-full max-w-sm rounded-tarjeta border-2 border-borde-fuerte bg-superficie p-5 sm:p-6 text-texto space-y-5 outline-none"
      >
        <div className="space-y-1">
          <h2 id={idTitulo} className="text-xl font-semibold text-texto">
            {TITULOS_ACCION_PIN[accion]}
          </h2>
          {personaSeleccionada ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-2 text-sm font-medium text-texto">
                <UserRound aria-hidden="true" className="size-4 text-texto-secundario" />
                <span>{personaSeleccionada.nombre}</span>
              </span>
              <button
                type="button"
                onClick={cambiarPersona}
                className="min-h-12 px-2 rounded-control text-xs font-medium text-marca-texto underline underline-offset-2 hover:text-texto outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca cursor-pointer"
              >
                {bloqueado ? 'Elegir otra persona' : 'Cambiar persona'}
              </button>
            </div>
          ) : (
            <p className="text-sm text-texto-secundario">Elige quién está usando la caja.</p>
          )}
        </div>

        {errorPin ? (
          <div
            role="alert"
            className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
          >
            {errorPin}
          </div>
        ) : null}

        {cargandoPersonas ? (
          <p role="status" className="text-sm text-texto-secundario">
            Cargando personas…
          </p>
        ) : errorPersonas ? (
          <div className="space-y-3">
            <div
              role="alert"
              className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
            >
              {errorPersonas}
            </div>
            <div className="flex gap-2">
              <Boton onClick={() => void cargarPersonas()} className="flex-1">
                Reintentar
              </Boton>
              <Boton variante="secundario" onClick={cancelar} className="flex-1">
                Cancelar
              </Boton>
            </div>
          </div>
        ) : !personaSeleccionada ? (
          <div className="space-y-3">
            {personas.length === 0 ? (
              <p className="text-sm text-texto-secundario">
                No hay personas disponibles para este equipo.
              </p>
            ) : (
              <div className="grid gap-2.5">
                {personas.map((persona) => (
                  <Boton
                    key={persona.id}
                    variante="secundario"
                    tamano="lg"
                    onClick={() => elegirPersona(persona)}
                    className="w-full justify-start"
                  >
                    <UserRound aria-hidden="true" className="size-5 shrink-0" />
                    <span>{persona.nombre}</span>
                  </Boton>
                ))}
              </div>
            )}
            <Boton variante="fantasma" onClick={cancelar} className="w-full">
              Cancelar
            </Boton>
          </div>
        ) : (
          <TecladoPin
            digitos={digitos}
            onCambiarDigitos={setDigitos}
            onCompletar={(pin) => void verificar(pin)}
            onCancelar={cancelar}
            deshabilitado={verificando || bloqueado}
            capturarTeclado={abierto && Boolean(personaSeleccionada)}
          />
        )}
      </div>
    </div>
  );
}
