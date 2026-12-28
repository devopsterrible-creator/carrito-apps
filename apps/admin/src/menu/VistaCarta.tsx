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
  claveFocoTitulo?: number;
  categoriaInicialId?: string | null;
  onProductosCargados?: (productos: Producto[]) => void;
  onCategoriasCargadas?: (categorias: Categoria[]) => void;
  onAgregarProducto: (categoriaId?: string) => void;
  onEditarProducto: (producto: Producto) => void;
}

function aplicarOrdenIds<T extends { id: string }>(
  actuales: T[],
  idsOrden: string[],
): T[] {
  const posicion = new Map(idsOrden.map((id, idx) => [id, idx]));
  return [...actuales].sort((a, b) => {
    const posA = posicion.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const posB = posicion.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return posA - posB;
  });
}

export function VistaCarta({
  servicio,
  aviso,
  claveRecarga = 0,
  claveFocoTitulo = 0,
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
  const categoriaActivaIdRef = useRef<string | null>(categoriaInicialId ?? null);
  const tituloRef = useRef<HTMLHeadingElement | null>(null);
  const tituloProductosRef = useRef<HTMLHeadingElement | null>(null);

  // Colas serializadas de ordenamiento (categorías y por categoría de productos)
  const categoriasConfirmadasIdsRef = useRef<string[]>([]);
  const colaOrdenCatRef = useRef<{ enCurso: boolean; pendiente: string[] | null }>({
    enCurso: false,
    pendiente: null,
  });

  const colasOrdenProdRef = useRef<
    Map<
      string,
      { enCurso: boolean; pendiente: string[] | null; ordenConfirmadoIds: string[] }
    >
  >(new Map());

  // Colas serializadas por producto para el interruptor de disponibilidad
  const colasDispRef = useRef<
    Map<string, { enCurso: boolean; pendiente: boolean | null }>
  >(new Map());
  const disponibilidadConfirmadaRef = useRef<Map<string, boolean>>(new Map());

  useEffect(() => {
    categoriaActivaIdRef.current = categoriaActivaId;
  }, [categoriaActivaId]);

  useEffect(() => {
    if (claveFocoTitulo > 0) {
      tituloRef.current?.focus();
    }
  }, [claveFocoTitulo]);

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
      categoriasConfirmadasIdsRef.current = lista.map((c) => c.id);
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
        const existente = colasOrdenProdRef.current.get(categoriaId);
        if (existente) {
          existente.ordenConfirmadoIds = lista.map((p) => p.id);
        } else {
          colasOrdenProdRef.current.set(categoriaId, {
            enCurso: false,
            pendiente: null,
            ordenConfirmadoIds: lista.map((p) => p.id),
          });
        }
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
      categoriasConfirmadasIdsRef.current = ids;
    } catch (error: unknown) {
      cola.pendiente = null;
      if (error instanceof ErrorMenu && error.codigo === 'orden_desactualizado') {
        setErrorAccion(obtenerMensajeErrorMenu(error));
        await cargarCategorias();
      } else {
        setCategorias((previas) =>
          aplicarOrdenIds(previas, categoriasConfirmadasIdsRef.current),
        );
        setErrorAccion(obtenerMensajeErrorMenu(error));
      }
    } finally {
      cola.enCurso = false;
      if (cola.pendiente) {
        void procesarColaOrdenCategorias();
      }
    }
  }, [cargarCategorias, servicio]);

  const procesarColaOrdenProductos = useCallback(
    async (categoriaId: string) => {
      const cola = colasOrdenProdRef.current.get(categoriaId);
      if (!cola || cola.enCurso || !cola.pendiente) return;

      cola.enCurso = true;
      const ids = cola.pendiente;
      cola.pendiente = null;
      setErrorAccion(null);

      try {
        await servicio.ordenarProductos(categoriaId, ids);
        cola.ordenConfirmadoIds = ids;
      } catch (error: unknown) {
        cola.pendiente = null;
        if (error instanceof ErrorMenu && error.codigo === 'orden_desactualizado') {
          setErrorAccion(obtenerMensajeErrorMenu(error));
          // Solo recarga la lista visible si la categoría sigue abierta.
          if (categoriaActivaIdRef.current === categoriaId) {
            await cargarProductosDeCategoria(categoriaId);
          }
        } else {
          if (categoriaActivaIdRef.current === categoriaId) {
            // Revierte solo el orden sin deshacer cambios de disponibilidad recientes.
            setTodosProductosCategoria((previos) =>
              aplicarOrdenIds(previos, cola.ordenConfirmadoIds),
            );
          }
          setErrorAccion(obtenerMensajeErrorMenu(error));
        }
      } finally {
        cola.enCurso = false;
        if (cola.pendiente) {
          void procesarColaOrdenProductos(categoriaId);
        }
      }
    },
    [cargarProductosDeCategoria, servicio],
  );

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
      let cola = colasOrdenProdRef.current.get(categoriaActivaId);
      if (!cola) {
        cola = {
          enCurso: false,
          pendiente: null,
          ordenConfirmadoIds: todosProductosCategoria.map((p) => p.id),
        };
        colasOrdenProdRef.current.set(categoriaActivaId, cola);
      }
      cola.pendiente = idsCompletos;
      void procesarColaOrdenProductos(categoriaActivaId);
    },
    onAnunciar: setAnuncioOrden,
  });

  const alternarDisponibilidad = async (producto: Producto, disponible: boolean) => {
    setErrorAccion(null);
    setAvisoLocal(null);

    if (!disponibilidadConfirmadaRef.current.has(producto.id)) {
      disponibilidadConfirmadaRef.current.set(producto.id, producto.disponible);
    }

    // Actualización optimista inmediata
    setTodosProductosCategoria((previos) =>
      previos.map((item) => (item.id === producto.id ? { ...item, disponible } : item)),
    );

    let cola = colasDispRef.current.get(producto.id);
    if (!cola) {
      cola = { enCurso: false, pendiente: null };
      colasDispRef.current.set(producto.id, cola);
    }
    cola.pendiente = disponible;
    if (cola.enCurso) return;

    cola.enCurso = true;
    try {
      while (cola.pendiente !== null) {
        const valor = cola.pendiente;
        cola.pendiente = null;
        try {
          await servicio.cambiarDisponibilidadProducto(producto.id, valor);
          // Cada respuesta correcta actualiza el confirmado aunque exista un cambio más nuevo.
          disponibilidadConfirmadaRef.current.set(producto.id, valor);
        } catch (error: unknown) {
          // Solo si no hay un toque más nuevo, revierte al último estado confirmado.
          if (cola.pendiente === null) {
            const confirmado =
              disponibilidadConfirmadaRef.current.get(producto.id) ?? producto.disponible;
            setTodosProductosCategoria((previos) =>
              previos.map((item) =>
                item.id === producto.id ? { ...item, disponible: confirmado } : item,
              ),
            );
            setErrorAccion(
              `No pudimos cambiar la disponibilidad de ${producto.nombre}. ${obtenerMensajeErrorMenu(error)}`,
            );
          }
        }
      }
    } finally {
      cola.enCurso = false;
    }
  };

  const seleccionarCategoria = (categoriaId: string) => {
    setCategoriaActivaId(categoriaId);
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 1023px)').matches
    ) {
      const reducirMovimiento = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      requestAnimationFrame(() => {
        tituloProductosRef.current?.scrollIntoView?.({
          behavior: reducirMovimiento ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    }
  };

  const avisoVisible = avisoLocal ?? aviso ?? null;
  const categoriaActiva = categorias.find((c) => c.id === categoriaActivaId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 ref={tituloRef} tabIndex={-1} className="text-xl font-semibold text-texto outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca rounded-control">
          Carta
        </h1>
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
                      onClick={() => seleccionarCategoria(categoria.id)}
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
              <h2
                ref={tituloProductosRef}
                tabIndex={-1}
                className="text-base font-semibold text-texto break-words scroll-mt-4 outline-none"
              >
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
              categoriasConfirmadasIdsRef.current = siguiente.map((c) => c.id);
              return siguiente;
            });
            setCategoriaActivaId(categoria.id);
            setAvisoLocal(`Agregamos la categoría ${categoria.nombre}.`);
          } else {
            setCategorias((prev) => {
              const siguiente = prev.map((item) =>
                item.id === categoria.id ? categoria : item,
              );
              categoriasConfirmadasIdsRef.current = siguiente.map((c) => c.id);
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
