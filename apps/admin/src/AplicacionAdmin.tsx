import {
  ArrowLeftRight,
  BookOpen,
  ChefHat,
  ClipboardList,
  Clock,
  CreditCard,
  QrCode,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Acordeon, Boton, Tarjeta } from '@carrito/ui';
import {
  FlujoAcceso,
  MENSAJE_SERVICIO_NO_DISPONIBLE,
  PantallaServicioNoDisponible,
  ProveedorSesion,
  obtenerIniciales,
  useRuta,
  useSesion,
  type PerfilUsuario,
  type ServicioSesion,
} from '@carrito/ui/auth';
import { ShellModular, type GrupoNavegacion } from '@carrito/ui/shell';
import {
  FormularioPersona,
  ListaPersonal,
  obtenerMensajeErrorPersonal,
  type Persona,
  type ServicioPersonal,
} from './personal';
import {
  FormularioGrupoOpciones,
  FormularioProducto,
  VistaCarta,
  VistaCartelesQr,
  VistaCombos,
  VistaOpciones,
  buscarEnPaginas,
  cargarTodasPaginas,
  obtenerMensajeErrorMenu,
  type Categoria,
  type GrupoOpciones,
  type Producto,
  type ServicioMenu,
  type TipoProducto,
} from './menu';
import type { ServicioLocal } from './local';

const GRUPOS_ADMIN: GrupoNavegacion[] = [
  {
    titulo: 'Operación',
    items: [
      { id: 'pedidos', etiqueta: 'Pedidos', icono: <ClipboardList className="size-4" /> },
      { id: 'cocina', etiqueta: 'Cocina', icono: <ChefHat className="size-4" /> },
      { id: 'caja', etiqueta: 'Caja', icono: <CreditCard className="size-4" /> },
      { id: 'carta', etiqueta: 'Carta', icono: <BookOpen className="size-4" /> },
      { id: 'cierre', etiqueta: 'Cierre de turno', icono: <Clock className="size-4" /> },
    ],
  },
  {
    titulo: 'Negocio',
    items: [
      { id: 'mesas', etiqueta: 'Mesas y QR', icono: <QrCode className="size-4" /> },
      { id: 'personal', etiqueta: 'Personal', icono: <Users className="size-4" /> },
      { id: 'movimientos', etiqueta: 'Movimientos', icono: <ArrowLeftRight className="size-4" /> },
    ],
  },
];

const ETIQUETAS_SECCION: Record<string, string> = {
  pedidos: 'Pedidos',
  cocina: 'Cocina',
  caja: 'Caja',
  carta: 'Carta',
  cierre: 'Cierre de turno',
  mesas: 'Mesas y QR',
  personal: 'Personal',
  movimientos: 'Movimientos',
};

function seccionDesdeRuta(ruta: string): string {
  const segmento = ruta.replace(/^\/+/, '').split('/')[0];
  return segmento && segmento in ETIQUETAS_SECCION ? segmento : 'pedidos';
}

function esAdmin(perfil: PerfilUsuario): boolean {
  return perfil.roles.includes('administracion');
}

