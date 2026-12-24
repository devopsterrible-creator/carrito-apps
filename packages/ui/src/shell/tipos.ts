import type { ReactNode } from 'react';

export type TabPanelDerecho = 'perfil' | 'cuenta' | 'sistema' | 'ayuda' | 'acerca';

export const ORDEN_TABS_PANEL_DERECHO: readonly TabPanelDerecho[] = [
  'perfil',
  'cuenta',
  'sistema',
  'ayuda',
  'acerca',
];

export const TITULOS_PANEL_DERECHO: Record<TabPanelDerecho, string> = {
  perfil: 'Perfil',
  cuenta: 'Cuenta',
  sistema: 'Sistema',
  ayuda: 'Ayuda',
  acerca: 'Acerca de',
};

export interface ItemNavegacion {
  id: string;
  etiqueta: string;
  icono?: ReactNode;
}

export interface GrupoNavegacion {
  titulo: string;
  items: ItemNavegacion[];
}

export type ContenidoPaneles = Partial<Record<TabPanelDerecho, ReactNode>>;

export interface ShellModularProps {
  tituloApp: string;
  ruta?: string[];
  gruposNavegacion: GrupoNavegacion[];
  itemActivo?: string;
  onNavegar?: (id: string) => void;
  placeholderBuscador?: string;
  valorBusqueda?: string;
  onBuscar?: (texto: string) => void;
  inicialesCuenta?: string;
  contenidoPaneles?: ContenidoPaneles;
  children: ReactNode;
}
