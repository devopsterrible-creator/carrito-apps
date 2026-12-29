export {
  CamposVigencia,
  type CamposVigenciaProps,
  type ModoVigencia,
} from './CamposVigencia';
export { CartelQr, type CartelQrProps } from './CartelQr';
export { DialogoCategoria, type DialogoCategoriaProps } from './DialogoCategoria';
export {
  FormularioGrupoOpciones,
  type FormularioGrupoOpcionesProps,
} from './FormularioGrupoOpciones';
export {
  FormularioProducto,
  type FormularioProductoProps,
} from './FormularioProducto';
export {
  PESTANAS_CARTA,
  PestanasCarta,
  type DefinicionPestanaCarta,
  type IdPestanaCarta,
  type PestanasCartaProps,
} from './PestanasCarta';
export {
  LADO_MAXIMO_FOTO_PX,
  TAMANO_MAXIMO_FOTO_BYTES,
  TIPOS_FOTO_ADMITIDOS,
  blobADataUrl,
  calcularDimensionesFoto,
  procesarFotoParaSubir,
  validarTipoFoto,
  type FotoProcesada,
} from './foto';
export {
  calcularVistaPreviaPrecio,
  describirReglaSeleccion,
  formatearPrecioExtra,
  type DatosVistaPreviaPrecio,
  type ResultadoVistaPreviaPrecio,
} from './opciones';
export {
  ErrorMenu,
  MENSAJES_ERROR_MENU,
  buscarEnPaginas,
  cargarTodasPaginas,
  obtenerMensajeErrorMenu,
  type CambioCategoria,
  type CambioGrupoOpciones,
  type CambioOpcion,
  type CambioProducto,
  type Categoria,
  type CodigoErrorMenu,
  type Disponibilidad,
  type FiltrosProductos,
  type FotoGuardada,
  type GrupoOpciones,
  type GruposDelProducto,
  type Opcion,
  type OrdenCategorias,
  type OrdenProductos,
  type PaginaCategorias,
  type PaginaGruposOpciones,
  type PaginaProductos,
  type Producto,
  type ServicioMenu,
  type TipoProducto,
  type Vigencia,
} from './tipos';
export {
  DIAS_SEMANA_ORDENADOS,
  FECHA_VIGENCIA_MAX,
  FECHA_VIGENCIA_MIN,
  construirVigencia,
  describirVigencia,
  esVigenciaSiempre,
  fechaVigenciaEnRango,
  formatearFechaVigencia,
  normalizarDiasSemana,
  type EntradaVigencia,
} from './vigencia';
export { VistaCarta, type VistaCartaProps } from './VistaCarta';
export {
  VistaCartelesQr,
  esUrlCartaValida,
  type VistaCartelesQrProps,
} from './VistaCartelesQr';
export { VistaCombos, type VistaCombosProps } from './VistaCombos';
export { VistaOpciones, type VistaOpcionesProps } from './VistaOpciones';
