import { MARCA_SIMULADO } from '@carrito/ui/auth/simulado';
import { TAMANO_MAXIMO_FOTO_BYTES, blobADataUrl, validarTipoFoto } from '../foto';
import {
  ErrorMenu,
  type CambioCategoria,
  type CambioGrupoOpciones,
  type CambioProducto,
  type Categoria,
  type FiltrosProductos,
  type FotoGuardada,
  type GrupoOpciones,
  type PaginaCategorias,
  type PaginaGruposOpciones,
  type PaginaProductos,
  type Producto,
  type ServicioMenu,
  type Vigencia,
} from '../tipos';

export { MARCA_SIMULADO };

const TAMANO_PAGINA = 10;
const NOMBRE_FALLA_PRUEBA = 'Falla de prueba';

const MAPA_DIA_SANTIAGO: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

const FORMATEADOR_SANTIAGO = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
});

function calcularEnVigencia(vigencia: Vigencia | null, instante: Date): boolean {
  if (!vigencia) return true;
  const partes = FORMATEADOR_SANTIAGO.formatToParts(instante);
  const anio = partes.find((p) => p.type === 'year')?.value ?? '';
  const mes = partes.find((p) => p.type === 'month')?.value ?? '';
  const dia = partes.find((p) => p.type === 'day')?.value ?? '';
  const diaCorto = partes.find((p) => p.type === 'weekday')?.value ?? '';
  const fechaIso = `${anio}-${mes}-${dia}`;
  const diaSemana = MAPA_DIA_SANTIAGO[diaCorto] ?? 1;

  if (vigencia.desde && fechaIso < vigencia.desde) return false;
  if (vigencia.hasta && fechaIso > vigencia.hasta) return false;
  const dias = vigencia.diasSemana ?? [];
  if (dias.length > 0 && dias.length < 7 && !dias.includes(diaSemana)) {
    return false;
  }
  return true;
}

