import { X } from 'lucide-react';
import {
  ORDEN_TABS_PANEL_DERECHO,
  TITULOS_PANEL_DERECHO,
  type ContenidoPaneles,
  type TabPanelDerecho,
} from './tipos';

export interface PanelInformacionProps {
  id: string;
  tabActiva: TabPanelDerecho;
  onCambiarTab: (tab: TabPanelDerecho) => void;
  onCerrar: () => void;
  contenidoPaneles?: ContenidoPaneles;
}

const ENLACE_PRELINE = 'https://github.com/htmlstreamofficial/preline';

function AtribucionPreline({ conSeparador }: { conSeparador: boolean }) {
  return (
    <div
      className={`text-xs text-texto-tenue space-y-1 ${
        conSeparador ? 'border-t border-borde pt-3' : ''
      }`.trim()}
    >
      <p>
        Componentes de interfaz basados en{' '}
        <a
          href={ENLACE_PRELINE}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-marca-texto underline underline-offset-2 hover:text-texto"
        >
          Preline UI
        </a>{' '}
        (versión gratuita).
      </p>
    </div>
  );
}

export function PanelInformacion({
  id,
  tabActiva,
  onCambiarTab,
  onCerrar,
  contenidoPaneles,
}: PanelInformacionProps) {
  const idTabPanel = `${id}-contenido`;
  const contenidoPersonalizado = contenidoPaneles?.[tabActiva];

  return (
    <aside
      id={id}
      aria-label="Panel de información"
      className="shrink-0 w-panel-der min-h-0 rounded-tarjeta superficie-vidrio border border-borde flex flex-col overflow-hidden pb-2 max-md:absolute max-md:inset-y-3 max-md:left-3 max-md:right-3 max-md:w-auto max-md:z-20"
    >
      <div className="shrink-0 flex items-center justify-between px-4 pt-4 pb-2">
        <p className="font-semibold text-texto">{TITULOS_PANEL_DERECHO[tabActiva]}</p>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar panel"
          className="size-8 rounded-control text-texto-secundario hover:bg-superficie-sutil hover:text-texto grid place-items-center outline-none focus-visible:ring-2 focus-visible:ring-marca cursor-pointer"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Secciones de información"
        className="shrink-0 flex flex-wrap gap-1 px-3 pb-2 border-b border-borde"
      >
        {ORDEN_TABS_PANEL_DERECHO.map((tab) => {
          const activa = tab === tabActiva;
          return (
            <button
              key={tab}
              id={`${id}-tab-${tab}`}
              type="button"
              role="tab"
              aria-selected={activa}
              aria-controls={idTabPanel}
              onClick={() => onCambiarTab(tab)}
              className={`whitespace-nowrap rounded-control px-2 py-1.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-marca cursor-pointer ${
                activa
                  ? 'bg-marca-suave text-marca-texto font-medium'
                  : 'text-texto-secundario hover:bg-superficie-sutil hover:text-texto'
              }`}
            >
              {TITULOS_PANEL_DERECHO[tab]}
            </button>
          );
        })}
      </div>

      <div
        id={idTabPanel}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${tabActiva}`}
        className="flex-1 min-h-0 overflow-y-auto scroll-fino p-4 text-sm text-texto-secundario space-y-4"
      >
        {tabActiva === 'acerca' ? (
          <>
            {contenidoPersonalizado ? (
              <div className="space-y-2">{contenidoPersonalizado}</div>
            ) : null}
            <AtribucionPreline conSeparador={Boolean(contenidoPersonalizado)} />
          </>
        ) : contenidoPersonalizado ? (
          contenidoPersonalizado
        ) : (
          <p className="text-texto-tenue">
            Sin información disponible en {TITULOS_PANEL_DERECHO[tabActiva].toLowerCase()}.
          </p>
        )}
      </div>
    </aside>
  );
}
