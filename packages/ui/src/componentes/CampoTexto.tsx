import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';

export type TamanoCampoTexto = 'sm' | 'md';

export interface CampoTextoProps extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta?: string;
  error?: string;
  iconoInicio?: ReactNode;
  elementoFinal?: ReactNode;
  /** `sm` (36 px, por defecto) mantiene el buscador del shell; `md` (48 px) cumple tamaño táctil. */
  tamano?: TamanoCampoTexto;
  ref?: Ref<HTMLInputElement>;
}

const CLASES_TAMANO: Record<TamanoCampoTexto, string> = {
  sm: 'h-9',
  md: 'min-h-12 h-12',
};

export function CampoTexto({
  etiqueta,
  error,
  iconoInicio,
  elementoFinal,
  tamano = 'sm',
  id,
  className = '',
  ref,
  ...props
}: CampoTextoProps) {
  const idGenerado = useId();
  const idInput = id ?? idGenerado;
  const idError = `${idInput}-error`;
  const clasePadInicio = iconoInicio ? 'pl-9' : 'pl-3';
  const clasePadFinal = elementoFinal ? (tamano === 'md' ? 'pr-12' : 'pr-9') : 'pr-3';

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
          ref={ref}
          id={idInput}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          className={`w-full ${CLASES_TAMANO[tamano]} rounded-control border bg-superficie text-sm text-texto placeholder:text-texto-tenue outline-none transition-shadow focus:ring-2 ${clasePadInicio} ${clasePadFinal} ${
            error
              ? 'border-error focus:ring-error'
              : 'border-borde-fuerte focus:ring-marca'
          } disabled:opacity-50 disabled:pointer-events-none ${className}`.trim()}
          {...props}
        />
        {elementoFinal ? (
          <span className="absolute right-0 flex items-center">{elementoFinal}</span>
        ) : null}
      </div>
      {error ? (
        <p id={idError} role="alert" className="text-xs text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
