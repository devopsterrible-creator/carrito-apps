import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Boton } from '../componentes';
import { CampoClave } from './CampoClave';
import { MarcoAcceso } from './MarcoAcceso';
import {
  LARGO_MINIMO_CLAVE,
  MENSAJE_CLAVE_RESTABLECIDA,
  REGLA_CLAVE,
  obtenerCodigoError,
  obtenerMensajeError,
} from './mensajes';
import { ErrorSesion } from './tipos';

export interface RestablecerClaveProps {
  tituloApp?: string;
  token: string | null;
  franjaSuperior?: ReactNode;
  onRestablecer: (token: string, claveNueva: string) => Promise<void>;
  onIrRecuperar: () => void;
  onCompletado: (mensajeAviso: string) => void;
}

export function RestablecerClave({
  tituloApp,
  token,
  franjaSuperior,
  onRestablecer,
  onIrRecuperar,
  onCompletado,
}: RestablecerClaveProps) {
  const idRegla = useId();
  const [claveNueva, setClaveNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enlaceInvalido, setEnlaceInvalido] = useState(!token);
  const enviandoRef = useRef(false);

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviandoRef.current || !token) return;

    if (!claveNueva || !confirmacion) {
      setError('Completa ambos campos de contraseña.');
      return;
    }

    if (claveNueva.length < LARGO_MINIMO_CLAVE) {
      setError(obtenerMensajeError(new ErrorSesion('clave_debil')));
      return;
    }

    if (claveNueva !== confirmacion) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setError(null);

    try {
      await onRestablecer(token, claveNueva);
      onCompletado(MENSAJE_CLAVE_RESTABLECIDA);
    } catch (err: unknown) {
      const codigo = obtenerCodigoError(err);
      if (codigo === 'enlace_invalido') {
        setEnlaceInvalido(true);
        setError('Este enlace venció o ya fue usado. Pide uno nuevo para continuar.');
      } else {
        setError(obtenerMensajeError(err));
      }
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  };

  if (enlaceInvalido) {
    return (
      <MarcoAcceso
        etiquetaApp={tituloApp}
        titulo="Restablecer contraseña"
        franjaSuperior={franjaSuperior}
      >
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {error ?? 'Este enlace venció o ya fue usado. Pide uno nuevo para continuar.'}
        </div>
        <Boton onClick={onIrRecuperar} className="w-full">
          Pedir otro enlace
        </Boton>
      </MarcoAcceso>
    );
  }

  return (
    <MarcoAcceso
      etiquetaApp={tituloApp}
      titulo="Restablecer contraseña"
      subtitulo="Elige tu nueva contraseña. Al guardar se cerrarán las demás sesiones."
      franjaSuperior={franjaSuperior}
    >
      {error ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-4">
        <div className="space-y-1">
          <CampoClave
            etiqueta="Nueva contraseña"
            name="claveNueva"
            autoComplete="new-password"
            aria-describedby={idRegla}
            value={claveNueva}
            onChange={(e) => setClaveNueva(e.target.value)}
            disabled={enviando}
            required
          />
          <p id={idRegla} className="text-xs text-texto-secundario">
            {REGLA_CLAVE}
          </p>
        </div>

        <CampoClave
          etiqueta="Repetir nueva contraseña"
          name="confirmacion"
          autoComplete="new-password"
          value={confirmacion}
          onChange={(e) => setConfirmacion(e.target.value)}
          disabled={enviando}
          required
        />

        <Boton type="submit" disabled={enviando} className="w-full">
          {enviando ? 'Guardando…' : 'Guardar contraseña'}
        </Boton>
      </form>
    </MarcoAcceso>
  );
}
