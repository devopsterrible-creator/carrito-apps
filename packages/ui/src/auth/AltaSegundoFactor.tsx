import { Check, Copy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Boton, CampoTexto } from '../componentes';
import { MarcoAcceso } from './MarcoAcceso';
import { obtenerMensajeError } from './mensajes';

export interface AltaSegundoFactorProps {
  tituloApp?: string;
  desafio: string;
  uriOtp: string;
  franjaSuperior?: ReactNode;
  onVerificar: (desafio: string, codigo: string) => Promise<void>;
  onCancelar: () => void;
}

function extraerSecretoOtp(uriOtp: string): string {
  try {
    const url = new URL(uriOtp);
    const secreto = url.searchParams.get('secret');
    return secreto?.trim() || uriOtp;
  } catch {
    return uriOtp;
  }
}

export function AltaSegundoFactor({
  tituloApp,
  desafio,
  uriOtp,
  franjaSuperior,
  onVerificar,
  onCancelar,
}: AltaSegundoFactorProps) {
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const enviandoRef = useRef(false);

  const secreto = useMemo(() => extraerSecretoOtp(uriOtp), [uriOtp]);

  const copiarSecreto = async () => {
    try {
      await navigator.clipboard.writeText(secreto);
      setCopiado(true);
    } catch {
      setError('No se pudo copiar la clave. Selecciónala y cópiala a mano.');
    }
  };

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviandoRef.current) return;

    const digitos = codigo.replace(/\D/g, '');
    if (digitos.length !== 6) {
      setError('Ingresa el código de 6 dígitos.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setError(null);

    try {
      await onVerificar(desafio, digitos);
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
      titulo="Activar verificación en dos pasos"
      subtitulo="Escanea este código con tu aplicación autenticadora o copia la clave."
      franjaSuperior={franjaSuperior}
    >
      <div className="flex flex-col items-center gap-3">
        <div className="rounded-panel bg-qr-fondo p-4 border border-borde">
          <QRCodeSVG
            value={uriOtp}
            size={180}
            level="M"
            bgColor="var(--color-qr-fondo)"
            fgColor="var(--color-qr-tinta)"
            title="Código QR para configurar la verificación en dos pasos"
            data-qr-codigo="true"
          />
        </div>

        <div className="w-full rounded-control border border-borde bg-superficie-sutil p-3 space-y-2">
          <p className="text-xs text-texto-secundario">Clave manual:</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 break-all font-mono text-sm text-texto select-all">
              {secreto}
            </code>
            <Boton
              variante="secundario"
              tamano="sm"
              onClick={() => void copiarSecreto()}
              aria-label="Copiar clave"
              className="shrink-0"
            >
              {copiado ? (
                <Check aria-hidden="true" className="size-4" />
              ) : (
                <Copy aria-hidden="true" className="size-4" />
              )}
              <span>{copiado ? 'Copiada' : 'Copiar'}</span>
            </Boton>
          </div>
        </div>
      </div>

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
          etiqueta="Código de 6 dígitos"
          name="codigo"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          tamano="md"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
          disabled={enviando}
          className="tracking-widest text-center text-lg font-medium"
          required
        />

        <Boton type="submit" disabled={enviando} className="w-full">
          {enviando ? 'Activando…' : 'Activar y continuar'}
        </Boton>
      </form>

      <Boton variante="fantasma" onClick={onCancelar} className="w-full">
        Volver a ingresar
      </Boton>
    </MarcoAcceso>
  );
}
