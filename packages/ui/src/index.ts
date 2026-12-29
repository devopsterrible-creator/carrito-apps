// Componentes compartidos de las cuatro apps.
export {
  Acordeon,
  Boton,
  CampoPrecio,
  CampoTexto,
  Casilla,
  CodigoQr,
  Dialogo,
  Insignia,
  Interruptor,
  Tarjeta,
  type AcordeonProps,
  type BotonProps,
  type CampoPrecioProps,
  type CampoTextoProps,
  type CasillaProps,
  type CodigoQrProps,
  type DialogoProps,
  type InsigniaProps,
  type InterruptorProps,
  type TamanoBoton,
  type VarianteBoton,
  type VarianteInsignia,
} from './componentes';
export {
  PRECIO_MAXIMO_CLP,
  analizarPrecioClp,
  calcularCursorPrecio,
  formatearPrecioClp,
  leerPrecioClp,
  type ResultadoAnalisisPrecio,
} from './moneda';
export { validarCorreo } from './validaciones';
export {
  ORDEN_TABS_PANEL_DERECHO,
  ShellModular,
  TITULOS_PANEL_DERECHO,
  type ContenidoPaneles,
  type GrupoNavegacion,
  type ItemNavegacion,
  type ShellModularProps,
  type TabPanelDerecho,
} from './shell';
