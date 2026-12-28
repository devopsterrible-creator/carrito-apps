export interface InterruptorProps {
  encendido: boolean;
  nombreAccesible: string;
  etiquetaEncendido: string;
  etiquetaApagado: string;
  onCambiar: (siguiente: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Interruptor accesible (`role="switch"`) de un solo toque con altura mínima de 48 px.
 */
export function Interruptor({
  encendido,
  nombreAccesible,
  etiquetaEncendido,
  etiquetaApagado,
  onCambiar,
  disabled = false,
  className = '',
}: InterruptorProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={encendido}
      aria-label={nombreAccesible}
      disabled={disabled}
      onClick={() => onCambiar(!encendido)}
      className={`min-h-12 inline-flex items-center gap-2.5 rounded-control border px-3 text-sm font-medium transition-colors outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-60 disabled:pointer-events-none cursor-pointer ${
        encendido
          ? 'border-ok bg-ok-suave text-ok-texto'
          : 'border-error bg-error-suave text-error'
      } ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          encendido ? 'bg-ok' : 'bg-borde-fuerte'
        }`}
      >
        <span
          className={`inline-block size-4 rounded-full bg-superficie transition-transform ${
            encendido ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
      <span className="whitespace-nowrap">
        {encendido ? etiquetaEncendido : etiquetaApagado}
      </span>
    </button>
  );
}
