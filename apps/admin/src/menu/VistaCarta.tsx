import { GripVertical, Image, Pencil, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Boton, Insignia, Interruptor, Tarjeta, formatearPrecioClp } from '@carrito/ui';
import { DialogoCategoria } from './DialogoCategoria';
import {
  ErrorMenu,
  cargarTodasPaginas,
  obtenerMensajeErrorMenu,
  type Categoria,
  type Producto,
  type ServicioMenu,
} from './tipos';
import { useOrdenPuntero } from './useOrdenPuntero';

export interface VistaCartaProps {
  servicio: ServicioMenu;
  aviso?: string | null;
  claveRecarga?: number;
  categoriaInicialId?: string | null;
  onProductosCargados?: (productos: Producto[]) => void;
  onCategoriasCargadas?: (categorias: Categoria[]) => void;
  onAgregarProducto: (categoriaId?: string) => void;
  onEditarProducto: (producto: Producto) => void;
}

export function VistaCarta({
  servicio,
  aviso,
  claveRecarga = 0,
  categoriaInicialId,
  onProductosCargados,
  onCategoriasCargadas,
  onAgregarProducto,
  onEditarProducto,
}: VistaCartaProps) {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoriaActivaId, setCategoriaActivaId] = useState<string | null>(
    categoriaInicialId ?? null,
  );
  const [todosProductosCategoria, setTodosProductosCategoria] = useState<Producto[]>([]);
  const [cargandoCategorias, setCargandoCategorias] = useState(true);
  const [cargandoProductos, setCargandoProductos] = useState(false);
  const [errorCategorias, setErrorCategorias] = useState<string | null>(null);
  const [errorProductos, setErrorProductos] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);
  const [anuncioOrden, setAnuncioOrden] = useState('');
  const [dialogoCategoriaAbierto, setDialogoCategoriaAbierto] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<Categoria | null>(null);

  const onProductosCargadosRef = useRef(onProductosCargados);
  const onCategoriasCargadasRef = useRef(onCategoriasCargadas);
  const cargaCatIdRef = useRef(0);
  const cargaProdIdRef = useRef(0);

  // Colas serializadas de ordenamiento (gana el último orden)
  const categoriasConfirmadasRef = useRef<Categoria[]>([]);
  const colaOrdenCatRef = useRef<{ enCurso: boolean; pendiente: string[] | null }>({
    enCurso: false,
    pendiente: null,
  });

  const productosConfirmadosRef = useRef<Producto[]>([]);
  const colaOrdenProdRef = useRef<{ enCurso: boolean; pendiente: { categoriaId: string; ids: string[] } | null }>({
    enCurso: false,
    pendiente: null,
  });

  // Control de concurrencia para el interruptor de disponibilidad (por producto)
  const solicitudesDispRef = useRef<Map<string, number>>(new Map());
  const disponibilidadConfirmadaRef = useRef<Map<string, boolean>>(new Map());

  useEffect(() => {
    onProductosCargadosRef.current = onProductosCargados;
  }, [onProductosCargados]);

  useEffect(() => {
    onCategoriasCargadasRef.current = onCategoriasCargadas;
  }, [onCategoriasCargadas]);

  useEffect(() => {
    if (categorias.length > 0) {
      onCategoriasCargadasRef.current?.(categorias);
    }
  }, [categorias]);

  useEffect(() => {
    if (todosProductosCategoria.length > 0) {
      onProductosCargadosRef.current?.(todosProductosCategoria);
    }
  }, [todosProductosCategoria]);

  const productosVisibles = useMemo(
    () => todosProductosCategoria.filter((item) => item.tipo === 'producto'),
    [todosProductosCategoria],
  );
  const combosCategoria = useMemo(
    () => todosProductosCategoria.filter((item) => item.tipo === 'combo'),
    [todosProductosCategoria],
  );

  const cargarCategorias = useCallback(async () => {
    const idActual = cargaCatIdRef.current + 1;
    cargaCatIdRef.current = idActual;
    setCargandoCategorias(true);
    setErrorCategorias(null);

    try {
      const lista = await cargarTodasPaginas((cursor) =>
        servicio.listarCategorias(cursor),
      );
      if (cargaCatIdRef.current !== idActual) return;
      categoriasConfirmadasRef.current = lista;
      setCategorias(lista);
      setCategoriaActivaId((actual) => {
        if (actual && lista.some((c) => c.id === actual)) return actual;
        if (categoriaInicialId && lista.some((c) => c.id === categoriaInicialId)) {
          return categoriaInicialId;
        }
        return lista[0]?.id ?? null;
      });
    } catch (error: unknown) {
      if (cargaCatIdRef.current !== idActual) return;
      setErrorCategorias(obtenerMensajeErrorMenu(error));
    } finally {
      if (cargaCatIdRef.current === idActual) {
        setCargandoCategorias(false);
      }
    }
  }, [categoriaInicialId, servicio]);

  const cargarProductosDeCategoria = useCallback(
    async (categoriaId: string) => {
      const idActual = cargaProdIdRef.current + 1;
      cargaProdIdRef.current = idActual;
      setCargandoProductos(true);
      setErrorProductos(null);

      try {
        const lista = await cargarTodasPaginas((cursor) =>
          servicio.listarProductos({ categoriaId, cursor }),
        );
        if (cargaProdIdRef.current !== idActual) return;
        productosConfirmadosRef.current = lista;
        for (const item of lista) {
          disponibilidadConfirmadaRef.current.set(item.id, item.disponible);
        }
        setTodosProductosCategoria(lista);
      } catch (error: unknown) {
        if (cargaProdIdRef.current !== idActual) return;
        setErrorProductos(obtenerMensajeErrorMenu(error));
      } finally {
        if (cargaProdIdRef.current === idActual) {
          setCargandoProductos(false);
        }
      }
    },
    [servicio],
  );

  useEffect(() => {
    void cargarCategorias();
  }, [cargarCategorias, claveRecarga]);

  useEffect(() => {
    if (!categoriaActivaId) {
      setTodosProductosCategoria([]);
      productosConfirmadosRef.current = [];
      return;
    }
    void cargarProductosDeCategoria(categoriaActivaId);
  }, [categoriaActivaId, cargarProductosDeCategoria, claveRecarga]);

  const procesarColaOrdenCategorias = useCallback(async () => {
    const cola = colaOrdenCatRef.current;
    if (cola.enCurso || !cola.pendiente) return;

    cola.enCurso = true;
    const ids = cola.pendiente;
    cola.pendiente = null;
    setErrorAccion(null);

    try {
      await servicio.ordenarCategorias(ids);
      const mapa = new Map(categoriasConfirmadasRef.current.map((c) => [c.id, c]));
      const reordenadas = ids.map((id) => mapa.get(id)).filter((c): c is Categoria => Boolean(c));
      if (reordenadas.length === ids.length) {
        categoriasConfirmadasRef.current = reordenadas;
      }
    } catch (error: unknown) {
      cola.pendiente = null;
      if (error instanceof ErrorMenu && error.codigo === 'orden_desactualizado') {
        setErrorAccion(obtenerMensajeErrorMenu(error));
        await cargarCategorias();
      } else {
        setCategorias(categoriasConfirmadasRef.current);
        setErrorAccion(obtenerMensajeErrorMenu(error));
      }
    } finally {
      cola.enCurso = false;
      if (cola.pendiente) {
        void procesarColaOrdenCategorias();
      }
    }
  }, [cargarCategorias, servicio]);

  const procesarColaOrdenProductos = useCallback(async () => {
    const cola = colaOrdenProdRef.current;
    if (cola.enCurso || !cola.pendiente) return;

    cola.enCurso = true;
    const { categoriaId, ids } = cola.pendiente;
    cola.pendiente = null;
    setErrorAccion(null);

    try {
      await servicio.ordenarProductos(categoriaId, ids);
      const mapa = new Map(productosConfirmadosRef.current.map((p) => [p.id, p]));
      const reordenados = ids.map((id) => mapa.get(id)).filter((p): p is Producto => Boolean(p));
      if (reordenados.length === ids.length) {
        productosConfirmadosRef.current = reordenados;
      }
    } catch (error: unknown) {
      cola.pendiente = null;
      if (error instanceof ErrorMenu && error.codigo === 'orden_desactualizado') {
        setErrorAccion(obtenerMensajeErrorMenu(error));
        await cargarProductosDeCategoria(categoriaId);
      } else {
        setTodosProductosCategoria(productosConfirmadosRef.current);
        setErrorAccion(obtenerMensajeErrorMenu(error));
      }
    } finally {
      cola.enCurso = false;
      if (cola.pendiente) {
        void procesarColaOrdenProductos();
      }
    }
  }, [cargarProductosDeCategoria, servicio]);

  const ordenCategorias = useOrdenPuntero({
    items: categorias,
    onReordenarLocal: (nuevas) => {
      setCategorias(nuevas);
    },
    onConfirmarOrden: (ids) => {
      colaOrdenCatRef.current.pendiente = ids;
      void procesarColaOrdenCategorias();
    },
    onAnunciar: setAnuncioOrden,
  });

  const ordenProductos = useOrdenPuntero({
    items: productosVisibles,
    onReordenarLocal: (nuevosProductos) => {
      setTodosProductosCategoria([...nuevosProductos, ...combosCategoria]);
    },
    onConfirmarOrden: (idsProductos) => {
      if (!categoriaActivaId) return;
      const idsCompletos = [
        ...idsProductos,
        ...combosCategoria.map((combo) => combo.id),
      ];
      colaOrdenProdRef.current.pendiente = {
        categoriaId: categoriaActivaId,
        ids: idsCompletos,
      };
      void procesarColaOrdenProductos();
    },
    onAnunciar: setAnuncioOrden,
  });

  const alternarDisponibilidad = async (producto: Producto, disponible: boolean) => {
    const idSolicitud = (solicitudesDispRef.current.get(producto.id) ?? 0) + 1;
    solicitudesDispRef.current.set(producto.id, idSolicitud);
    setErrorAccion(null);
    setAvisoLocal(null);

    setTodosProductosCategoria((previos) =>
      previos.map((item) => (item.id === producto.id ? { ...item, disponible } : item)),
    );

    try {
      await servicio.cambiarDisponibilidadProducto(producto.id, disponible);
      if (solicitudesDispRef.current.get(producto.id) !== idSolicitud) return;
      disponibilidadConfirmadaRef.current.set(producto.id, disponible);
      productosConfirmadosRef.current = productosConfirmadosRef.current.map((item) =>
        item.id === producto.id ? { ...item, disponible } : item,
      );
    } catch (error: unknown) {
      if (solicitudesDispRef.current.get(producto.id) !== idSolicitud) return;
      const estadoAnterior = disponibilidadConfirmadaRef.current.get(producto.id) ?? producto.disponible;
      setTodosProductosCategoria((previos) =>
        previos.map((item) =>
          item.id === producto.id ? { ...item, disponible: estadoAnterior } : item,
        ),
      );
      setErrorAccion(
        `No pudimos cambiar la disponibilidad de ${producto.nombre}. ${obtenerMensajeErrorMenu(error)}`,
      );
    }
  };

  const avisoVisible = avisoLocal ?? aviso ?? null;
  const categoriaActiva = categorias.find((c) => c.id === categoriaActivaId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-texto">Carta</h1>
        <div className="flex flex-wrap gap-2">
          <Boton
            variante="secundario"
            onClick={() => {
              setAvisoLocal(null);
              setErrorAccion(null);
              setCategoriaEditando(null);
              setDialogoCategoriaAbierto(true);
            }}
          >
            Agregar categoría
          </Boton>
          <Boton
            disabled={categorias.length === 0}
            onClick={() => onAgregarProducto(categoriaActivaId ?? undefined)}
          >
            <Plus aria-hidden="true" className="size-4 shrink-0" />
            <span>Agregar producto</span>
          </Boton>
        </div>
      </div>

      <p className="text-sm text-texto-secundario">
        Oculto no aparece en la carta. Agotado es solo por ahora.
      </p>

      <div aria-live="polite" className="sr-only">
        {anuncioOrden}
      </div>

      {avisoVisible ? (
        <div
          role="status"
          className="rounded-control border border-ok bg-ok-suave px-4 py-3 text-sm text-ok-texto"
        >
          {avisoVisible}
        </div>
      ) : null}

      {errorAccion ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-4 py-3 text-sm text-error"
        >
          {errorAccion}
        </div>
      ) : null}

      {cargandoCategorias ? (
        <Tarjeta as="section" vidrio className="p-6 text-center">
          <p role="status" className="text-sm text-texto-secundario">
            Cargando carta…
          </p>
        </Tarjeta>
      ) : errorCategorias ? (
        <Tarjeta as="section" vidrio className="p-5 space-y-3">
          <div
            role="alert"
            className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
          >
            {errorCategorias}
          </div>
          <Boton variante="secundario" onClick={() => void cargarCategorias()}>
            Reintentar
          </Boton>
        </Tarjeta>
      ) : categorias.length === 0 ? (
        <Tarjeta as="section" vidrio className="p-8 text-center space-y-4">
          <p className="text-sm text-texto-secundario">
            Tu carta está vacía. Crea la primera categoría.
          </p>
          <Boton
            onClick={() => {
              setCategoriaEditando(null);
              setDialogoCategoriaAbierto(true);
            }}
          >
            Agregar categoría
          </Boton>
        </Tarjeta>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] items-start">
          {/* Categorías */}
          <Tarjeta as="section" vidrio className="p-3 space-y-2">
            <h2 className="px-2 pt-1 text-sm font-semibold text-texto">Categorías</h2>
            <ul className="space-y-1.5" aria-label="Categorías de la carta">
              {categorias.map((categoria, indice) => {
                const activa = categoria.id === categoriaActivaId;
                const arrastrando = ordenCategorias.arrastrandoId === categoria.id;
                return (
                  <li
                    key={categoria.id}
                    ref={ordenCategorias.registrarFila(categoria.id)}
                    className={`flex items-center gap-1 rounded-control border p-1 transition-colors ${
                      activa
                        ? 'border-marca bg-marca-suave'
                        : 'border-borde bg-superficie'
                    } ${arrastrando ? 'opacity-80 shadow-panel' : ''}`}
                  >
                    <button
                      ref={ordenCategorias.registrarBoton(categoria.id)}
                      type="button"
                      aria-label={`Mover ${categoria.nombre}, posición ${indice + 1} de ${categorias.length}. Usa flechas arriba y abajo.`}
                      className="min-h-12 min-w-12 shrink-0 grid place-items-center rounded-control text-texto-secundario hover:text-texto touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
                      {...ordenCategorias.obtenerPropsAgarre(indice)}
                    >
                      <GripVertical aria-hidden="true" className="size-5" />
                    </button>

                    <button
                      type="button"
                      aria-pressed={activa}
                      onClick={() => setCategoriaActivaId(categoria.id)}
                      className="min-h-12 flex-1 min-w-0 flex flex-wrap items-center gap-1.5 px-1 text-left rounded-control outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca cursor-pointer"
                    >
                      <span
                        className={`text-sm truncate ${
                          activa ? 'font-semibold text-marca-texto' : 'font-medium text-texto'
                        }`}
                      >
                        {categoria.nombre}
                      </span>
                      {!categoria.visible ? (
                        <Insignia variante="neutro">Oculta</Insignia>
                      ) : null}
                    </button>

                    <button
                      type="button"
                      aria-label={`Editar categoría ${categoria.nombre}`}
                      onClick={() => {
                        setAvisoLocal(null);
                        setErrorAccion(null);
                        setCategoriaEditando(categoria);
                        setDialogoCategoriaAbierto(true);
                      }}
                      className="min-h-12 min-w-12 shrink-0 grid place-items-center rounded-control text-texto-secundario hover:bg-superficie-sutil hover:text-texto outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca cursor-pointer"
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </Tarjeta>

          {/* Productos de la categoría seleccionada */}
          <Tarjeta as="section" vidrio className="p-4 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-texto break-words">
                {categoriaActiva?.nombre ?? 'Productos'}
              </h2>
              {categoriaActiva && !categoriaActiva.visible ? (
                <Insignia variante="neutro">Oculta</Insignia>
              ) : null}
            </div>

            {cargandoProductos ? (
              <p role="status" className="text-sm text-texto-secundario py-6 text-center">
                Cargando productos…
              </p>
            ) : errorProductos ? (
              <div className="space-y-3 py-3">
                <div
                  role="alert"
                  className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
                >
                  {errorProductos}
                </div>
                <Boton
                  variante="secundario"
                  onClick={() => {
                    if (categoriaActivaId) {
                      void cargarProductosDeCategoria(categoriaActivaId);
                    }
                  }}
                >
                  Reintentar
                </Boton>
              </div>
            ) : productosVisibles.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-texto-secundario">
                  Esta categoría todavía no tiene productos.
                </p>
                <Boton
                  variante="secundario"
                  onClick={() => onAgregarProducto(categoriaActivaId ?? undefined)}
                >
                  Agregar producto
                </Boton>
              </div>
            ) : (
              <ul className="space-y-3" aria-label="Productos de la categoría">
                {productosVisibles.map((producto, indice) => {
                  const arrastrando = ordenProductos.arrastrandoId === producto.id;
                  return (
                    <li
                      key={producto.id}
                      ref={ordenProductos.registrarFila(producto.id)}
                      className={`rounded-panel border border-borde bg-superficie p-3 transition-colors ${
                        arrastrando ? 'opacity-80 shadow-panel border-marca' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start gap-2.5">
                        <button
                          ref={ordenProductos.registrarBoton(producto.id)}
                          type="button"
                          aria-label={`Mover ${producto.nombre}, posición ${indice + 1} de ${productosVisibles.length}. Usa flechas arriba y abajo.`}
                          className="min-h-12 min-w-12 shrink-0 grid place-items-center rounded-control text-texto-secundario hover:text-texto touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
                          {...ordenProductos.obtenerPropsAgarre(indice)}
                        >
                          <GripVertical aria-hidden="true" className="size-5" />
                        </button>

                        {producto.fotoUrl ? (
                          <img
                            src={producto.fotoUrl}
                            alt={producto.nombre}
                            className="size-14 shrink-0 rounded-control object-cover border border-borde bg-superficie-sutil"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="size-14 shrink-0 rounded-control border border-borde bg-superficie-sutil grid place-items-center text-texto-secundario"
                          >
                            <Image className="size-5" />
                          </div>
                        )}

                        <div className="flex-1 min-w-[160px] space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-texto break-words">
                              {producto.nombre}
                            </p>
                            {!producto.visible ? (
                              <Insignia variante="neutro">Oculto</Insignia>
                            ) : null}
                          </div>
                          {producto.descripcion ? (
                            <p className="text-xs text-texto-secundario break-words">
                              {producto.descripcion}
                            </p>
                          ) : null}
                          <p className="text-sm font-semibold text-texto">
                            {formatearPrecioClp(producto.precioClp)}
                          </p>
                        </div>

                        <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2 pt-1 sm:pt-0">
                          <Interruptor
                            encendido={producto.disponible}
                            nombreAccesible={`Disponibilidad de ${producto.nombre}`}
                            etiquetaEncendido="Disponible"
                            etiquetaApagado="Agotado"
                            onCambiar={(siguiente) =>
                              void alternarDisponibilidad(producto, siguiente)
                            }
                          />
                          <Boton
                            variante="secundario"
                            tamano="sm"
                            aria-label={`Editar ${producto.nombre}`}
                            onClick={() => onEditarProducto(producto)}
                          >
                            Editar
                          </Boton>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Tarjeta>
        </div>
      )}

      <DialogoCategoria
        abierto={dialogoCategoriaAbierto}
        categoriaInicial={categoriaEditando}
        servicio={servicio}
        onGuardada={(categoria, esNueva) => {
          setDialogoCategoriaAbierto(false);
          setCategoriaEditando(null);
          if (esNueva) {
            setCategorias((prev) => {
              const siguiente = [...prev, categoria];
              categoriasConfirmadasRef.current = siguiente;
              return siguiente;
            });
            setCategoriaActivaId(categoria.id);
            setAvisoLocal(`Agregamos la categoría ${categoria.nombre}.`);
          } else {
            setCategorias((prev) => {
              const siguiente = prev.map((item) =>
                item.id === categoria.id ? categoria : item,
              );
              categoriasConfirmadasRef.current = siguiente;
              return siguiente;
            });
            setAvisoLocal(`Guardamos los cambios de ${categoria.nombre}.`);
          }
        }}
        onCerrar={() => {
          setDialogoCategoriaAbierto(false);
          setCategoriaEditando(null);
        }}
      />
    </div>
  );
}
