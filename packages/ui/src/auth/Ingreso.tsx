import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Boton, CampoTexto } from '../componentes';
import { CampoClave } from './CampoClave';
import { MarcoAcceso } from './MarcoAcceso';
import { obtenerMensajeError } from './mensajes';

export interface IngresoProps {
  tituloApp: string;
  titulo?: string;
  subtitulo?: string;
  aviso?: string | null;
  errorExterno?: string | null;
  franjaSuperior?: ReactNode;
  vidrio?: boolean;
  onIngresar: (correo: string, clave: string) => Promise<void>;
  onIrRecuperar?: () => void;
}

export function Ingreso({
  tituloApp,
  titulo = 'Ingresar',
  subtitulo = 'Usa tu correo y contraseña para continuar.',
  aviso,
  errorExterno,
  franjaSuperior,
  vidrio = true,
  onIngresar,
  onIrRecuperar,
}: IngresoProps) {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enviandoRef = useRef(false);

  const errorVisible = error ?? errorExterno ?? null;

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviandoRef.current) return;

    const correoLimpio = correo.trim();
    if (!correoLimpio || !clave) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setError(null);

    try {
      await onIngresar(correoLimpio, clave);
    } catch (err: unknown) {
      setError(obtenerMensajeError(err));
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  };

  return (
    <MarcoAcceso
      etiquetaApp={tituloApp}
      titulo={titulo}
      subtitulo={subtitulo}
      franjaSuperior={franjaSuperior}
      vidrio={vidrio}
    >
      {aviso ? (
        <div
          role="status"
          className="rounded-control border border-ok bg-ok-suave px-3 py-2.5 text-sm text-ok"
        >
          {aviso}
        </div>
      ) : null}

      {errorVisible ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
        >
          {errorVisible}
        </div>
      ) : null}

      <form onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-4">
        <CampoTexto
          etiqueta="Correo electrónico"
          type="email"
          name="correo"
          autoComplete="username"
          inputMode="email"
          tamano="md"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          disabled={enviando}
          required
        />

        <CampoClave
          etiqueta="Contraseña"
          name="clave"
          autoComplete="current-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          disabled={enviando}
          required
        />

        <Boton type="submit" disabled={enviando} className="w-full">
          {enviando ? 'Ingresando…' : 'Ingresar'}
        </Boton>
      </form>

      {onIrRecuperar ? (
        <div className="pt-1 text-center">
          <button
            type="button"
            onClick={onIrRecuperar}
            className="min-h-12 px-3 rounded-control text-sm font-medium text-marca-texto underline underline-offset-2 hover:text-texto outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca cursor-pointer"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
      ) : null}
    </MarcoAcceso>
  );
}
