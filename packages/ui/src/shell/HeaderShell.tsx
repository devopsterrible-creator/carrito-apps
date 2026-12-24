import { CircleHelp, Menu, Search, Settings, User } from 'lucide-react';
import type { TabPanelDerecho } from './tipos';

export interface HeaderShellProps {
  tituloApp: string;
  ruta?: string[];
  menuAbierto: boolean;
  onToggleMenu: () => void;
  idPanelIzquierdo: string;
  panelDerechoActivo: TabPanelDerecho | null;
  onTogglePanelDerecho: (tab: TabPanelDerecho) => void;
  idPanelDerecho: string;
  placeholderBuscador: string;
  valorBusqueda?: string;
  onBuscar?: (texto: string) => void;
  inicialesCuenta?: string;
}

export function HeaderShell({
  tituloApp,
  ruta,
  menuAbierto,
  onToggleMenu,
  idPanelIzquierdo,
  panelDerechoActivo,
  onTogglePanelDerecho,
  idPanelDerecho,
  placeholderBuscador,
  valorBusqueda,
  onBuscar,
  inicialesCuenta,
}: HeaderShellProps) {
  const textoRuta = ruta && ruta.length > 0 ? `/ ${ruta.join(' / ')}` : null;

  return (
    <header className="h-header shrink-0 bg-superficie border-b border-borde flex items-center gap-2 px-3 z-30">
      <button
        type="button"
        onClick={onToggleMenu}
        aria-label="Mostrar u ocultar menú"
        aria-expanded={menuAbierto}
        aria-controls={idPanelIzquierdo}
        title="Menú"
        className="size-9 shrink-0 rounded-control text-texto hover:bg-superficie-sutil grid place-items-center outline-none focus-visible:ring-2 focus-visible:ring-marca cursor-pointer"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>

      <div className="font-semibold text-texto whitespace-nowrap ml-0.5">{tituloApp}</div>

      {textoRuta ? (
        <div className="text-sm text-texto-tenue hidden sm:block truncate">{textoRuta}</div>
      ) : null}

      <div className="flex-1 min-w-0 max-w-md mx-auto px-1">
        <div className="relative flex items-center">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 size-4 text-texto-tenue"
          />
          <input
            type="search"
            aria-label={placeholderBuscador}
            placeholder={placeholderBuscador}
            value={valorBusqueda}
            onChange={(evento) => onBuscar?.(evento.target.value)}
            className="w-full h-9 rounded-control bg-superficie-sutil pl-8 pr-3 text-sm text-texto placeholder:text-texto-tenue outline-none focus:ring-2 focus:ring-marca"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => onTogglePanelDerecho('ayuda')}
        aria-label="Ayuda"
        aria-pressed={panelDerechoActivo === 'ayuda'}
        aria-controls={idPanelDerecho}
        title="Ayuda"
        className={`size-9 shrink-0 rounded-control grid place-items-center outline-none focus-visible:ring-2 focus-visible:ring-marca cursor-pointer ${
          panelDerechoActivo === 'ayuda'
            ? 'bg-marca-suave text-marca-texto'
            : 'text-texto-secundario hover:bg-superficie-sutil hover:text-texto'
        }`}
      >
        <CircleHelp aria-hidden="true" className="size-5" />
      </button>

      <button
        type="button"
        onClick={() => onTogglePanelDerecho('sistema')}
        aria-label="Configuración del sistema"
        aria-pressed={panelDerechoActivo === 'sistema'}
        aria-controls={idPanelDerecho}
        title="Configuración"
        className={`size-9 shrink-0 rounded-control grid place-items-center outline-none focus-visible:ring-2 focus-visible:ring-marca cursor-pointer ${
          panelDerechoActivo === 'sistema'
            ? 'bg-marca-suave text-marca-texto'
            : 'text-texto-secundario hover:bg-superficie-sutil hover:text-texto'
        }`}
      >
        <Settings aria-hidden="true" className="size-5" />
      </button>

      <button
        type="button"
        onClick={() => onTogglePanelDerecho('cuenta')}
        aria-label="Cuenta y perfil"
        aria-pressed={panelDerechoActivo === 'cuenta'}
        aria-controls={idPanelDerecho}
        title="Cuenta"
        className="size-8 shrink-0 rounded-full boton-resalte bg-marca text-sobre-marca grid place-items-center text-xs font-medium outline-none cursor-pointer"
      >
        {inicialesCuenta ? (
          <span>{inicialesCuenta}</span>
        ) : (
          <User aria-hidden="true" className="size-4" />
        )}
      </button>
    </header>
  );
}
