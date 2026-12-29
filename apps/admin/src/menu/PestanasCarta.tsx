import type { MouseEvent } from 'react';

export type IdPestanaCarta = 'productos' | 'opciones' | 'combos';

export interface DefinicionPestanaCarta {
  id: IdPestanaCarta;
  etiqueta: string;
  ruta: string;
}

export const PESTANAS_CARTA: readonly DefinicionPestanaCarta[] = [
  { id: 'productos', etiqueta: 'Productos', ruta: '/carta' },
  { id: 'opciones', etiqueta: 'Opciones', ruta: '/carta/opciones' },
  { id: 'combos', etiqueta: 'Combos y promociones', ruta: '/carta/combos' },
];

export interface PestanasCartaProps {
  activa: IdPestanaCarta;
  onNavegar: (ruta: string) => void;
  pestanas?: readonly DefinicionPestanaCarta[];
}

/**
 * Navegación por pestañas de la carta mediante enlaces con `aria-current="page"`.
 * Mantiene altura táctil de 48 px y cabe en 360 px sin desplazamiento horizontal.
 */
export function PestanasCarta({
  activa,
  onNavegar,
  pestanas = PESTANAS_CARTA,
}: PestanasCartaProps) {
  const manejarClick = (ruta: string) => (evento: MouseEvent<HTMLAnchorElement>) => {
    if (
      evento.defaultPrevented ||
      evento.button !== 0 ||
      evento.metaKey ||
      evento.ctrlKey ||
      evento.shiftKey ||
      evento.altKey
    ) {
      return;
    }
    evento.preventDefault();
    onNavegar(ruta);
  };

  return (
    <nav aria-label="Secciones de la carta" className="border-b border-borde">
      <ul className="flex flex-wrap gap-1">
        {pestanas.map((pestana) => {
          const esActiva = pestana.id === activa;
          return (
            <li key={pestana.id}>
              <a
                href={pestana.ruta}
                aria-current={esActiva ? 'page' : undefined}
                onClick={manejarClick(pestana.ruta)}
                className={`inline-flex min-h-12 items-center px-4 text-sm font-medium border-b-2 transition-colors outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca ${
                  esActiva
                    ? 'border-marca text-marca-texto font-semibold'
                    : 'border-transparent text-texto-secundario hover:text-texto hover:border-borde-fuerte'
                }`}
              >
                {pestana.etiqueta}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
