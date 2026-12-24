import type { HTMLAttributes } from 'react';

export interface TarjetaProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article';
  /** Activa superficie de vidrio. Solo para tarjetas flotantes del shell; nunca en caja ni cocina. */
  vidrio?: boolean;
}

export function Tarjeta({
  as: Etiqueta = 'div',
  vidrio = false,
  className = '',
  ...props
}: TarjetaProps) {
  const clasesSuperficie = vidrio
    ? 'superficie-vidrio border border-borde rounded-tarjeta'
    : 'bg-superficie border border-borde rounded-tarjeta shadow-panel';

  return (
    <Etiqueta
      className={`${clasesSuperficie} ${className}`.trim()}
      {...props}
    />
  );
}
