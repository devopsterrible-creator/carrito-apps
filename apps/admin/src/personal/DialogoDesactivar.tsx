import { useEffect, useRef, useState } from 'react';
import { Boton, Dialogo } from '@carrito/ui';
import {
  obtenerMensajeErrorPersonal,
  type Persona,
  type ServicioPersonal,
} from './tipos';

export interface DialogoDesactivarProps {
  persona: Persona | null;
  servicio: ServicioPersonal;
  onDesactivado: (persona: Persona) => void;
  onCerrar: () => void;
}

export function DialogoDesactivar({
  persona,
  servicio,
  onDesactivado,
  onCerrar,
}: DialogoDesactivarProps) {
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);
  const botonCancelarRef = useRef<HTMLButtonElement | null>(null);
  const errorPendienteFocoRef = useRef(false);

  useEffect(() => {
    setError(null);
    setGuardando(false);
    guardandoRef.current = false;
    errorPendienteFocoRef.current = false;
  }, [persona]);

  useEffect(() => {
    if (!guardando && errorPendienteFocoRef.current) {
      errorPendienteFocoRef.current = false;
      botonCancelarRef.current?.focus();
    }
  }, [guardando]);

  const cerrarLimpio = () => {
    if (guardandoRef.current) return;
    setError(null);
    onCerrar();
  };

  const confirmar = async () => {
    if (!persona || guardandoRef.current) return;
    guardandoRef.current = true;
    setGuardando(true);
    setError(null);

    try {
      const actualizada = await servicio.editar(persona.id, {
        nombre: persona.nombre,
        roles: persona.roles,
        activo: false,
        correo: persona.correo,
      });
      onDesactivado(actualizada);
    } catch (err: unknown) {
      setError(obtenerMensajeErrorPersonal(err));
      errorPendienteFocoRef.current = true;
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      abierto={Boolean(persona)}
      titulo={persona ? `Desactivar a ${persona.nombre}` : 'Desactivar persona'}
      onCerrar={cerrarLimpio}
      puedeCerrar={!guardando}
      enfocarInicialRef={botonCancelarRef}
    >
      {persona ? (
        <p className="text-sm text-texto-secundario">
          ¿Desactivar a {persona.nombre}? No podrá entrar con su PIN ni con su contraseña. Su
          historial se conserva.
        </p>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          ref={botonCancelarRef}
          type="button"
          onClick={cerrarLimpio}
          disabled={guardando}
          className="inline-flex items-center justify-center rounded-control font-medium transition-colors outline-none disabled:opacity-70 disabled:pointer-events-none cursor-pointer bg-superficie text-texto border border-borde-fuerte hover:bg-superficie-sutil focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca min-h-12 px-4 text-sm gap-2"
        >
          Cancelar
        </button>
        <Boton variante="peligro" onClick={() => void confirmar()} disabled={guardando}>
          {guardando ? 'Desactivando…' : 'Desactivar'}
        </Boton>
      </div>
    </Dialogo>
  );
}