function EditorPersonaPorRuta({
  idPersona,
  personaEnCache,
  servicio,
  onGuardado,
  onVolver,
}: {
  idPersona: string;
  personaEnCache?: Persona;
  servicio: ServicioPersonal;
  onGuardado: (persona: Persona) => void;
  onVolver: () => void;
}) {
  const [persona, setPersona] = useState<Persona | null>(personaEnCache ?? null);
  const [buscando, setBuscando] = useState(!personaEnCache);
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buscar = useCallback(async () => {
    setBuscando(true);
    setNoEncontrada(false);
    setError(null);

    try {
      let cursor: string | undefined;
      for (;;) {
        const pagina = await servicio.listar(cursor);
        const encontrada = pagina.elementos.find((item) => item.id === idPersona);
        if (encontrada) {
          setPersona(encontrada);
          return;
        }
        if (!pagina.siguiente) {
          setNoEncontrada(true);
          return;
        }
        cursor = pagina.siguiente;
      }
    } catch (err: unknown) {
      setError(obtenerMensajeErrorPersonal(err));
    } finally {
      setBuscando(false);
    }
  }, [idPersona, servicio]);

  useEffect(() => {
    if (personaEnCache && personaEnCache.id === idPersona) {
      setPersona(personaEnCache);
      setBuscando(false);
      setNoEncontrada(false);
      setError(null);
      return;
    }
    let activo = true;
    setBuscando(true);
    setNoEncontrada(false);
    setError(null);

    const ejecutar = async () => {
      try {
        let cursor: string | undefined;
        for (;;) {
          const pagina = await servicio.listar(cursor);
          if (!activo) return;
          const encontrada = pagina.elementos.find((item) => item.id === idPersona);
          if (encontrada) {
            setPersona(encontrada);
            return;
          }
          if (!pagina.siguiente) {
            setNoEncontrada(true);
            return;
          }
          cursor = pagina.siguiente;
        }
      } catch (err: unknown) {
        if (!activo) return;
        setError(obtenerMensajeErrorPersonal(err));
      } finally {
        if (activo) {
          setBuscando(false);
        }
      }
    };

    void ejecutar();
    return () => {
      activo = false;
    };
  }, [idPersona, personaEnCache, servicio]);

  if (buscando) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-2 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Personal</h1>
        <p role="status" className="text-sm text-texto-secundario">
          Cargando persona…
        </p>
      </Tarjeta>
    );
  }

  if (error) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Personal</h1>
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {error}
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton variante="secundario" onClick={() => void buscar()}>
            Reintentar
          </Boton>
          <Boton variante="fantasma" onClick={onVolver}>
            Volver a Personal
          </Boton>
        </div>
      </Tarjeta>
    );
  }

  if (noEncontrada || !persona) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">No encontramos a esta persona</h1>
        <p className="text-sm text-texto-secundario">
          Puede que el enlace sea antiguo o que el registro ya no esté disponible.
        </p>
        <Boton variante="secundario" onClick={onVolver}>
          Volver a Personal
        </Boton>
      </Tarjeta>
    );
  }

  return (
    <FormularioPersona
      modo="editar"
      personaInicial={persona}
      servicio={servicio}
      onGuardado={(actualizada) => onGuardado(actualizada)}
      onCancelar={onVolver}
    />
  );
}

function EditorProductoPorRuta({
  idProducto,
  tipoEsperado = 'producto',
  productoEnCache,
  categoriasEnCache,
  servicio,
  onGuardado,
  onVolver,
}: {
  idProducto: string;
  tipoEsperado?: TipoProducto;
  productoEnCache?: Producto;
  categoriasEnCache: Categoria[];
  servicio: ServicioMenu;
  onGuardado: (producto: Producto) => void;
  onVolver: () => void;
}) {
  const esCombo = tipoEsperado === 'combo';
  const textoVolver = esCombo ? 'Volver a combos' : 'Volver a la carta';
  const textoNoEncontrado = esCombo
    ? 'No encontramos este combo'
    : 'No encontramos este producto';
  const cacheValido =
    productoEnCache &&
    productoEnCache.id === idProducto &&
    productoEnCache.tipo === tipoEsperado
      ? productoEnCache
      : undefined;

  const [producto, setProducto] = useState<Producto | null>(cacheValido ?? null);
  const [categorias, setCategorias] = useState<Categoria[]>(categoriasEnCache);
  const [buscando, setBuscando] = useState(!cacheValido || categoriasEnCache.length === 0);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reintentoTick, setReintentoTick] = useState(0);

  useEffect(() => {
    let activo = true;
    const ejecutar = async () => {
      setBuscando(true);
      setNoEncontrado(false);
      setError(null);

      try {
        const listaCategorias =
          categoriasEnCache.length > 0
            ? categoriasEnCache
            : await cargarTodasPaginas((cursor) => servicio.listarCategorias(cursor));
        if (!activo) return;
        setCategorias(listaCategorias);

        if (cacheValido) {
          setProducto(cacheValido);
          return;
        }

        const encontrado = await buscarEnPaginas(
          (cursor) => servicio.listarProductos({ cursor }),
          (item) => item.id === idProducto,
        );
        if (!activo) return;
        if (encontrado && encontrado.tipo === tipoEsperado) {
          setProducto(encontrado);
        } else {
          setNoEncontrado(true);
        }
      } catch (err: unknown) {
        if (!activo) return;
        setError(obtenerMensajeErrorMenu(err));
      } finally {
        if (activo) setBuscando(false);
      }
    };

    void ejecutar();
    return () => {
      activo = false;
    };
  }, [cacheValido, categoriasEnCache, idProducto, reintentoTick, servicio, tipoEsperado]);

  if (buscando) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-2 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Carta</h1>
        <p role="status" className="text-sm text-texto-secundario">
          {esCombo ? 'Cargando combo…' : 'Cargando producto…'}
        </p>
      </Tarjeta>
    );
  }

  if (error) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Carta</h1>
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {error}
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton variante="secundario" onClick={() => setReintentoTick((n) => n + 1)}>
            Reintentar
          </Boton>
          <Boton variante="fantasma" onClick={onVolver}>
            {textoVolver}
          </Boton>
        </div>
      </Tarjeta>
    );
  }

  if (noEncontrado || !producto) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">{textoNoEncontrado}</h1>
        <p className="text-sm text-texto-secundario">
          {esCombo
            ? 'Puede que el enlace sea antiguo o que el combo ya no esté disponible.'
            : 'Puede que el enlace sea antiguo o que el producto ya no esté disponible.'}
        </p>
        <Boton variante="secundario" onClick={onVolver}>
          {textoVolver}
        </Boton>
      </Tarjeta>
    );
  }

  return (
    <FormularioProducto
      modo="editar"
      tipo={tipoEsperado}
      categorias={categorias}
      productoInicial={producto}
      servicio={servicio}
      onGuardado={(actualizado) => onGuardado(actualizado)}
      onCancelar={onVolver}
    />
  );
}