function esperar(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mismoConjuntoIds(actuales: string[], recibidos: string[]): boolean {
  if (actuales.length !== recibidos.length) return false;
  const setRecibidos = new Set(recibidos);
  if (setRecibidos.size !== recibidos.length) return false;
  return actuales.every((id) => setRecibidos.has(id));
}

function crearCategoriasIniciales(): Categoria[] {
  return [
    { id: 'cat-1', nombre: 'Sándwiches', visible: true },
    { id: 'cat-2', nombre: 'Acompañamientos', visible: true },
    { id: 'cat-3', nombre: 'Bebidas', visible: true },
    { id: 'cat-4', nombre: 'Postres', visible: true },
    { id: 'cat-5', nombre: 'Temporada', visible: false },
  ];
}

function crearGruposIniciales(): GrupoOpciones[] {
  const grupos: GrupoOpciones[] = [
    {
      id: 'grp-1',
      nombre: 'Tamaño',
      minSeleccion: 1,
      maxSeleccion: 1,
      opciones: [
        { id: 'op-1-1', nombre: 'Normal', precioExtraClp: 0, disponible: true },
        { id: 'op-1-2', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
      ],
    },
    {
      id: 'grp-2',
      nombre: 'Agregados',
      minSeleccion: 0,
      maxSeleccion: 3,
      opciones: [
        { id: 'op-2-1', nombre: 'Palta extra', precioExtraClp: 800, disponible: true },
        { id: 'op-2-2', nombre: 'Queso', precioExtraClp: 600, disponible: true },
        { id: 'op-2-3', nombre: 'Tocino', precioExtraClp: 900, disponible: true },
      ],
    },
    {
      id: 'grp-3',
      nombre: 'Sin',
      minSeleccion: 0,
      maxSeleccion: 3,
      opciones: [
        { id: 'op-3-1', nombre: 'Sin mayo', precioExtraClp: 0, disponible: true },
        { id: 'op-3-2', nombre: 'Sin tomate', precioExtraClp: 0, disponible: true },
        { id: 'op-3-3', nombre: 'Sin palta', precioExtraClp: 0, disponible: true },
      ],
    },
    {
      id: 'grp-4',
      nombre: 'Salsas',
      minSeleccion: 0,
      maxSeleccion: 2,
      opciones: [
        { id: 'op-4-1', nombre: 'Ketchup', precioExtraClp: 0, disponible: true },
        { id: 'op-4-2', nombre: 'Mostaza', precioExtraClp: 0, disponible: false },
        {
          id: 'op-4-3',
          nombre: NOMBRE_FALLA_PRUEBA,
          precioExtraClp: 300,
          disponible: true,
        },
      ],
    },
  ];

  for (let i = 5; i <= 12; i += 1) {
    grupos.push({
      id: `grp-${i}`,
      nombre: `Grupo Extra ${i}`,
      minSeleccion: 0,
      maxSeleccion: 1,
      opciones: [
        {
          id: `op-${i}-1`,
          nombre: `Opción A ${i}`,
          precioExtraClp: 0,
          disponible: true,
        },
        {
          id: `op-${i}-2`,
          nombre: `Opción B ${i}`,
          precioExtraClp: 500,
          disponible: true,
        },
      ],
    });
  }

  return grupos;
}

function clonarGrupo(grupo: GrupoOpciones): GrupoOpciones {
  return {
    ...grupo,
    opciones: grupo.opciones.map((op) => ({ ...op })),
  };
}

function crearProductosIniciales(): Producto[] {
  const productos: Producto[] = [
    {
      id: 'prod-1',
      categoriaId: 'cat-1',
      tipo: 'producto',
      nombre: 'Completo italiano',
      descripcion: 'Palta, tomate y mayo casera.',
      descripcionContenido: null,
      precioClp: 6700,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: ['grp-1', 'grp-2'],
    },
    {
      id: 'prod-2',
      categoriaId: 'cat-1',
      tipo: 'producto',
      nombre: NOMBRE_FALLA_PRUEBA,
      descripcion: 'Rechaza cambios de disponibilidad y foto con sin_conexion.',
      descripcionContenido: null,
      precioClp: 4500,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
    {
      id: 'prod-3',
      categoriaId: 'cat-1',
      tipo: 'producto',
      nombre: 'Churrasco luco',
      descripcion: 'Carne a la plancha con queso fundido.',
      descripcionContenido: null,
      precioClp: 7200,
      fotoUrl: null,
      disponible: false,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
    {
      id: 'prod-4',
      categoriaId: 'cat-1',
      tipo: 'producto',
      nombre: 'Lomito especial',
      descripcion: null,
      descripcionContenido: null,
      precioClp: 6900,
      fotoUrl: null,
      disponible: true,
      visible: false,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
  ];

  // Completa hasta 12 productos regulares en cat-1 (> 10 para ejercitar paginación)
  for (let i = 5; i <= 12; i += 1) {
    productos.push({
      id: `prod-${i}`,
      categoriaId: 'cat-1',
      tipo: 'producto',
      nombre: `Producto Clásico ${i}`,
      descripcion: i % 2 === 0 ? null : `Descripción breve ${i}.`,
      descripcionContenido: null,
      precioClp: 3500 + i * 300,
      fotoUrl: null,
      disponible: i !== 7,
      visible: i !== 10,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    });
  }

  // 12 combos en páginas de 10 (combo-1 y combo-2 siguen en cat-1)
  productos.push(
    {
      id: 'combo-1',
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Demo Uno',
      descripcion: 'Promoción de prueba.',
      descripcionContenido: '2 completos + bebida.',
      precioClp: 10900,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
    {
      id: 'combo-2',
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Demo Dos',
      descripcion: 'Otra promoción de prueba.',
      descripcionContenido: 'Sándwich + papas + bebida.',
      precioClp: 9900,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
    {
      id: 'combo-3',
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Vencido',
      descripcion: 'Promoción finalizada.',
      descripcionContenido: '2 churrascos + 2 bebidas.',
      precioClp: 12900,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: { desde: '2025-01-01', hasta: '2025-12-31', diasSemana: [] },
      enVigencia: false,
      gruposIds: [],
    },
    {
      id: 'combo-4',
      categoriaId: 'cat-2',
      tipo: 'combo',
      nombre: 'Combo Futuro',
      descripcion: 'Empieza próximamente.',
      descripcionContenido: 'Papas grandes + salsa + bebida.',
      precioClp: 6500,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: { desde: '2028-01-01', hasta: '2028-06-30', diasSemana: [] },
      enVigencia: false,
      gruposIds: [],
    },
    {
      id: 'combo-5',
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Semana',
      descripcion: 'Ideal para almuerzo.',
      descripcionContenido: 'Sándwich del día + bebida.',
      precioClp: 7500,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: { desde: null, hasta: null, diasSemana: [1, 2, 3, 4, 5] },
      enVigencia: true,
      gruposIds: [],
    },
    {
      id: 'combo-6',
      categoriaId: 'cat-3',
      tipo: 'combo',
      nombre: 'Combo Oculto',
      descripcion: null,
      descripcionContenido: '2 bebidas + postre.',
      precioClp: 5900,
      fotoUrl: null,
      disponible: true,
      visible: false,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
    {
      id: 'combo-7',
      categoriaId: 'cat-2',
      tipo: 'combo',
      nombre: 'Combo Agotado',
      descripcion: null,
      descripcionContenido: 'Papas + aros + bebida.',
      precioClp: 7900,
      fotoUrl: null,
      disponible: false,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
    {
      id: 'combo-8',
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: NOMBRE_FALLA_PRUEBA,
      descripcion: 'Rechaza disponibilidad, grupos y foto con sin_conexion.',
      descripcionContenido: 'Completo + papas + bebida.',
      precioClp: 8500,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    },
  );

  for (let i = 9; i <= 12; i += 1) {
    productos.push({
      id: `combo-${i}`,
      categoriaId: i % 2 === 0 ? 'cat-2' : 'cat-1',
      tipo: 'combo',
      nombre: `Combo Demo ${i}`,
      descripcion: null,
      descripcionContenido: `Incluye opción ${i} + bebida.`,
      precioClp: 7000 + i * 300,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    });
  }

  // Completa hasta 30 elementos distribuidos entre cat-2..cat-5
  const restoCategorias = ['cat-2', 'cat-3', 'cat-4', 'cat-5'];
  for (let i = 15; i <= 30; i += 1) {
    const categoriaId = restoCategorias[(i - 15) % restoCategorias.length];
    productos.push({
      id: `prod-${i}`,
      categoriaId,
      tipo: 'producto',
      nombre: `Producto Carta ${i}`,
      descripcion: i % 3 === 0 ? null : `Detalle breve del producto ${i}.`,
      descripcionContenido: null,
      precioClp: 1800 + (i - 14) * 250,
      fotoUrl: null,
      disponible: i % 5 !== 0,
      visible: i % 6 !== 0,
      vigencia: null,
      enVigencia: true,
      gruposIds: [],
    });
  }

  return productos;
}

export interface OpcionesServicioMenuSimulado {
  demoraMs?: number;
  ahora?: () => Date;
}

/**
 * Servicio simulado de carta exclusivo para desarrollo local.
 * Nunca se importa en builds de producción ni con VITE_API_REAL=1.
 */
export function crearServicioMenuSimulado(
  opciones: OpcionesServicioMenuSimulado = {},
): ServicioMenu {
  const demoraMs = opciones.demoraMs ?? 150;
  const ahora = opciones.ahora ?? (() => new Date());
  let categorias: Categoria[] = crearCategoriasIniciales();
  let productos: Producto[] = crearProductosIniciales();
  let grupos: GrupoOpciones[] = crearGruposIniciales();
  let seqCat = categorias.length;
  let seqProd = productos.length;
  let seqGrupo = grupos.length;
  let seqOpcion = 100;

  return {
    async listarCategorias(cursor?: string): Promise<PaginaCategorias> {
      await esperar(demoraMs);
      const inicio = cursor ? Number.parseInt(cursor, 10) : 0;
      const idx = Number.isNaN(inicio) || inicio < 0 ? 0 : inicio;
      const fin = idx + TAMANO_PAGINA;
      return {
        elementos: categorias.slice(idx, fin).map((c) => ({ ...c })),
        siguiente: fin < categorias.length ? String(fin) : null,
      };
    },

    async crearCategoria(datos: CambioCategoria): Promise<Categoria> {
      await esperar(demoraMs);
      seqCat += 1;
      const nueva: Categoria = {
        id: `cat-nueva-${seqCat}`,
        nombre: datos.nombre.trim(),
        visible: datos.visible,
      };
      categorias.push(nueva);
      return { ...nueva };
    },

    async editarCategoria(id: string, datos: CambioCategoria): Promise<Categoria> {
      await esperar(demoraMs);
      const idx = categorias.findIndex((c) => c.id === id);
      if (idx === -1) throw new ErrorMenu('desconocido');
      const editada: Categoria = {
        ...categorias[idx],
        nombre: datos.nombre.trim(),
        visible: datos.visible,
      };
      categorias[idx] = editada;
      return { ...editada };
    },

    async ordenarCategorias(ids: string[]): Promise<void> {
      await esperar(demoraMs);
      if (!mismoConjuntoIds(categorias.map((c) => c.id), ids)) {
        throw new ErrorMenu('orden_desactualizado');
      }
      const mapa = new Map(categorias.map((c) => [c.id, c]));
      categorias = ids.map((id) => mapa.get(id)!);
    },

    async listarProductos(filtros: FiltrosProductos = {}): Promise<PaginaProductos> {
      await esperar(demoraMs);
      const filtrados = productos.filter((item) => {
        if (filtros.categoriaId && item.categoriaId !== filtros.categoriaId) return false;
        if (filtros.tipo && item.tipo !== filtros.tipo) return false;
        return true;
      });
      const inicio = filtros.cursor ? Number.parseInt(filtros.cursor, 10) : 0;
      const idx = Number.isNaN(inicio) || inicio < 0 ? 0 : inicio;
      const fin = idx + TAMANO_PAGINA;
      const instante = ahora();
      return {
        elementos: filtrados.slice(idx, fin).map((p) => ({
          ...p,
          enVigencia: calcularEnVigencia(p.vigencia, instante),
          gruposIds: [...p.gruposIds],
        })),
        siguiente: fin < filtrados.length ? String(fin) : null,
      };
    },

    async crearProducto(datos: CambioProducto): Promise<Producto> {
      await esperar(demoraMs);
      seqProd += 1;
      const vigencia = datos.vigencia ?? null;
      const nuevo: Producto = {
        id: `prod-nuevo-${seqProd}`,
        categoriaId: datos.categoriaId,
        tipo: datos.tipo,
        nombre: datos.nombre.trim(),
        descripcion: datos.descripcion?.trim() || null,
        descripcionContenido: datos.descripcionContenido ?? null,
        precioClp: datos.precioClp,
        fotoUrl: null,
        disponible: true,
        visible: datos.visible,
        vigencia,
        enVigencia: calcularEnVigencia(vigencia, ahora()),
        gruposIds: [],
      };
      productos.push(nuevo);
      return { ...nuevo, gruposIds: [] };
    },

    async editarProducto(id: string, datos: CambioProducto): Promise<Producto> {
      await esperar(demoraMs);
      const idx = productos.findIndex((p) => p.id === id);
      if (idx === -1) throw new ErrorMenu('desconocido');
      const actual = productos[idx];
      const vigencia = datos.vigencia ?? null;
      const editado: Producto = {
        ...actual,
        categoriaId: datos.categoriaId,
        tipo: datos.tipo,
        nombre: datos.nombre.trim(),
        precioClp: datos.precioClp,
        visible: datos.visible,
        descripcion: datos.descripcion?.trim() || null,
        descripcionContenido: datos.descripcionContenido ?? null,
        vigencia,
        enVigencia: calcularEnVigencia(vigencia, ahora()),
      };
      productos[idx] = editado;
      return { ...editado, gruposIds: [...editado.gruposIds] };
    },

    async ordenarProductos(categoriaId: string, ids: string[]): Promise<void> {
      await esperar(demoraMs);
      const deCategoria = productos.filter((p) => p.categoriaId === categoriaId);
      if (!mismoConjuntoIds(deCategoria.map((p) => p.id), ids)) {
        throw new ErrorMenu('orden_desactualizado');
      }
      const mapa = new Map(deCategoria.map((p) => [p.id, p]));
      const ordenados = ids.map((id) => mapa.get(id)!);
      const otros = productos.filter((p) => p.categoriaId !== categoriaId);
      productos = [...otros, ...ordenados];
    },

    async cambiarDisponibilidadProducto(id: string, disponible: boolean): Promise<void> {
      await esperar(demoraMs);
      const idx = productos.findIndex((p) => p.id === id);
      if (idx === -1) throw new ErrorMenu('desconocido');
      if (productos[idx].nombre === NOMBRE_FALLA_PRUEBA) {
        throw new ErrorMenu('sin_conexion');
      }
      productos[idx] = { ...productos[idx], disponible };
    },

    async subirFoto(id: string, archivo: Blob): Promise<FotoGuardada> {
      await esperar(demoraMs);
      const idx = productos.findIndex((p) => p.id === id);
      if (idx === -1) throw new ErrorMenu('desconocido');
      if (productos[idx].nombre === NOMBRE_FALLA_PRUEBA) {
        throw new ErrorMenu('sin_conexion');
      }
      if (!validarTipoFoto(archivo.type)) {
        throw new ErrorMenu('formato_no_admitido');
      }
      if (archivo.size > TAMANO_MAXIMO_FOTO_BYTES) {
        throw new ErrorMenu('foto_muy_grande');
      }
      const fotoUrl = await blobADataUrl(archivo);
      productos[idx] = { ...productos[idx], fotoUrl };
      return { fotoUrl };
    },

    async listarGrupos(cursor?: string): Promise<PaginaGruposOpciones> {
      await esperar(demoraMs);
      const inicio = cursor ? Number.parseInt(cursor, 10) : 0;
      const idx = Number.isNaN(inicio) || inicio < 0 ? 0 : inicio;
      const fin = idx + TAMANO_PAGINA;
      return {
        elementos: grupos.slice(idx, fin).map(clonarGrupo),
        siguiente: fin < grupos.length ? String(fin) : null,
      };
    },

    async crearGrupo(datos: CambioGrupoOpciones): Promise<GrupoOpciones> {
      await esperar(demoraMs);
      seqGrupo += 1;
      const grupoId = `grp-nuevo-${seqGrupo}`;
      const nuevo: GrupoOpciones = {
        id: grupoId,
        nombre: datos.nombre.trim(),
        minSeleccion: datos.minSeleccion,
        maxSeleccion: datos.maxSeleccion,
        opciones: datos.opciones.map((op) => {
          seqOpcion += 1;
          return {
            id: `op-nueva-${seqOpcion}`,
            nombre: op.nombre.trim(),
            precioExtraClp: op.precioExtraClp,
            disponible: true,
          };
        }),
      };
      grupos.push(nuevo);
      return clonarGrupo(nuevo);
    },

    async editarGrupo(
      id: string,
      datos: CambioGrupoOpciones,
    ): Promise<GrupoOpciones> {
      await esperar(demoraMs);
      const idx = grupos.findIndex((g) => g.id === id);
      if (idx === -1) throw new ErrorMenu('desconocido');
      const actual = grupos[idx];
      const dispPorId = new Map(
        actual.opciones.map((op) => [op.id, op.disponible]),
      );

      const editado: GrupoOpciones = {
        id: actual.id,
        nombre: datos.nombre.trim(),
        minSeleccion: datos.minSeleccion,
        maxSeleccion: datos.maxSeleccion,
        opciones: datos.opciones.map((op) => {
          if (op.id && dispPorId.has(op.id)) {
            return {
              id: op.id,
              nombre: op.nombre.trim(),
              precioExtraClp: op.precioExtraClp,
              disponible: dispPorId.get(op.id) ?? true,
            };
          }
          seqOpcion += 1;
          return {
            id: `op-nueva-${seqOpcion}`,
            nombre: op.nombre.trim(),
            precioExtraClp: op.precioExtraClp,
            disponible: true,
          };
        }),
      };
      grupos[idx] = editado;
      return clonarGrupo(editado);
    },

    async cambiarDisponibilidadOpcion(
      id: string,
      disponible: boolean,
    ): Promise<void> {
      await esperar(demoraMs);
      for (let gIdx = 0; gIdx < grupos.length; gIdx += 1) {
        const grupo = grupos[gIdx];
        const oIdx = grupo.opciones.findIndex((op) => op.id === id);
        if (oIdx === -1) continue;
        if (grupo.opciones[oIdx].nombre === NOMBRE_FALLA_PRUEBA) {
          throw new ErrorMenu('sin_conexion');
        }
        const opcionesActualizadas = grupo.opciones.map((op) =>
          op.id === id ? { ...op, disponible } : op,
        );
        grupos[gIdx] = { ...grupo, opciones: opcionesActualizadas };
        return;
      }
      throw new ErrorMenu('desconocido');
    },

    async guardarGruposDeProducto(
      productoId: string,
      gruposIds: string[],
    ): Promise<void> {
      await esperar(demoraMs);
      const idx = productos.findIndex((p) => p.id === productoId);
      if (idx === -1) throw new ErrorMenu('desconocido');
      if (productos[idx].nombre === NOMBRE_FALLA_PRUEBA) {
        throw new ErrorMenu('sin_conexion');
      }
      productos[idx] = { ...productos[idx], gruposIds: [...gruposIds] };
    },
  };
}
