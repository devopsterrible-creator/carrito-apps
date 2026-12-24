import { X } from 'lucide-react';
import type { GrupoNavegacion } from './tipos';

export interface PanelNavegacionProps {
  id: string;
  grupos: GrupoNavegacion[];
  itemActivo?: string;
  onNavegar?: (id: string) => void;
  onCerrar: () => void;
}

export function PanelNavegacion({
  id,
  grupos,
  itemActivo,
  onNavegar,
  onCerrar,
}: PanelNavegacionProps) {
  return (
    <aside
      id={id}
      aria-label="Navegación principal"
      className="shrink-0 w-panel-izq min-h-0 rounded-tarjeta superficie-vidrio border border-borde flex flex-col overflow-hidden py-2 max-md:absolute max-md:inset-y-3 max-md:left-3 max-md:z-20"
    >
      <div className="md:hidden shrink-0 flex items-center justify-between px-4 pb-2 mb-1 border-b border-borde">
        <span className="text-sm font-semibold text-texto">Menú</span>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar menú"
          className="size-8 rounded-control text-texto-secundario hover:bg-superficie-sutil hover:text-texto grid place-items-center outline-none focus-visible:ring-2 focus-visible:ring-marca cursor-pointer"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scroll-fino px-3 py-1">
        <nav className="space-y-4 text-sm">
          {grupos.map((grupo) => (
            <div key={grupo.titulo} className="space-y-1">
              <p className="px-2 pt-1 pb-1 text-xs uppercase tracking-wide text-texto-tenue">
                {grupo.titulo}
              </p>
              {grupo.items.map((item) => {
                const activo = item.id === itemActivo;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={activo ? 'page' : undefined}
                    onClick={() => onNavegar?.(item.id)}
                    className={`w-full flex items-center gap-2 rounded-control px-3 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-marca cursor-pointer ${
                      activo
                        ? 'bg-marca-suave text-marca-texto font-medium'
                        : 'text-texto hover:bg-superficie-sutil'
                    }`}
                  >
                    {item.icono ? <span className="shrink-0">{item.icono}</span> : null}
                    <span className="truncate">{item.etiqueta}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>
    </aside>
  );
}