function NuevoProductoPorRuta({
  tipo = 'producto',
  categoriasEnCache,
  categoriaInicialId,
  servicio,
  onGuardado,
  onVolver,
}: {
  tipo?: TipoProducto;
  categoriasEnCache: Categoria[];
  categoriaInicialId?: string;
  servicio: ServicioMenu;
  onGuardado: (producto: Producto) => void;
  onVolver: () => void;
}) {
  const esCombo = tipo === 'combo';
  const textoVolver = esCombo ? 'Volver a combos' : 'Volver a la carta';
  const [categorias, setCategorias] = useState<Categoria[]>(categoriasEnCache);
  const [cargando, setCargando] = useState(categoriasEnCache.length === 0);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const lista = await cargarTodasPaginas((cursor) =>
        servicio.listarCategorias(cursor),
      );
      setCategorias(lista);
    } catch (err: unknown) {
      setError(obtenerMensajeErrorMenu(err));
    } finally {
      setCargando(false);
    }
  }, [servicio]);

  useEffect(() => {
    if (categoriasEnCache.length > 0) {
      setCategorias(categoriasEnCache);
      setCargando(false);
      return;
    }
    void cargar();
  }, [cargar, categoriasEnCache]);

  if (cargando) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-2 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Carta</h1>
        <p role="status" className="text-sm text-texto-secundario">
          Cargando categorías…
        </p>
      </Tarjeta>
    );
  }

  if (error) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Carta</h1>
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {error}
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton variante="secundario" onClick={() => void cargar()}>
            Reintentar
          </Boton>
          <Boton variante="fantasma" onClick={onVolver}>
            {textoVolver}
          </Boton>
        </div>
      </Tarjeta>
    );
  }

  if (categorias.length === 0) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">
          {esCombo ? 'Agregar combo' : 'Agregar producto'}
        </h1>
        <p className="text-sm text-texto-secundario">
          {esCombo
            ? 'Primero crea una categoría en la pestaña Productos.'
            : 'Tu carta está vacía. Crea primero una categoría para poder agregar productos.'}
        </p>
        <Boton variante="secundario" onClick={onVolver}>
          {textoVolver}
        </Boton>
      </Tarjeta>
    );
  }

  return (
    <FormularioProducto
      modo="crear"
      tipo={tipo}
      categorias={categorias}
      categoriaInicialId={categoriaInicialId}
      servicio={servicio}
      onGuardado={(creado) => onGuardado(creado)}
      onCancelar={onVolver}
    />
  );
}

function EditorGrupoPorRuta({
  idGrupo,
  grupoEnCache,
  servicio,
  onGuardado,
  onVolver,
}: {
  idGrupo: string;
  grupoEnCache?: GrupoOpciones;
  servicio: ServicioMenu;
  onGuardado: (grupo: GrupoOpciones) => void;
  onVolver: () => void;
}) {
  const [grupo, setGrupo] = useState<GrupoOpciones | null>(grupoEnCache ?? null);
  const [buscando, setBuscando] = useState(!grupoEnCache);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reintentoTick, setReintentoTick] = useState(0);

  useEffect(() => {
    let activo = true;
    const ejecutar = async () => {
      if (grupoEnCache && grupoEnCache.id === idGrupo) {
        setGrupo(grupoEnCache);
        setBuscando(false);
        setNoEncontrado(false);
        setError(null);
        return;
      }

      setBuscando(true);
      setNoEncontrado(false);
      setError(null);

      try {
        const encontrado = await buscarEnPaginas(
          (cursor) => servicio.listarGrupos(cursor),
          (item) => item.id === idGrupo,
        );
        if (!activo) return;
        if (encontrado) {
          setGrupo(encontrado);
        } else {
          setNoEncontrado(true);
        }
      } catch (err: unknown) {
        if (!activo) return;
        setError(obtenerMensajeErrorMenu(err));
      } finally {
        if (activo) setBuscando(false);
      }
    };

    void ejecutar();
    return () => {
      activo = false;
    };
  }, [grupoEnCache, idGrupo, reintentoTick, servicio]);

  if (buscando) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-2 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Carta</h1>
        <p role="status" className="text-sm text-texto-secundario">
          Cargando grupo…
        </p>
      </Tarjeta>
    );
  }

  if (error) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Carta</h1>
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {error}
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton variante="secundario" onClick={() => setReintentoTick((n) => n + 1)}>
            Reintentar
          </Boton>
          <Boton variante="fantasma" onClick={onVolver}>
            Volver a Opciones
          </Boton>
        </div>
      </Tarjeta>
    );
  }

  if (noEncontrado || !grupo) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">No encontramos este grupo</h1>
        <p className="text-sm text-texto-secundario">
          Puede que el enlace sea antiguo o que el grupo ya no esté disponible.
        </p>
        <Boton variante="secundario" onClick={onVolver}>
          Volver a Opciones
        </Boton>
      </Tarjeta>
    );
  }

  return (
    <FormularioGrupoOpciones
      modo="editar"
      grupoInicial={grupo}
      servicio={servicio}
      onGuardado={(actualizado) => onGuardado(actualizado)}
      onCancelar={onVolver}
    />
  );
}

