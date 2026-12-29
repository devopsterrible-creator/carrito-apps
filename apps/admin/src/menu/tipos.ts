import type { components } from '@carrito/api-client';

export type Categoria = components['schemas']['Categoria'];
export type CambioCategoria = components['schemas']['CambioCategoria'];
export type OrdenCategorias = components['schemas']['OrdenCategorias'];
export type PaginaCategorias = components['schemas']['PaginaOfCategoria'];

export type Producto = components['schemas']['Producto'];
export type CambioProducto = components['schemas']['CambioProducto'];
export type OrdenProductos = components['schemas']['OrdenProductos'];
export type PaginaProductos = components['schemas']['PaginaOfProducto'];
export type TipoProducto = components['schemas']['TipoProducto'];
export type Disponibilidad = components['schemas']['Disponibilidad'];
export type FotoGuardada = components['schemas']['FotoGuardada'];
export type Vigencia = components['schemas']['Vigencia'];

export type GrupoOpciones = components['schemas']['GrupoOpciones'];
export type Opcion = components['schemas']['Opcion'];
export type CambioGrupoOpciones = components['schemas']['CambioGrupoOpciones'];
export type CambioOpcion = components['schemas']['CambioOpcion'];
export type GruposDelProducto = components['schemas']['GruposDelProducto'];
export type PaginaGruposOpciones = components['schemas']['PaginaOfGrupoOpciones'];

export type CodigoErrorMenu =
  | 'orden_desactualizado'
  | 'foto_muy_grande'
  | 'formato_no_admitido'
  | 'sin_conexion'
  | 'desconocido';

export class ErrorMenu extends Error {
  readonly codigo: CodigoErrorMenu;

  constructor(codigo: CodigoErrorMenu, mensaje?: string) {
    super(mensaje ?? codigo);
    this.name = 'ErrorMenu';
    this.codigo = codigo;
  }
}

export interface FiltrosProductos {
  categoriaId?: string;
  tipo?: TipoProducto;
  cursor?: string;
}

/**
 * Puerto para categorías, productos, orden, disponibilidad y fotos de la carta.
 * Nota para el adaptador real: las mutaciones del contrato requieren cabecera `Idempotency-Key`.
 */
export interface ServicioMenu {
  listarCategorias(cursor?: string): Promise<PaginaCategorias>;
  crearCategoria(datos: CambioCategoria): Promise<Categoria>;
  editarCategoria(id: string, datos: CambioCategoria): Promise<Categoria>;
  ordenarCategorias(ids: string[]): Promise<void>;

  listarProductos(filtros?: FiltrosProductos): Promise<PaginaProductos>;
  crearProducto(datos: CambioProducto): Promise<Producto>;
  editarProducto(id: string, datos: CambioProducto): Promise<Producto>;
  ordenarProductos(categoriaId: string, ids: string[]): Promise<void>;

  cambiarDisponibilidadProducto(id: string, disponible: boolean): Promise<void>;
  subirFoto(id: string, archivo: Blob): Promise<FotoGuardada>;

  listarGrupos(cursor?: string): Promise<PaginaGruposOpciones>;
  crearGrupo(datos: CambioGrupoOpciones): Promise<GrupoOpciones>;
  editarGrupo(id: string, datos: CambioGrupoOpciones): Promise<GrupoOpciones>;
  cambiarDisponibilidadOpcion(id: string, disponible: boolean): Promise<void>;
  guardarGruposDeProducto(productoId: string, gruposIds: string[]): Promise<void>;
}

export const MENSAJES_ERROR_MENU: Record<CodigoErrorMenu, string> = {
  orden_desactualizado:
    'La carta cambió mientras la ordenabas. Revisa y vuelve a ordenar.',
  foto_muy_grande: 'La foto pesa demasiado. Usa una de hasta 2 MB.',
  formato_no_admitido: 'Usa una foto jpg, png o webp.',
  sin_conexion:
    'No hay conexión en este momento. Revisa tu internet y vuelve a intentar.',
  desconocido: 'No pudimos completar la acción. Vuelve a intentar.',
};

export function obtenerMensajeErrorMenu(error: unknown): string {
  if (error instanceof ErrorMenu) {
    return MENSAJES_ERROR_MENU[error.codigo];
  }
  return MENSAJES_ERROR_MENU.desconocido;
}

export async function cargarTodasPaginas<T>(
  obtenerPagina: (cursor?: string) => Promise<{ elementos: T[]; siguiente: string | null }>,
): Promise<T[]> {
  const acumulado: T[] = [];
  const cursoresVistos = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const pagina = await obtenerPagina(cursor);
    acumulado.push(...pagina.elementos);
    if (!pagina.siguiente) break;
    if (cursoresVistos.has(pagina.siguiente)) {
      throw new ErrorMenu('desconocido');
    }
    cursoresVistos.add(pagina.siguiente);
    cursor = pagina.siguiente;
  }
  return acumulado;
}

export async function buscarEnPaginas<T>(
  obtenerPagina: (cursor?: string) => Promise<{ elementos: T[]; siguiente: string | null }>,
  coincide: (elemento: T) => boolean,
): Promise<T | null> {
  const cursoresVistos = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const pagina = await obtenerPagina(cursor);
    const encontrado = pagina.elementos.find(coincide);
    if (encontrado) return encontrado;
    if (!pagina.siguiente) return null;
    if (cursoresVistos.has(pagina.siguiente)) {
      throw new ErrorMenu('desconocido');
    }
    cursoresVistos.add(pagina.siguiente);
    cursor = pagina.siguiente;
  }
}
