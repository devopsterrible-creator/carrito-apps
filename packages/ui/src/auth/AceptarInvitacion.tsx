import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Boton } from '../componentes';
import { CampoClave } from './CampoClave';
import { MarcoAcceso } from './MarcoAcceso';
import { obtenerCodigoError, obtenerMensajeError } from './mensajes';

export interface AceptarInvitacionProps {
  tituloApp?: string;
  token: string | null;
  franjaSuperior?: ReactNode;
  onAceptar: (token: string, claveNueva: string) => Promise<void>;
  onVolverIngreso: (mensajeAviso?: string) => void;
}

const MENSAJE_INVITACION_INVALIDA =
  'Este enlace venció o ya fue usado. Pídele una nueva invitación a quien te invitó.';

export function AceptarInvitacion({
  tituloApp,
  token,
  franjaSuperior,
  onAceptar,
  onVolverIngreso,
}: AceptarInvitacionProps) {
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

    if (claveNueva !== confirmacion) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setError(null);

    try {
      await onAceptar(token, claveNueva);
      onVolverIngreso('Tu cuenta está lista. Ya puedes ingresar con tu nueva contraseña.');
    } catch (err: unknown) {
      const codigo = obtenerCodigoError(err);
      if (codigo === 'enlace_invalido') {
        setEnlaceInvalido(true);
        setError(MENSAJE_INVITACION_INVALIDA);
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
        titulo="Aceptar invitación"
        franjaSuperior={franjaSuperior}
      >
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {error ?? MENSAJE_INVITACION_INVALIDA}
        </div>
        <Boton variante="secundario" onClick={() => onVolverIngreso()} className="w-full">
          Ir a ingresar
        </Boton>
      </MarcoAcceso>
    );
  }

  return (
    <MarcoAcceso
      etiquetaApp={tituloApp}
      titulo="Aceptar invitación"
      subtitulo="Crea tu contraseña para activar la cuenta."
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
        <CampoClave
          etiqueta="Nueva contraseña"
          name="claveNueva"
          autoComplete="new-password"
          value={claveNueva}
          onChange={(e) => setClaveNueva(e.target.value)}
          disabled={enviando}
          required
        />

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
          {enviando ? 'Activando…' : 'Activar cuenta'}
        </Boton>
      </form>
    </MarcoAcceso>
  );
}