function ContenidoAdmin({
  ruta,
  navegar,
  franjaSuperior,
  servicioPersonal,
  servicioMenu,
  servicioLocal,
}: {
  ruta: string;
  navegar: (nuevaRuta: string) => void;
  franjaSuperior?: ReactNode;
  servicioPersonal?: ServicioPersonal | null;
  servicioMenu?: ServicioMenu | null;
  servicioLocal?: ServicioLocal | null;
}) {
  const { sesion, salir } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [avisoPersonal, setAvisoPersonal] = useState<string | null>(null);
  const [claveRecargaPersonal, setClaveRecargaPersonal] = useState(0);
  const [personasCache, setPersonasCache] = useState<Map<string, Persona>>(() => new Map());

  const [avisoCarta, setAvisoCarta] = useState<string | null>(null);
  const [claveRecargaCarta, setClaveRecargaCarta] = useState(0);
  const [claveFocoTituloCarta, setClaveFocoTituloCarta] = useState(0);
  const [categoriaActivaCarta, setCategoriaActivaCarta] = useState<string | undefined>(undefined);
  const [categoriasCache, setCategoriasCache] = useState<Categoria[]>([]);
  const [productosCache, setProductosCache] = useState<Map<string, Producto>>(() => new Map());

  const [avisoOpciones, setAvisoOpciones] = useState<string | null>(null);
  const [claveRecargaOpciones, setClaveRecargaOpciones] = useState(0);
  const [claveFocoTituloOpciones, setClaveFocoTituloOpciones] = useState(0);
  const [gruposCache, setGruposCache] = useState<Map<string, GrupoOpciones>>(() => new Map());

  const [avisoCombos, setAvisoCombos] = useState<string | null>(null);
  const [claveRecargaCombos, setClaveRecargaCombos] = useState(0);
  const [claveFocoTituloCombos, setClaveFocoTituloCombos] = useState(0);

  const seccionActiva = seccionDesdeRuta(ruta);
  const etiquetaActiva = ETIQUETAS_SECCION[seccionActiva] ?? 'Pedidos';
  const nombreUsuario = sesion?.perfil.nombre ?? '';
  const nombreNegocio = sesion?.perfil.nombreNegocio;

  const esNuevoPersonal = ruta === '/personal/nuevo';
  const coincidenciaEditar = /^\/personal\/([^/]+)$/.exec(ruta);
  let idEditarPersonal: string | null = null;
  let rutaPersonaMalFormada = false;
  if (coincidenciaEditar && coincidenciaEditar[1] !== 'nuevo') {
    try {
      idEditarPersonal = decodeURIComponent(coincidenciaEditar[1]);
    } catch {
      rutaPersonaMalFormada = true;
    }
  }

  const esNuevoProducto = ruta === '/carta/productos/nuevo';
  const coincidenciaEditarProducto = /^\/carta\/productos\/([^/]+)$/.exec(ruta);
  let idEditarProducto: string | null = null;
  let rutaProductoMalFormada = false;
  if (coincidenciaEditarProducto && coincidenciaEditarProducto[1] !== 'nuevo') {
    try {
      idEditarProducto = decodeURIComponent(coincidenciaEditarProducto[1]);
    } catch {
      rutaProductoMalFormada = true;
    }
  }

  const esVistaOpciones = ruta === '/carta/opciones';
  const esNuevoGrupo = ruta === '/carta/opciones/nuevo';
  const coincidenciaEditarGrupo = /^\/carta\/opciones\/([^/]+)$/.exec(ruta);
  let idEditarGrupo: string | null = null;
  let rutaGrupoMalFormada = false;
  if (coincidenciaEditarGrupo && coincidenciaEditarGrupo[1] !== 'nuevo') {
    try {
      idEditarGrupo = decodeURIComponent(coincidenciaEditarGrupo[1]);
    } catch {
      rutaGrupoMalFormada = true;
    }
  }

  const esVistaCombos = ruta === '/carta/combos';
  const esNuevoCombo = ruta === '/carta/combos/nuevo';
  const coincidenciaEditarCombo = /^\/carta\/combos\/([^/]+)$/.exec(ruta);
  let idEditarCombo: string | null = null;
  let rutaComboMalFormada = false;
  if (coincidenciaEditarCombo && coincidenciaEditarCombo[1] !== 'nuevo') {
    try {
      idEditarCombo = decodeURIComponent(coincidenciaEditarCombo[1]);
    } catch {
      rutaComboMalFormada = true;
    }
  }

  const rutaShell = esNuevoPersonal
    ? ['Administración', 'Personal', 'Agregar persona']
    : idEditarPersonal || rutaPersonaMalFormada
      ? ['Administración', 'Personal', 'Editar']
      : esNuevoProducto
        ? ['Administración', 'Carta', 'Agregar producto']
        : idEditarProducto || rutaProductoMalFormada
          ? ['Administración', 'Carta', 'Editar']
          : esNuevoGrupo
            ? ['Administración', 'Carta', 'Opciones', 'Agregar grupo']
            : idEditarGrupo || rutaGrupoMalFormada
              ? ['Administración', 'Carta', 'Opciones', 'Editar']
              : esVistaOpciones
                ? ['Administración', 'Carta', 'Opciones']
                : esNuevoCombo
                  ? ['Administración', 'Carta', 'Combos y promociones', 'Agregar combo']
                  : idEditarCombo || rutaComboMalFormada
                    ? ['Administración', 'Carta', 'Combos y promociones', 'Editar']
                    : esVistaCombos
                      ? ['Administración', 'Carta', 'Combos y promociones']
                      : ['Administración', etiquetaActiva];

  const registrarPersonasCargadas = useCallback((lista: Persona[]) => {
    setPersonasCache((prev) => {
      const mapa = new Map(prev);
      for (const persona of lista) {
        mapa.set(persona.id, persona);
      }
      return mapa;
    });
  }, []);

  const registrarProductosCargados = useCallback((lista: Producto[]) => {
    setProductosCache((prev) => {
      const mapa = new Map(prev);
      for (const prod of lista) {
        mapa.set(prod.id, prod);
      }
      return mapa;
    });
  }, []);

  const registrarGruposCargados = useCallback((lista: GrupoOpciones[]) => {
    setGruposCache((prev) => {
      const mapa = new Map(prev);
      for (const grupo of lista) {
        mapa.set(grupo.id, grupo);
      }
      return mapa;
    });
  }, []);

  const navegarPestanaCarta = useCallback(
    (destino: string) => {
      setAvisoCarta(null);
      setAvisoOpciones(null);
      setAvisoCombos(null);
      navegar(destino);
    },
    [navegar],
  );

  const manejarNavegar = (id: string) => {
    if (id !== 'personal') {
      setAvisoPersonal(null);
    }
    if (id !== 'carta') {
      setAvisoCarta(null);
      setAvisoOpciones(null);
      setAvisoCombos(null);
    }
    navegar(`/${id}`);
  };

  const renderContenidoPrincipal = () => {
    if (seccionActiva === 'personal') {
      if (!servicioPersonal) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-3">
            <h1 className="text-xl font-semibold text-texto">Personal</h1>
            <div
              role="alert"
              className="rounded-control border border-alerta bg-alerta-suave px-3 py-3 text-sm text-alerta-texto"
            >
              {MENSAJE_SERVICIO_NO_DISPONIBLE}
            </div>
          </Tarjeta>
        );
      }

      if (esNuevoPersonal) {
        return (
          <FormularioPersona
            modo="crear"
            servicio={servicioPersonal}
            onGuardado={(creada, correoEnviado) => {
              setPersonasCache((prev) => new Map(prev).set(creada.id, creada));
              const mensajeBase = `Agregamos a ${creada.nombre}.`;
              setAvisoPersonal(
                correoEnviado
                  ? `${mensajeBase} Enviamos la invitación a ${correoEnviado}.`
                  : mensajeBase,
              );
              setClaveRecargaPersonal((n) => n + 1);
              navegar('/personal');
            }}
            onCancelar={() => navegar('/personal')}
          />
        );
      }

      if (rutaPersonaMalFormada) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
            <h1 className="text-xl font-semibold text-texto">No encontramos a esta persona</h1>
            <p className="text-sm text-texto-secundario">
              Puede que el enlace sea antiguo o que el registro ya no esté disponible.
            </p>
            <Boton variante="secundario" onClick={() => navegar('/personal')}>
              Volver a Personal
            </Boton>
          </Tarjeta>
        );
      }

      if (idEditarPersonal) {
        return (
          <EditorPersonaPorRuta
            idPersona={idEditarPersonal}
            personaEnCache={personasCache.get(idEditarPersonal)}
            servicio={servicioPersonal}
            onGuardado={(actualizada) => {
              setPersonasCache((prev) => new Map(prev).set(actualizada.id, actualizada));
              setAvisoPersonal(`Guardamos los cambios de ${actualizada.nombre}.`);
              setClaveRecargaPersonal((n) => n + 1);
              navegar('/personal');
            }}
            onVolver={() => navegar('/personal')}
          />
        );
      }

      return (
        <ListaPersonal
          servicio={servicioPersonal}
          aviso={avisoPersonal}
          claveRecarga={claveRecargaPersonal}
          onPersonasCargadas={registrarPersonasCargadas}
          onAgregar={() => {
            setAvisoPersonal(null);
            navegar('/personal/nuevo');
          }}
          onEditar={(persona) => {
            setAvisoPersonal(null);
            setPersonasCache((prev) => new Map(prev).set(persona.id, persona));
            navegar(`/personal/${encodeURIComponent(persona.id)}`);
          }}
        />
      );
    }

    if (seccionActiva === 'carta') {
      if (!servicioMenu) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-3">
            <h1 className="text-xl font-semibold text-texto">Carta</h1>
            <div
              role="alert"
              className="rounded-control border border-alerta bg-alerta-suave px-3 py-3 text-sm text-alerta-texto"
            >
              {MENSAJE_SERVICIO_NO_DISPONIBLE}
            </div>
          </Tarjeta>
        );
      }

      if (esNuevoProducto) {
        return (
          <NuevoProductoPorRuta
            key="nuevo-producto"
            categoriasEnCache={categoriasCache}
            categoriaInicialId={categoriaActivaCarta}
            servicio={servicioMenu}
            onGuardado={(creado) => {
              setProductosCache((prev) => new Map(prev).set(creado.id, creado));
              setCategoriaActivaCarta(creado.categoriaId);
              setAvisoCarta(`Agregamos ${creado.nombre} a la carta.`);
              setClaveRecargaCarta((n) => n + 1);
              setClaveFocoTituloCarta((n) => n + 1);
              navegar('/carta');
            }}
            onVolver={() => navegar('/carta')}
          />
        );
      }

      if (rutaProductoMalFormada) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
            <h1 className="text-xl font-semibold text-texto">No encontramos este producto</h1>
            <p className="text-sm text-texto-secundario">
              Puede que el enlace sea antiguo o que el producto ya no esté disponible.
            </p>
            <Boton variante="secundario" onClick={() => navegar('/carta')}>
              Volver a la carta
            </Boton>
          </Tarjeta>
        );
      }

      if (idEditarProducto) {
        return (
          <EditorProductoPorRuta
            key={`editar-producto-${idEditarProducto}`}
            idProducto={idEditarProducto}
            productoEnCache={productosCache.get(idEditarProducto)}
            categoriasEnCache={categoriasCache}
            servicio={servicioMenu}
            onGuardado={(actualizado) => {
              setProductosCache((prev) => new Map(prev).set(actualizado.id, actualizado));
              setCategoriaActivaCarta(actualizado.categoriaId);
              setAvisoCarta(`Guardamos los cambios de ${actualizado.nombre}.`);
              setClaveRecargaCarta((n) => n + 1);
              setClaveFocoTituloCarta((n) => n + 1);
              navegar('/carta');
            }}
            onVolver={() => navegar('/carta')}
          />
        );
      }

      if (esNuevoGrupo) {
        return (
          <FormularioGrupoOpciones
            modo="crear"
            servicio={servicioMenu}
            onGuardado={(creado) => {
              setGruposCache((prev) => new Map(prev).set(creado.id, creado));
              setAvisoOpciones(`Agregamos el grupo ${creado.nombre}.`);
              setClaveRecargaOpciones((n) => n + 1);
              setClaveFocoTituloOpciones((n) => n + 1);
              navegar('/carta/opciones');
            }}
            onCancelar={() => navegar('/carta/opciones')}
          />
        );
      }

      if (rutaGrupoMalFormada) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
            <h1 className="text-xl font-semibold text-texto">No encontramos este grupo</h1>
            <p className="text-sm text-texto-secundario">
              Puede que el enlace sea antiguo o que el grupo ya no esté disponible.
            </p>
            <Boton variante="secundario" onClick={() => navegar('/carta/opciones')}>
              Volver a Opciones
            </Boton>
          </Tarjeta>
        );
      }

      if (idEditarGrupo) {
        return (
          <EditorGrupoPorRuta
            idGrupo={idEditarGrupo}
            grupoEnCache={gruposCache.get(idEditarGrupo)}
            servicio={servicioMenu}
            onGuardado={(actualizado) => {
              setGruposCache((prev) => new Map(prev).set(actualizado.id, actualizado));
              setAvisoOpciones(`Guardamos los cambios de ${actualizado.nombre}.`);
              setClaveRecargaOpciones((n) => n + 1);
              setClaveFocoTituloOpciones((n) => n + 1);
              navegar('/carta/opciones');
            }}
            onVolver={() => navegar('/carta/opciones')}
          />
        );
      }

      if (esNuevoCombo) {
        return (
          <NuevoProductoPorRuta
            key="nuevo-combo"
            tipo="combo"
            categoriasEnCache={categoriasCache}
            servicio={servicioMenu}
            onGuardado={(creado) => {
              setProductosCache((prev) => new Map(prev).set(creado.id, creado));
              setAvisoCombos(`Agregamos ${creado.nombre} a tus combos.`);
              setClaveRecargaCombos((n) => n + 1);
              setClaveFocoTituloCombos((n) => n + 1);
              navegar('/carta/combos');
            }}
            onVolver={() => navegar('/carta/combos')}
          />
        );
      }

      if (rutaComboMalFormada) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
            <h1 className="text-xl font-semibold text-texto">No encontramos este combo</h1>
            <p className="text-sm text-texto-secundario">
              Puede que el enlace sea antiguo o que el combo ya no esté disponible.
            </p>
            <Boton variante="secundario" onClick={() => navegar('/carta/combos')}>
              Volver a combos
            </Boton>
          </Tarjeta>
        );
      }

      if (idEditarCombo) {
        return (
          <EditorProductoPorRuta
            key={`editar-combo-${idEditarCombo}`}
            idProducto={idEditarCombo}
            tipoEsperado="combo"
            productoEnCache={productosCache.get(idEditarCombo)}
            categoriasEnCache={categoriasCache}
            servicio={servicioMenu}
            onGuardado={(actualizado) => {
              setProductosCache((prev) => new Map(prev).set(actualizado.id, actualizado));
              setAvisoCombos(`Guardamos los cambios de ${actualizado.nombre}.`);
              setClaveRecargaCombos((n) => n + 1);
              setClaveFocoTituloCombos((n) => n + 1);
              navegar('/carta/combos');
            }}
            onVolver={() => navegar('/carta/combos')}
          />
        );
      }

      if (esVistaCombos) {
        return (
          <VistaCombos
            servicio={servicioMenu}
            aviso={avisoCombos}
            claveRecarga={claveRecargaCombos}
            claveFocoTitulo={claveFocoTituloCombos}
            onCombosCargados={registrarProductosCargados}
            onNavegarPestana={navegarPestanaCarta}
            onAgregarCombo={() => {
              setAvisoCombos(null);
              navegar('/carta/combos/nuevo');
            }}
            onEditarCombo={(combo) => {
              setAvisoCombos(null);
              setProductosCache((prev) => new Map(prev).set(combo.id, combo));
              navegar(`/carta/combos/${encodeURIComponent(combo.id)}`);
            }}
          />
        );
      }

      if (esVistaOpciones) {
        return (
          <VistaOpciones
            servicio={servicioMenu}
            aviso={avisoOpciones}
            claveRecarga={claveRecargaOpciones}
            claveFocoTitulo={claveFocoTituloOpciones}
            onGruposCargados={registrarGruposCargados}
            onNavegarPestana={navegarPestanaCarta}
            onAgregarGrupo={() => {
              setAvisoOpciones(null);
              navegar('/carta/opciones/nuevo');
            }}
            onEditarGrupo={(grupo) => {
              setAvisoOpciones(null);
              setGruposCache((prev) => new Map(prev).set(grupo.id, grupo));
              navegar(`/carta/opciones/${encodeURIComponent(grupo.id)}`);
            }}
          />
        );
      }

      return (
        <VistaCarta
          servicio={servicioMenu}
          aviso={avisoCarta}
          claveRecarga={claveRecargaCarta}
          claveFocoTitulo={claveFocoTituloCarta}
          categoriaInicialId={categoriaActivaCarta}
          onCategoriasCargadas={setCategoriasCache}
          onProductosCargados={registrarProductosCargados}
          onNavegarPestana={navegarPestanaCarta}
          onAgregarProducto={(catId) => {
            setAvisoCarta(null);
            setCategoriaActivaCarta(catId);
            navegar('/carta/productos/nuevo');
          }}
          onEditarProducto={(producto) => {
            setAvisoCarta(null);
            setCategoriaActivaCarta(producto.categoriaId);
            setProductosCache((prev) => new Map(prev).set(producto.id, producto));
            navegar(`/carta/productos/${encodeURIComponent(producto.id)}`);
          }}
        />
      );
    }

    if (seccionActiva === 'mesas') {
      if (!servicioLocal) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-3">
            <h1 className="text-xl font-semibold text-texto">Carteles QR</h1>
            <div
              role="alert"
              className="rounded-control border border-alerta bg-alerta-suave px-3 py-3 text-sm text-alerta-texto"
            >
              {MENSAJE_SERVICIO_NO_DISPONIBLE}
            </div>
          </Tarjeta>
        );
      }

      return <VistaCartelesQr servicio={servicioLocal} />;
    }

    return (
      <Tarjeta as="section" vidrio className="p-5">
        <h1 className="text-xl font-semibold text-texto">{etiquetaActiva}</h1>
        <p className="mt-1 text-sm text-texto-secundario">
          Administración del negocio.
        </p>
        {busqueda.trim() ? (
          <p className="mt-3 text-sm text-texto-tenue">Búsqueda actual: {busqueda}</p>
        ) : null}
      </Tarjeta>
    );
  };

  return (
    <div className="flex flex-col h-dvh">
      {franjaSuperior}
      <div className="flex-1 min-h-0">
        <ShellModular
          tituloApp="Brassa"
          ruta={rutaShell}
          gruposNavegacion={GRUPOS_ADMIN}
          itemActivo={seccionActiva}
          onNavegar={manejarNavegar}
          placeholderBuscador="Buscar pedido, producto o mesa…"
          valorBusqueda={busqueda}
          onBuscar={setBusqueda}
          inicialesCuenta={obtenerIniciales(nombreUsuario)}
          contenidoPaneles={{
            perfil: (
              <div className="space-y-1">
                <p className="font-medium text-texto">{nombreUsuario}</p>
                {nombreNegocio ? (
                  <p className="text-xs text-texto-secundario">{nombreNegocio}</p>
                ) : null}
              </div>
            ),
            cuenta: (
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="font-medium text-texto">{nombreUsuario}</p>
                  {nombreNegocio ? (
                    <p className="text-xs text-texto-secundario">{nombreNegocio}</p>
                  ) : null}
                </div>
                <Boton variante="secundario" onClick={() => void salir()} className="w-full">
                  Cerrar sesión
                </Boton>
              </div>
            ),
            ayuda: (
              <div className="space-y-2">
                <Acordeon titulo="¿Cómo se abre una sección?">
                  Usa el menú izquierdo para cambiar entre vistas de operación y negocio.
                </Acordeon>
                <Acordeon titulo="¿Cómo se cierra este panel?">
                  Pulsa el botón cerrar en la esquina superior derecha o la tecla Escape.
                </Acordeon>
              </div>
            ),
            acerca: <p>Administración del negocio. Versión BETA.</p>,
          }}
        >
          {renderContenidoPrincipal()}
        </ShellModular>
      </div>
    </div>
  );
}

