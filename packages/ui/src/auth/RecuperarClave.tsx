import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Boton, CampoTexto } from '../componentes';
import { MarcoAcceso } from './MarcoAcceso';
import { MENSAJE_RECUPERACION_ENVIADA, obtenerMensajeError } from './mensajes';

export interface RecuperarClaveProps {
  tituloApp?: string;
  franjaSuperior?: ReactNode;
  onPedirRecuperacion: (correo: string) => Promise<void>;
  onVolverIngreso: () => void;
}

export function RecuperarClave({
  tituloApp,
  franjaSuperior,
  onPedirRecuperacion,
  onVolverIngreso,
}: RecuperarClaveProps) {
  const [correo, setCorreo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enviandoRef = useRef(false);

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviandoRef.current) return;

    const correoLimpio = correo.trim();
    if (!correoLimpio) {
      setError('Ingresa tu correo electrónico.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setError(null);

    try {
      await onPedirRecuperacion(correoLimpio);
      setEnviado(true);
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
      titulo="Recuperar contraseña"
      subtitulo="Te enviaremos un enlace para crear una nueva contraseña."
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

      {enviado ? (
        <div className="space-y-4">
          <div
            role="status"
            className="rounded-control border border-ok bg-ok-suave px-3 py-3 text-sm text-ok"
          >
            {MENSAJE_RECUPERACION_ENVIADA}
          </div>
          <Boton variante="secundario" onClick={onVolverIngreso} className="w-full">
            Volver a ingresar
          </Boton>
        </div>
      ) : (
        <>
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

            <Boton type="submit" disabled={enviando} className="w-full">
              {enviando ? 'Enviando…' : 'Enviar enlace'}
            </Boton>
          </form>

          <Boton variante="fantasma" onClick={onVolverIngreso} className="w-full">
            Volver a ingresar
          </Boton>
        </>
      )}
    </MarcoAcceso>
  );
}
