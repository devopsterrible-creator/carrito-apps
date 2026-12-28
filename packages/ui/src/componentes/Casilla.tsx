import { useId, type InputHTMLAttributes } from 'react';

export interface CasillaProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  etiqueta: string;
  descripcion?: string;
}

/** Casilla accesible con área táctil mínima de 48 px. */
export function Casilla({
  etiqueta,
  descripcion,
  id,
  className = '',
  disabled,
  ...props
}: CasillaProps) {
  const idGenerado = useId();
  const idInput = id ?? idGenerado;
  const idDescripcion = descripcion ? `${idInput}-desc` : undefined;

  return (
    <label
      htmlFor={idInput}
      className={`min-h-12 flex items-center gap-3 rounded-control border border-borde bg-superficie px-3 py-2 cursor-pointer transition-colors hover:bg-superficie-sutil has-[:checked]:border-marca has-[:checked]:bg-marca-suave has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-marca ${
        disabled ? 'opacity-60 pointer-events-none' : ''
      } ${className}`.trim()}
    >
      <input
        id={idInput}
        type="checkbox"
        disabled={disabled}
        aria-describedby={props['aria-describedby'] ?? idDescripcion}
        className="size-5 shrink-0 rounded accent-marca cursor-pointer outline-none"
        {...props}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-texto">{etiqueta}</span>
        {descripcion ? (
          <span id={idDescripcion} className="block text-xs text-texto-secundario">
            {descripcion}
          </span>
        ) : null}
      </span>
    </label>
  );
}
