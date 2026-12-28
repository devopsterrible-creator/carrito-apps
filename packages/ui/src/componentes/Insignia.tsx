import type { HTMLAttributes } from 'react';

export type VarianteInsignia = 'neutro' | 'marca' | 'ok' | 'alerta' | 'error';

export interface InsigniaProps extends HTMLAttributes<HTMLSpanElement> {
  variante?: VarianteInsignia;
}

const CLASES_VARIANTE: Record<VarianteInsignia, string> = {
  neutro: 'bg-superficie-sutil text-texto-secundario',
  marca: 'bg-marca-suave text-marca-texto',
  ok: 'bg-ok-suave text-ok-texto',
  alerta: 'bg-alerta-suave text-alerta-texto',
  error: 'bg-error-suave text-error',
};

export function Insignia({
  variante = 'neutro',
  className = '',
  ...props
}: InsigniaProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${CLASES_VARIANTE[variante]} ${className}`.trim()}
      {...props}
    />
  );
}
