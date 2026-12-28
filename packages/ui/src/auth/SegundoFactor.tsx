import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Boton, CampoTexto } from '../componentes';
import { MarcoAcceso } from './MarcoAcceso';
import { obtenerMensajeError } from './mensajes';

export interface SegundoFactorProps {
  tituloApp?: string;
  desafio: string;
  franjaSuperior?: ReactNode;
  onVerificar: (desafio: string, codigo: string) => Promise<void>;
  onCancelar: () => void;
}

export function SegundoFactor({
  tituloApp,
  desafio,
  franjaSuperior,
  onVerificar,
  onCancelar,
}: SegundoFactorProps) {
  const [codigo, setCodigo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enviandoRef = useRef(false);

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
      titulo="Verificación en dos pasos"
      subtitulo="Ingresa el código de 6 dígitos de tu aplicación autenticadora."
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
          {enviando ? 'Verificando…' : 'Verificar'}
        </Boton>
      </form>

      <Boton variante="fantasma" onClick={onCancelar} className="w-full">
        Volver a ingresar
      </Boton>
    </MarcoAcceso>
  );
}
