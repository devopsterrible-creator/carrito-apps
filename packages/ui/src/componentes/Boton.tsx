import type { ButtonHTMLAttributes } from 'react';

export type VarianteBoton = 'primario' | 'secundario' | 'fantasma' | 'peligro';
export type TamanoBoton = 'sm' | 'md' | 'lg';

export interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: TamanoBoton;
}

const CLASES_VARIANTE: Record<VarianteBoton, string> = {
  primario: 'boton-resalte bg-marca text-sobre-marca',
  secundario:
    'bg-superficie text-texto border border-borde-fuerte hover:bg-superficie-sutil focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca',
  fantasma:
    'bg-transparent text-texto-secundario hover:bg-superficie-sutil hover:text-texto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca',
  peligro:
    'bg-transparent text-error hover:bg-error-suave focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-error',
};

const CLASES_TAMANO: Record<TamanoBoton, string> = {
  sm: 'min-h-12 px-3 text-xs gap-1.5',
  md: 'min-h-12 px-4 text-sm gap-2',
  lg: 'min-h-14 px-5 text-base gap-2',
};

export function Boton({
  variante = 'primario',
  tamano = 'md',
  type = 'button',
  className = '',
  ...props
}: BotonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-control font-medium transition-colors outline-none disabled:opacity-70 disabled:pointer-events-none cursor-pointer ${CLASES_VARIANTE[variante]} ${CLASES_TAMANO[tamano]} ${className}`.trim()}
      {...props}
    />
  );
}
