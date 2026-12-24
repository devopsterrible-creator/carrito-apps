import { useEffect, useId, useState } from 'react';
import { HeaderShell } from './HeaderShell';
import { PanelInformacion } from './PanelInformacion';
import { PanelNavegacion } from './PanelNavegacion';
import type { ShellModularProps, TabPanelDerecho } from './tipos';

const CONSULTA_MOVIL = '(max-width: 767px)';

function esPantallaMovil(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(CONSULTA_MOVIL).matches;
}

export function ShellModular({
  tituloApp,
  ruta,
  gruposNavegacion,
  itemActivo,
  onNavegar,
  placeholderBuscador = 'Buscar…',
  valorBusqueda,
  onBuscar,
  inicialesCuenta,
  contenidoPaneles,
  children,
}: ShellModularProps) {
  const idBase = useId();
  const idPanelIzq = `${idBase}-panel-izq`;
  const idPanelDer = `${idBase}-panel-der`;

  const [esMovil, setEsMovil] = useState<boolean>(esPantallaMovil);
  const [izqAbierto, setIzqAbierto] = useState<boolean>(() => !esPantallaMovil());
  const [panelDerActivo, setPanelDerActivo] = useState<TabPanelDerecho | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const media = window.matchMedia(CONSULTA_MOVIL);
    const actualizar = (evento: MediaQueryListEvent) => {
      setEsMovil(evento.matches);
      if (evento.matches) {
        setIzqAbierto(false);
        setPanelDerActivo(null);
      }
    };

    media.addEventListener('change', actualizar);
    return () => media.removeEventListener('change', actualizar);
  }, []);

  useEffect(() => {
    const hayOverlayCerrable = panelDerActivo !== null || (esMovil && izqAbierto);
    if (!hayOverlayCerrable) return;

    const alPresionarTecla = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      if (panelDerActivo !== null) {
        setPanelDerActivo(null);
      } else if (esMovil && izqAbierto) {
        setIzqAbierto(false);
      }
    };

    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, [esMovil, izqAbierto, panelDerActivo]);

  const alternarMenuIzquierdo = () => {
    setIzqAbierto((abierto) => {
      const siguiente = !abierto;
      if (siguiente && esMovil) {
        setPanelDerActivo(null);
      }
      return siguiente;
    });
  };

  const alternarPanelDerecho = (tab: TabPanelDerecho) => {
    setPanelDerActivo((actual) => {
      const siguiente = actual === tab ? null : tab;
      if (siguiente !== null && esMovil) {
        setIzqAbierto(false);
      }
      return siguiente;
    });
  };

  const manejarNavegar = (id: string) => {
    onNavegar?.(id);
    if (esMovil) {
      setIzqAbierto(false);
    }
  };

  const cerrarSuperpuestosMovil = () => {
    setIzqAbierto(false);
    setPanelDerActivo(null);
  };

  const mostrarFondoMovil = esMovil && (izqAbierto || panelDerActivo !== null);

  return (
    <div className="h-dvh overflow-hidden bg-fondo text-texto flex flex-col">
      <HeaderShell
        tituloApp={tituloApp}
        ruta={ruta}
        menuAbierto={izqAbierto}
        onToggleMenu={alternarMenuIzquierdo}
        idPanelIzquierdo={idPanelIzq}
        panelDerechoActivo={panelDerActivo}
        onTogglePanelDerecho={alternarPanelDerecho}
        idPanelDerecho={idPanelDer}
        placeholderBuscador={placeholderBuscador}
        valorBusqueda={valorBusqueda}
        onBuscar={onBuscar}
        inicialesCuenta={inicialesCuenta}
      />

      <div className="flex flex-1 min-h-0 gap-3 p-3 relative overflow-hidden">
        {mostrarFondoMovil ? (
          <div
            aria-hidden="true"
            onClick={cerrarSuperpuestosMovil}
            className="md:hidden absolute inset-0 z-10 bg-texto/20"
          />
        ) : null}

        {izqAbierto ? (
          <PanelNavegacion
            id={idPanelIzq}
            grupos={gruposNavegacion}
            itemActivo={itemActivo}
            onNavegar={manejarNavegar}
            onCerrar={() => setIzqAbierto(false)}
          />
        ) : null}

        <main className="scroll-fino flex-1 min-w-0 min-h-0 overflow-y-auto pr-1">
          {children}
        </main>

        {panelDerActivo !== null ? (
          <PanelInformacion
            id={idPanelDer}
            tabActiva={panelDerActivo}
            onCambiarTab={setPanelDerActivo}
            onCerrar={() => setPanelDerActivo(null)}
            contenidoPaneles={contenidoPaneles}
          />
        ) : null}
      </div>
    </div>
  );
}
