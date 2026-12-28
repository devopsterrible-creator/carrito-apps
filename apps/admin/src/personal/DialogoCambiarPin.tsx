import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Boton, CampoTexto, Dialogo } from '@carrito/ui';
import {
  obtenerMensajeErrorPersonal,
  validarPinCuatroDigitos,
  type Persona,
  type ServicioPersonal,
} from './tipos';

export interface DialogoCambiarPinProps {
  persona: Persona | null;
  servicio: ServicioPersonal;
  onGuardado: (persona: Persona) => void;
  onCerrar: () => void;
}

export function DialogoCambiarPin({
  persona,
  servicio,
  onGuardado,
  onCerrar,
}: DialogoCambiarPinProps) {
  const [pinNuevo, setPinNuevo] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardandoRef = useRef(false);
  const pinInputRef = useRef<HTMLInputElement | null>(null);
  const confirmacionInputRef = useRef<HTMLInputElement | null>(null);
  const errorPendienteFocoRef = useRef(false);

  useEffect(() => {
    setPinNuevo('');
    setConfirmacion('');
    setError(null);
    setGuardando(false);
    guardandoRef.current = false;
    errorPendienteFocoRef.current = false;
  }, [persona]);

  useEffect(() => {
    return () => {
      setPinNuevo('');
      setConfirmacion('');
    };
  }, []);

  useEffect(() => {
    if (!guardando && errorPendienteFocoRef.current) {
      errorPendienteFocoRef.current = false;
      pinInputRef.current?.focus();
    }
  }, [guardando]);

  const cerrarLimpio = () => {
    if (guardandoRef.current) return;
    setPinNuevo('');
    setConfirmacion('');
    setError(null);
    onCerrar();
  };

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!persona || guardandoRef.current) return;

    if (!validarPinCuatroDigitos(pinNuevo)) {
      setError('El PIN debe tener exactamente 4 dígitos.');
      pinInputRef.current?.focus();
      return;
    }

    if (pinNuevo !== confirmacion) {
      setError('Los PIN no coinciden.');
      confirmacionInputRef.current?.focus();
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);
    setError(null);

    const pinAEnviar = pinNuevo;
    try {
      await servicio.cambiarPin(persona.id, pinAEnviar);
      setPinNuevo('');
      setConfirmacion('');
      onGuardado({ ...persona, tienePin: true });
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
      titulo={persona ? `Cambiar PIN de ${persona.nombre}` : 'Cambiar PIN'}
      onCerrar={cerrarLimpio}
      puedeCerrar={!guardando}
    >
      <p className="text-sm text-texto-secundario">
        El PIN anterior deja de servir en cuanto guardes el nuevo.
      </p>

      {error ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-4">
        <CampoTexto
          ref={pinInputRef}
          etiqueta="Nuevo PIN"
          name="pinNuevo"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          tamano="md"
          value={pinNuevo}
          onChange={(e) => setPinNuevo(e.target.value.replace(/\D/g, '').slice(0, 4))}
          disabled={guardando}
          required
        />

        <CampoTexto
          ref={confirmacionInputRef}
          etiqueta="Repetir nuevo PIN"
          name="confirmacionPin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          tamano="md"
          value={confirmacion}
          onChange={(e) => setConfirmacion(e.target.value.replace(/\D/g, '').slice(0, 4))}
          disabled={guardando}
          required
        />

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Boton type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar PIN'}
          </Boton>
          <Boton variante="secundario" onClick={cerrarLimpio} disabled={guardando}>
            Cancelar
          </Boton>
        </div>
      </form>
    </Dialogo>
  );
}
