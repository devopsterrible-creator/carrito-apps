import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface CampoTextoProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta?: string;
  error?: string;
  iconoInicio?: ReactNode;
}

export function CampoTexto({
  etiqueta,
  error,
  iconoInicio,
  id,
  className = '',
  ...props
}: CampoTextoProps) {
  const idGenerado = useId();
  const idInput = id ?? idGenerado;
  const idError = `${idInput}-error`;

  return (
    <div className="block space-y-1">
      {etiqueta ? (
        <label htmlFor={idInput} className="block text-sm font-medium text-texto">
          {etiqueta}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {iconoInicio ? (
          <span className="pointer-events-none absolute left-3 text-texto-tenue flex items-center">
            {iconoInicio}
          </span>
        ) : null}
        <input
          id={idInput}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          className={`w-full h-9 rounded-control border bg-superficie text-sm text-texto placeholder:text-texto-tenue outline-none transition-shadow focus:ring-2 ${
            iconoInicio ? 'pl-9 pr-3' : 'px-3'
          } ${
            error
              ? 'border-error focus:ring-error'
              : 'border-borde-fuerte focus:ring-marca'
          } disabled:opacity-50 disabled:pointer-events-none ${className}`.trim()}
          {...props}
        />
      </div>
      {error ? (
        <p id={idError} className="text-xs text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