export interface AplicacionAdminProps {
  servicio: ServicioSesion | null;
  servicioPersonal?: ServicioPersonal | null;
  servicioMenu?: ServicioMenu | null;
  servicioLocal?: ServicioLocal | null;
  franjaSuperior?: ReactNode;
}

export function AplicacionAdmin({
  servicio,
  servicioPersonal = null,
  servicioMenu = null,
  servicioLocal = null,
  franjaSuperior,
}: AplicacionAdminProps) {
  const { ruta, navegar } = useRuta();

  if (!servicio) {
    return (
      <PantallaServicioNoDisponible
        tituloApp="Administración"
        franjaSuperior={franjaSuperior}
      />
    );
  }

  return (
    <ProveedorSesion servicio={servicio}>
      <FlujoAcceso
        tituloApp="Administración"
        ruta={ruta}
        navegar={navegar}
        permitirInvitacion
        tieneAcceso={esAdmin}
        franjaSuperior={franjaSuperior}
      >
        <ContenidoAdmin
          ruta={ruta}
          navegar={navegar}
          franjaSuperior={franjaSuperior}
          servicioPersonal={servicioPersonal}
          servicioMenu={servicioMenu}
          servicioLocal={servicioLocal}
        />
      </FlujoAcceso>
    </ProveedorSesion>
  );
}
