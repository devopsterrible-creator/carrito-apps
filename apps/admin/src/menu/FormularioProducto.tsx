import { GripVertical, Image, Upload } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  Boton,
  CampoPrecio,
  CampoTexto,
  Casilla,
  Tarjeta,
  formatearPrecioClp,
  leerPrecioClp,
} from '@carrito/ui';
import { CamposVigencia, type ModoVigencia } from './CamposVigencia';
import { procesarFotoParaSubir } from './foto';
import { calcularVistaPreviaPrecio, describirReglaSeleccion } from './opciones';
import {
  cargarTodasPaginas,
  obtenerMensajeErrorMenu,
  type Categoria,
  type GrupoOpciones,
  type Producto,
  type ServicioMenu,
  type TipoProducto,
} from './tipos';
import { useOrdenPuntero } from './useOrdenPuntero';
import {
  construirVigencia,
  esVigenciaSiempre,
  fechaVigenciaEnRango,
  normalizarDiasSemana,
} from './vigencia';

type CampoFoco =
  | 'categoriaId'
  | 'nombre'
  | 'descripcionContenido'
  | 'precio'
  | 'vigenciaDesde'
  | 'vigenciaHasta';

interface ErroresFormulario {
  categoriaId?: string;
  nombre?: string;
  descripcionContenido?: string;
  precio?: string;
  vigencia?: string;
  vigenciaDesde?: string;
  vigenciaHasta?: string;
}

function mismasListasIds(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((id, idx) => id === b[idx]);
}

export interface FormularioProductoProps {
  modo: 'crear' | 'editar';
  tipo?: TipoProducto;
  categorias: Categoria[];
  categoriaInicialId?: string;
  productoInicial?: Producto;
  servicio: ServicioMenu;
  onGuardado: (producto: Producto, esNuevo: boolean) => void;
  onCancelar: () => void;
}

export function FormularioProducto({
  modo,
  tipo,
  categorias,
  categoriaInicialId,
  productoInicial,
  servicio,
  onGuardado,
  onCancelar,
}: FormularioProductoProps) {
  const tipoEfectivo: TipoProducto = tipo ?? productoInicial?.tipo ?? 'producto';
  const esCombo = tipoEfectivo === 'combo';
  const etiquetaEntidad = esCombo ? 'combo' : 'producto';

  const idCategoria = useId();
  const idErrorCategoria = useId();
  const idDescripcion = useId();
  const idContenido = useId();
  const idErrorContenido = useId();
  const idFoto = useId();
  const idErrorFoto = useId();

  const gruposInicialesIds = useMemo(
    () => productoInicial?.gruposIds ?? [],
    [productoInicial?.gruposIds],
  );

  const [categoriaId, setCategoriaId] = useState(
    productoInicial?.categoriaId ?? categoriaInicialId ?? categorias[0]?.id ?? '',
  );
  const [nombre, setNombre] = useState(productoInicial?.nombre ?? '');
  const [descripcionContenido, setDescripcionContenido] = useState(
    productoInicial?.descripcionContenido ?? '',
  );
  const [descripcion, setDescripcion] = useState(productoInicial?.descripcion ?? '');
  const [precioTexto, setPrecioTexto] = useState(
    productoInicial ? formatearPrecioClp(productoInicial.precioClp) : '',
  );
  const [modoVigencia, setModoVigencia] = useState<ModoVigencia>(
    esVigenciaSiempre(productoInicial?.vigencia) ? 'siempre' : 'restringida',
  );
  const [vigenciaDesde, setVigenciaDesde] = useState(
    productoInicial?.vigencia?.desde ?? '',
  );
  const [vigenciaHasta, setVigenciaHasta] = useState(
    productoInicial?.vigencia?.hasta ?? '',
  );
  const [vigenciaDias, setVigenciaDias] = useState<number[]>(() =>
    normalizarDiasSemana(productoInicial?.vigencia?.diasSemana ?? []),
  );
  const [visible, setVisible] = useState(productoInicial?.visible ?? true);
  const [vistaPreviaFoto, setVistaPreviaFoto] = useState<string | null>(
    productoInicial?.fotoUrl ?? null,
  );
  const [fotoPendiente, setFotoPendiente] = useState<Blob | null>(null);
  const [errorFoto, setErrorFoto] = useState<string | null>(null);
  const [procesandoFoto, setProcesandoFoto] = useState(false);

  // Estado de grupos de opciones
  const [gruposDisponibles, setGruposDisponibles] = useState<GrupoOpciones[]>([]);
  const [cargandoGrupos, setCargandoGrupos] = useState(true);
  const [gruposCargadosOk, setGruposCargadosOk] = useState(false);
  const [errorCargaGrupos, setErrorCargaGrupos] = useState<string | null>(null);
  const [gruposSeleccionadosIds, setGruposSeleccionadosIds] = useState<string[]>(
    () => [...gruposInicialesIds],
  );
  const [gruposPendientesIds, setGruposPendientesIds] = useState<string[] | null>(
    null,
  );
  const [errorGuardarGrupos, setErrorGuardarGrupos] = useState<string | null>(null);
  const [anuncioOrden, setAnuncioOrden] = useState('');

  const [productoGuardado, setProductoGuardado] = useState<Producto | null>(null);
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardandoRef = useRef(false);
  const campoPorEnfocarRef = useRef<CampoFoco | null>(null);
  const focoReintentarOpcionesRef = useRef(false);
  const focoReintentarFotoRef = useRef(false);
  const casillaGrupoPorEnfocarRef = useRef<string | null>(null);
  const formularioRef = useRef<HTMLFormElement | null>(null);
  const categoriaRef = useRef<HTMLSelectElement | null>(null);
  const nombreRef = useRef<HTMLInputElement | null>(null);
  const contenidoRef = useRef<HTMLTextAreaElement | null>(null);
  const precioRef = useRef<HTMLInputElement | null>(null);
  const vigenciaDesdeRef = useRef<HTMLInputElement | null>(null);
  const vigenciaHastaRef = useRef<HTMLInputElement | null>(null);
  const reintentarOpcionesRef = useRef<HTMLButtonElement | null>(null);
  const reintentarFotoRef = useRef<HTMLButtonElement | null>(null);

  const cargarGrupos = useCallback(async () => {
    setCargandoGrupos(true);
    setErrorCargaGrupos(null);
    try {
      const lista = await cargarTodasPaginas((cursor) =>
        servicio.listarGrupos(cursor),
      );
      setGruposDisponibles(lista);
      setGruposCargadosOk(true);
    } catch (error: unknown) {
      setGruposCargadosOk(false);
      setErrorCargaGrupos(obtenerMensajeErrorMenu(error));
    } finally {
      setCargandoGrupos(false);
    }
  }, [servicio]);

  useEffect(() => {
    void cargarGrupos();
  }, [cargarGrupos]);

  useEffect(() => {
    if (!guardando && focoReintentarOpcionesRef.current) {
      focoReintentarOpcionesRef.current = false;
      reintentarOpcionesRef.current?.focus();
      return;
    }
    if (!guardando && focoReintentarFotoRef.current) {
      focoReintentarFotoRef.current = false;
      reintentarFotoRef.current?.focus();
      return;
    }
    if (!guardando && campoPorEnfocarRef.current) {
      const campo = campoPorEnfocarRef.current;
      campoPorEnfocarRef.current = null;
      enfocar(campo);
    }
  }, [guardando]);

  const mapaGrupos = useMemo(
    () => new Map(gruposDisponibles.map((g) => [g.id, g])),
    [gruposDisponibles],
  );

  const gruposSeleccionadosOrdenados = useMemo(
    () =>
      gruposSeleccionadosIds
        .map((id) => mapaGrupos.get(id))
        .filter((g): g is GrupoOpciones => Boolean(g)),
    [gruposSeleccionadosIds, mapaGrupos],
  );

  const gruposNoSeleccionados = useMemo(() => {
    const seleccionados = new Set(gruposSeleccionadosIds);
    return gruposDisponibles.filter((g) => !seleccionados.has(g.id));
  }, [gruposDisponibles, gruposSeleccionadosIds]);

  useEffect(() => {
    if (casillaGrupoPorEnfocarRef.current) {
      const grupoId = casillaGrupoPorEnfocarRef.current;
      casillaGrupoPorEnfocarRef.current = null;
      const filas = formularioRef.current?.querySelectorAll<HTMLLIElement>(
        'li[data-grupo-id]',
      );
      if (filas) {
        for (const fila of filas) {
          if (fila.getAttribute('data-grupo-id') === grupoId) {
            fila.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
            break;
          }
        }
      }
    }
  }, [gruposSeleccionadosIds]);

  const ordenGruposSeleccionados = useOrdenPuntero({
    items: gruposSeleccionadosOrdenados,
    onReordenarLocal: (nuevos) => {
      setGruposSeleccionadosIds((prev) => {
        const nuevosIds = nuevos.map((g) => g.id);
        const setNuevos = new Set(nuevosIds);
        const noListados = prev.filter(
          (id) => !setNuevos.has(id) && !mapaGrupos.has(id),
        );
        return [...nuevosIds, ...noListados];
      });
    },
    onConfirmarOrden: () => {
      // El orden se envía al guardar el producto.
    },
    onAnunciar: setAnuncioOrden,
  });

  const precioBaseLeido = leerPrecioClp(precioTexto);
  const vistaPreviaPrecio = useMemo(() => {
    if (precioBaseLeido === null) return null;
    return calcularVistaPreviaPrecio({
      nombreProducto: nombre,
      precioBaseClp: precioBaseLeido,
      grupos: gruposSeleccionadosOrdenados,
    });
  }, [gruposSeleccionadosOrdenados, nombre, precioBaseLeido]);

  const enfocar = (campo: CampoFoco) => {
    if (campo === 'categoriaId') categoriaRef.current?.focus();
    else if (campo === 'nombre') nombreRef.current?.focus();
    else if (campo === 'descripcionContenido') contenidoRef.current?.focus();
    else if (campo === 'precio') precioRef.current?.focus();
    else if (campo === 'vigenciaDesde') vigenciaDesdeRef.current?.focus();
    else if (campo === 'vigenciaHasta') vigenciaHastaRef.current?.focus();
  };

  const validarCampo = (campo: CampoFoco): string | undefined => {
    if (campo === 'categoriaId') {
      return categoriaId ? undefined : 'Elige una categoría.';
    }
    if (campo === 'nombre') {
      return nombre.trim() ? undefined : `Ingresa el nombre del ${etiquetaEntidad}.`;
    }
    if (campo === 'descripcionContenido' && esCombo) {
      return descripcionContenido.trim() ? undefined : 'Cuenta qué trae el combo.';
    }
    if (campo === 'precio') {
      const valor = leerPrecioClp(precioTexto);
      if (valor === null) {
        return 'Ingresa un precio en pesos enteros desde 0.';
      }
    }
    return undefined;
  };

  const validarAlSalir = (
    campo: 'categoriaId' | 'nombre' | 'descripcionContenido' | 'precio',
  ) => {
    const mensaje = validarCampo(campo);
    setErrores((prev) => {
      if (!mensaje && !prev[campo]) return prev;
      const copia = { ...prev };
      if (mensaje) copia[campo] = mensaje;
      else delete copia[campo];
      return copia;
    });
  };

  const alternarGrupoSeleccionado = (grupoId: string, marcado: boolean) => {
    casillaGrupoPorEnfocarRef.current = grupoId;
    setGruposSeleccionadosIds((prev) => {
      if (marcado) {
        if (prev.includes(grupoId)) return prev;
        return [...prev, grupoId];
      }
      return prev.filter((id) => id !== grupoId);
    });
  };

  const manejarSeleccionFoto = async (evento: ChangeEvent<HTMLInputElement>) => {
    const input = evento.target;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;

    setProcesandoFoto(true);
    setErrorFoto(null);
    try {
      const procesada = await procesarFotoParaSubir(archivo);
      setFotoPendiente(procesada.blob);
      setVistaPreviaFoto(procesada.vistaPreviaDataUrl);
    } catch (error: unknown) {
      // No borra la foto válida elegida previamente: vista previa y blob siguen sincronizados.
      setErrorFoto(obtenerMensajeErrorMenu(error));
    } finally {
      setProcesandoFoto(false);
    }
  };

  const completarPasosPendientes = async (
    productoBase: Producto,
    gruposAGuardar: string[] | null,
    fotoASubir: Blob | null,
  ) => {
    let actual = productoBase;

    if (gruposAGuardar !== null) {
      try {
        await servicio.guardarGruposDeProducto(actual.id, gruposAGuardar);
        actual = { ...actual, gruposIds: [...gruposAGuardar] };
        setProductoGuardado(actual);
        setGruposPendientesIds(null);
        setErrorGuardarGrupos(null);
      } catch (error: unknown) {
        setProductoGuardado(actual);
        setGruposPendientesIds(gruposAGuardar);
        setErrorGuardarGrupos(
          `Guardamos el ${etiquetaEntidad}, pero no sus opciones. ${obtenerMensajeErrorMenu(error)}`,
        );
        focoReintentarOpcionesRef.current = true;
        return;
      }
    }

    if (fotoASubir) {
      try {
        const guardada = await servicio.subirFoto(actual.id, fotoASubir);
        actual = { ...actual, fotoUrl: guardada.fotoUrl };
        setFotoPendiente(null);
        setErrorFoto(null);
      } catch (error: unknown) {
        setProductoGuardado(actual);
        setErrorFoto(
          `Guardamos el ${etiquetaEntidad}, pero no la foto. ${obtenerMensajeErrorMenu(error)}`,
        );
        focoReintentarFotoRef.current = true;
        return;
      }
    }

    onGuardado(actual, modo === 'crear');
  };

  const reintentarOpciones = async () => {
    if (!productoGuardado || gruposPendientesIds === null || guardandoRef.current) {
      return;
    }
    guardandoRef.current = true;
    setGuardando(true);
    setErrorGuardarGrupos(null);
    try {
      await completarPasosPendientes(
        productoGuardado,
        gruposPendientesIds,
        fotoPendiente,
      );
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const reintentarFoto = async () => {
    if (
      !productoGuardado ||
      !fotoPendiente ||
      gruposPendientesIds !== null ||
      guardandoRef.current
    ) {
      return;
    }
    guardandoRef.current = true;
    setGuardando(true);
    setErrorFoto(null);
    try {
      await completarPasosPendientes(productoGuardado, null, fotoPendiente);
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (guardandoRef.current || procesandoFoto) return;

    // Una vez guardado el producto, nunca vuelve a crear ni editar.
    if (productoGuardado) {
      if (gruposPendientesIds !== null) {
        await reintentarOpciones();
      } else if (fotoPendiente) {
        await reintentarFoto();
      }
      return;
    }

    const nuevosErrores: ErroresFormulario = {};
    const orden: CampoFoco[] = esCombo
      ? ['categoriaId', 'nombre', 'descripcionContenido', 'precio']
      : ['categoriaId', 'nombre', 'precio'];
    let primerFoco: CampoFoco | null = null;
    for (const campo of orden) {
      const msg = validarCampo(campo);
      if (msg) {
        if (campo === 'categoriaId') nuevosErrores.categoriaId = msg;
        else if (campo === 'nombre') nuevosErrores.nombre = msg;
        else if (campo === 'descripcionContenido') {
          nuevosErrores.descripcionContenido = msg;
        } else if (campo === 'precio') nuevosErrores.precio = msg;
        if (!primerFoco) primerFoco = campo;
      }
    }

    if (esCombo && modoVigencia === 'restringida') {
      const d = vigenciaDesde.trim();
      const h = vigenciaHasta.trim();
      const badDesde = Boolean(vigenciaDesdeRef.current?.validity?.badInput);
      const badHasta = Boolean(vigenciaHastaRef.current?.validity?.badInput);

      if (badDesde) {
        nuevosErrores.vigenciaDesde = 'Completa la fecha o bórrala.';
        if (!primerFoco) primerFoco = 'vigenciaDesde';
      } else if (d && !fechaVigenciaEnRango(d)) {
        nuevosErrores.vigenciaDesde = 'Revisa el año de la fecha.';
        if (!primerFoco) primerFoco = 'vigenciaDesde';
      }

      if (badHasta) {
        nuevosErrores.vigenciaHasta = 'Completa la fecha o bórrala.';
        if (!primerFoco) primerFoco = 'vigenciaHasta';
      } else if (h && !fechaVigenciaEnRango(h)) {
        nuevosErrores.vigenciaHasta = 'Revisa el año de la fecha.';
        if (!primerFoco) primerFoco = 'vigenciaHasta';
      }

      if (!badDesde && !badHasta && !nuevosErrores.vigenciaDesde && !nuevosErrores.vigenciaHasta) {
        if (!d && !h && vigenciaDias.length === 0) {
          nuevosErrores.vigencia = 'Elige al menos una fecha o un día.';
          if (!primerFoco) primerFoco = 'vigenciaDesde';
        } else if (d && h && h < d) {
          nuevosErrores.vigenciaHasta =
            'La fecha de término no puede ser anterior a la de inicio.';
          if (!primerFoco) primerFoco = 'vigenciaHasta';
        }
      }
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      setErrorGeneral(null);
      if (primerFoco) enfocar(primerFoco);
      return;
    }

    const precioClp = leerPrecioClp(precioTexto);
    if (precioClp === null) {
      setErrores({ precio: 'Ingresa un precio en pesos enteros desde 0.' });
      enfocar('precio');
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);
    setErrores({});
    setErrorGeneral(null);
    setErrorGuardarGrupos(null);

    const payload = {
      categoriaId,
      tipo: tipoEfectivo,
      nombre: nombre.trim(),
      precioClp,
      visible,
      descripcion: descripcion.trim() ? descripcion.trim() : null,
      descripcionContenido: esCombo
        ? descripcionContenido.trim()
        : (productoInicial?.descripcionContenido ?? null),
      vigencia: esCombo
        ? modoVigencia === 'siempre'
          ? null
          : construirVigencia({
              desde: vigenciaDesde,
              hasta: vigenciaHasta,
              diasSemana: vigenciaDias,
            })
        : (productoInicial?.vigencia ?? null),
    };

    const debeGuardarGrupos =
      gruposCargadosOk &&
      !mismasListasIds(gruposInicialesIds, gruposSeleccionadosIds);
    const gruposAGuardar = debeGuardarGrupos
      ? [...gruposSeleccionadosIds]
      : null;

    try {
      const guardado =
        modo === 'crear'
          ? await servicio.crearProducto(payload)
          : await servicio.editarProducto(productoInicial!.id, payload);

      setProductoGuardado(guardado);
      await completarPasosPendientes(guardado, gruposAGuardar, fotoPendiente);
    } catch (error: unknown) {
      setErrorGeneral(obtenerMensajeErrorMenu(error));
      campoPorEnfocarRef.current = 'nombre';
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const bloqueadoPorGuardado = guardando || Boolean(productoGuardado);

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-texto">
          {modo === 'crear'
            ? esCombo
              ? 'Agregar combo'
              : 'Agregar producto'
            : `Editar ${productoInicial?.nombre ?? etiquetaEntidad}`}
        </h1>
        <p className="text-sm text-texto-secundario">
          {esCombo
            ? 'Define qué incluye el combo, su precio y cuándo se ofrece.'
            : 'El precio se guarda en pesos enteros. La foto se reduce antes de subir.'}
        </p>
      </div>

      <div aria-live="polite" className="sr-only">
        {anuncioOrden}
      </div>

      <Tarjeta as="section" vidrio className="p-4 sm:p-6">
        {errorGeneral ? (
          <div
            role="alert"
            className="mb-5 rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
          >
            {errorGeneral}
          </div>
        ) : null}

        <form ref={formularioRef} onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-6">
          <fieldset className="border-0 p-0">
            <legend className="text-base font-semibold text-texto mb-4">
              {esCombo ? 'Datos del combo' : 'Datos del producto'}
            </legend>
            <div className="space-y-4">
              <div className="block space-y-1">
                <label htmlFor={idCategoria} className="block text-sm font-medium text-texto">
                  Categoría
                </label>
                <select
                  ref={categoriaRef}
                  id={idCategoria}
                  name="categoriaId"
                  value={categoriaId}
                  onChange={(e) => {
                    setCategoriaId(e.target.value);
                    if (errores.categoriaId) {
                      setErrores((prev) => {
                        const copia = { ...prev };
                        delete copia.categoriaId;
                        return copia;
                      });
                    }
                  }}
                  onBlur={() => validarAlSalir('categoriaId')}
                  disabled={bloqueadoPorGuardado}
                  aria-invalid={errores.categoriaId ? true : undefined}
                  aria-describedby={errores.categoriaId ? idErrorCategoria : undefined}
                  className="w-full min-h-12 h-12 rounded-control border border-borde-fuerte bg-superficie px-3 text-sm text-texto outline-none focus:ring-2 focus:ring-marca disabled:opacity-50"
                  required
                >
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
                {errores.categoriaId ? (
                  <p id={idErrorCategoria} role="alert" className="text-xs text-error">
                    {errores.categoriaId}
                  </p>
                ) : null}
              </div>

              <CampoTexto
                ref={nombreRef}
                etiqueta="Nombre"
                name="nombre"
                tamano="md"
                value={nombre}
                error={errores.nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  if (errores.nombre) {
                    setErrores((prev) => {
                      const copia = { ...prev };
                      delete copia.nombre;
                      return copia;
                    });
                  }
                }}
                onBlur={() => validarAlSalir('nombre')}
                disabled={bloqueadoPorGuardado}
                required
              />

              {esCombo ? (
                <div className="block space-y-1">
                  <label htmlFor={idContenido} className="block text-sm font-medium text-texto">
                    Qué trae
                  </label>
                  <textarea
                    ref={contenidoRef}
                    id={idContenido}
                    name="descripcionContenido"
                    rows={3}
                    placeholder="Ej.: 2 completos italianos + bebida de 1,5 L"
                    value={descripcionContenido}
                    onChange={(e) => {
                      setDescripcionContenido(e.target.value);
                      if (errores.descripcionContenido) {
                        setErrores((prev) => {
                          const copia = { ...prev };
                          delete copia.descripcionContenido;
                          return copia;
                        });
                      }
                    }}
                    onBlur={() => validarAlSalir('descripcionContenido')}
                    disabled={bloqueadoPorGuardado}
                    aria-invalid={errores.descripcionContenido ? true : undefined}
                    aria-describedby={errores.descripcionContenido ? idErrorContenido : undefined}
                    className={`w-full rounded-control border bg-superficie px-3 py-2.5 text-sm text-texto placeholder:text-texto-tenue outline-none focus:ring-2 disabled:opacity-50 ${
                      errores.descripcionContenido
                        ? 'border-error focus:ring-error'
                        : 'border-borde-fuerte focus:ring-marca'
                    }`}
                    required
                  />
                  {errores.descripcionContenido ? (
                    <p id={idErrorContenido} role="alert" className="text-xs text-error">
                      {errores.descripcionContenido}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="block space-y-1">
                <label htmlFor={idDescripcion} className="block text-sm font-medium text-texto">
                  Descripción (opcional)
                </label>
                <textarea
                  id={idDescripcion}
                  name="descripcion"
                  rows={3}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  disabled={bloqueadoPorGuardado}
                  className="w-full rounded-control border border-borde-fuerte bg-superficie px-3 py-2.5 text-sm text-texto placeholder:text-texto-tenue outline-none focus:ring-2 focus:ring-marca disabled:opacity-50"
                />
              </div>

              <CampoPrecio
                ref={precioRef}
                etiqueta="Precio"
                name="precio"
                valor={precioTexto}
                error={errores.precio}
                onCambiarValor={setPrecioTexto}
                onCambiarError={(mensaje) => {
                  setErrores((prev) => {
                    if (!mensaje && !prev.precio) return prev;
                    const copia = { ...prev };
                    if (mensaje) copia.precio = mensaje;
                    else delete copia.precio;
                    return copia;
                  });
                }}
                onBlur={() => validarAlSalir('precio')}
                disabled={bloqueadoPorGuardado}
                required
              />

              {esCombo ? (
                <CamposVigencia
                  modo={modoVigencia}
                  desde={vigenciaDesde}
                  hasta={vigenciaHasta}
                  diasSemana={vigenciaDias}
                  error={errores.vigencia}
                  errorDesde={errores.vigenciaDesde}
                  errorHasta={errores.vigenciaHasta}
                  disabled={bloqueadoPorGuardado}
                  desdeRef={vigenciaDesdeRef}
                  hastaRef={vigenciaHastaRef}
                  onCambiarModo={(nuevoModo) => {
                    setModoVigencia(nuevoModo);
                    if (
                      errores.vigencia ||
                      errores.vigenciaDesde ||
                      errores.vigenciaHasta
                    ) {
                      setErrores((prev) => {
                        const copia = { ...prev };
                        delete copia.vigencia;
                        delete copia.vigenciaDesde;
                        delete copia.vigenciaHasta;
                        return copia;
                      });
                    }
                  }}
                  onCambiarDesde={(valor) => {
                    setVigenciaDesde(valor);
                    setErrores((prev) => {
                      if (!prev.vigencia && !prev.vigenciaDesde && !prev.vigenciaHasta) {
                        return prev;
                      }
                      const copia = { ...prev };
                      delete copia.vigencia;
                      delete copia.vigenciaDesde;
                      delete copia.vigenciaHasta;
                      return copia;
                    });
                  }}
                  onCambiarHasta={(valor) => {
                    setVigenciaHasta(valor);
                    setErrores((prev) => {
                      if (!prev.vigencia && !prev.vigenciaHasta) {
                        return prev;
                      }
                      const copia = { ...prev };
                      delete copia.vigencia;
                      delete copia.vigenciaHasta;
                      return copia;
                    });
                  }}
                  onBlurDesde={() => {
                    if (!vigenciaDesdeRef.current?.validity?.badInput) {
                      setErrores((prev) => {
                        if (
                          prev.vigenciaDesde === 'Completa la fecha o bórrala.'
                        ) {
                          const copia = { ...prev };
                          delete copia.vigenciaDesde;
                          return copia;
                        }
                        return prev;
                      });
                    }
                  }}
                  onBlurHasta={() => {
                    if (!vigenciaHastaRef.current?.validity?.badInput) {
                      setErrores((prev) => {
                        if (
                          prev.vigenciaHasta === 'Completa la fecha o bórrala.'
                        ) {
                          const copia = { ...prev };
                          delete copia.vigenciaHasta;
                          return copia;
                        }
                        return prev;
                      });
                    }
                  }}
                  onAlternarDia={(dia, marcado) => {
                    setVigenciaDias((prev) => {
                      if (marcado) {
                        return normalizarDiasSemana([...prev, dia]);
                      }
                      return prev.filter((item) => item !== dia);
                    });
                    if (errores.vigencia) {
                      setErrores((prev) => {
                        const copia = { ...prev };
                        delete copia.vigencia;
                        return copia;
                      });
                    }
                  }}
                />
              ) : null}

              <Casilla
                etiqueta="Mostrar en la carta"
                checked={visible}
                onChange={(e) => setVisible(e.target.checked)}
                disabled={bloqueadoPorGuardado}
              />
            </div>
          </fieldset>

          <div className="border-t border-borde pt-6">
            <fieldset className="border-0 p-0">
              <legend className="text-base font-semibold text-texto mb-4">Opciones</legend>
              <div className="space-y-4">
                {cargandoGrupos ? (
                  <p role="status" className="text-sm text-texto-secundario">
                    Cargando grupos de opciones…
                  </p>
                ) : errorCargaGrupos ? (
                  <div className="space-y-3">
                    <div
                      role="alert"
                      className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
                    >
                      {errorCargaGrupos}
                    </div>
                    <Boton
                      variante="secundario"
                      tamano="sm"
                      disabled={guardando}
                      onClick={() => void cargarGrupos()}
                    >
                      Reintentar
                    </Boton>
                  </div>
                ) : gruposDisponibles.length === 0 ? (
                  <p className="text-sm text-texto-secundario">
                    Todavía no tienes grupos de opciones. Créalos en la pestaña Opciones.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {gruposSeleccionadosOrdenados.length > 0 ? (
                      <ul
                        className="space-y-2"
                        aria-label="Grupos de opciones seleccionados"
                      >
                        {gruposSeleccionadosOrdenados.map((grupo, indice) => {
                          const arrastrando =
                            ordenGruposSeleccionados.arrastrandoId === grupo.id;
                          return (
                            <li
                              key={grupo.id}
                              data-grupo-id={grupo.id}
                              ref={ordenGruposSeleccionados.registrarFila(grupo.id)}
                              className={`flex items-center gap-2 rounded-control border border-marca bg-marca-suave p-1 ${
                                arrastrando ? 'opacity-80 shadow-panel' : ''
                              }`}
                            >
                              <button
                                ref={ordenGruposSeleccionados.registrarBoton(grupo.id)}
                                type="button"
                                disabled={bloqueadoPorGuardado}
                                aria-label={`Mover ${grupo.nombre}, posición ${indice + 1} de ${gruposSeleccionadosOrdenados.length}. Usa flechas arriba y abajo.`}
                                className="min-h-12 min-w-12 shrink-0 grid place-items-center rounded-control text-texto-secundario hover:text-texto touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-50"
                                {...ordenGruposSeleccionados.obtenerPropsAgarre(indice)}
                              >
                                <GripVertical aria-hidden="true" className="size-5" />
                              </button>
                              <div className="flex-1 min-w-0">
                                <Casilla
                                  etiqueta={grupo.nombre}
                                  descripcion={describirReglaSeleccion(
                                    grupo.minSeleccion,
                                    grupo.maxSeleccion,
                                  )}
                                  checked
                                  disabled={bloqueadoPorGuardado}
                                  onChange={(e) =>
                                    alternarGrupoSeleccionado(grupo.id, e.target.checked)
                                  }
                                />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}

                    {gruposNoSeleccionados.length > 0 ? (
                      <ul className="space-y-2" aria-label="Otros grupos de opciones">
                        {gruposNoSeleccionados.map((grupo) => (
                          <li key={grupo.id} data-grupo-id={grupo.id}>
                            <Casilla
                              etiqueta={grupo.nombre}
                              descripcion={describirReglaSeleccion(
                                grupo.minSeleccion,
                                grupo.maxSeleccion,
                              )}
                              checked={false}
                              disabled={bloqueadoPorGuardado}
                              onChange={(e) =>
                                alternarGrupoSeleccionado(grupo.id, e.target.checked)
                              }
                            />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                )}

                {errorGuardarGrupos ? (
                  <div
                    role="alert"
                    className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
                  >
                    {errorGuardarGrupos}
                  </div>
                ) : null}

                {gruposCargadosOk && gruposSeleccionadosOrdenados.length > 0 ? (
                  <section
                    aria-label="Así lo verá tu cliente"
                    className="rounded-panel border border-borde bg-superficie-sutil p-4 space-y-1.5"
                  >
                    <h3 className="text-sm font-semibold text-texto">
                      Así lo verá tu cliente
                    </h3>
                    {vistaPreviaPrecio === null ? (
                      <p className="text-sm text-texto-secundario">
                        Ingresa el precio para ver un ejemplo.
                      </p>
                    ) : vistaPreviaPrecio.tipo === 'ok' ? (
                      <>
                        <p className="text-sm font-medium text-texto break-words">
                          {vistaPreviaPrecio.textoFormula}
                        </p>
                        <p className="text-xs text-texto-secundario">
                          Es un ejemplo. El precio final se calcula al hacer el pedido.
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-error break-words">
                        {vistaPreviaPrecio.mensaje}
                      </p>
                    )}
                  </section>
                ) : null}
              </div>
            </fieldset>
          </div>

          <div className="border-t border-borde pt-6">
            <fieldset className="border-0 p-0">
              <legend className="text-base font-semibold text-texto mb-4">Foto</legend>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-4">
                  {vistaPreviaFoto ? (
                    <img
                      src={vistaPreviaFoto}
                      alt="Vista previa de la foto"
                      className="size-24 rounded-panel object-cover border border-borde bg-superficie-sutil"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="size-24 rounded-panel border border-borde bg-superficie-sutil grid place-items-center text-texto-secundario"
                    >
                      <Image className="size-7" />
                    </div>
                  )}

                  <div className="space-y-1 flex-1 min-w-[180px]">
                    <label
                      htmlFor={idFoto}
                      className="inline-flex min-h-12 items-center gap-2 rounded-control border border-borde-fuerte bg-superficie px-4 text-sm font-medium text-texto hover:bg-superficie-sutil cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-marca"
                    >
                      <Upload aria-hidden="true" className="size-4 shrink-0" />
                      <span>Foto (opcional)</span>
                      <input
                        id={idFoto}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-invalid={errorFoto ? true : undefined}
                        aria-describedby={errorFoto ? idErrorFoto : undefined}
                        onChange={(e) => void manejarSeleccionFoto(e)}
                        disabled={guardando || procesandoFoto}
                        className="sr-only"
                      />
                    </label>
                    <p className="text-xs text-texto-secundario">
                      Formatos jpg, png o webp. Máximo 2 MB.
                    </p>
                  </div>
                </div>

                {procesandoFoto ? (
                  <p role="status" className="text-xs text-texto-secundario">
                    Preparando foto…
                  </p>
                ) : null}

                {errorFoto ? (
                  <div
                    id={idErrorFoto}
                    role="alert"
                    className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
                  >
                    {errorFoto}
                  </div>
                ) : null}
              </div>
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {productoGuardado ? (
              <>
                {gruposPendientesIds !== null ? (
                  <button
                    ref={reintentarOpcionesRef}
                    type="button"
                    disabled={guardando || procesandoFoto}
                    onClick={() => void reintentarOpciones()}
                    className="inline-flex items-center justify-center rounded-control font-medium transition-colors outline-none disabled:opacity-70 disabled:pointer-events-none cursor-pointer boton-resalte bg-marca text-sobre-marca min-h-12 px-4 text-sm gap-2"
                  >
                    {guardando ? 'Guardando…' : 'Reintentar opciones'}
                  </button>
                ) : fotoPendiente ? (
                  <button
                    ref={reintentarFotoRef}
                    type="button"
                    disabled={guardando || procesandoFoto}
                    onClick={() => void reintentarFoto()}
                    className="inline-flex items-center justify-center rounded-control font-medium transition-colors outline-none disabled:opacity-70 disabled:pointer-events-none cursor-pointer boton-resalte bg-marca text-sobre-marca min-h-12 px-4 text-sm gap-2"
                  >
                    {guardando ? 'Subiendo…' : 'Reintentar foto'}
                  </button>
                ) : null}
                <Boton
                  variante="secundario"
                  onClick={() => onGuardado(productoGuardado, modo === 'crear')}
                  disabled={guardando}
                >
                  {esCombo ? 'Volver a combos' : 'Volver a la carta'}
                </Boton>
              </>
            ) : (
              <>
                <Boton type="submit" disabled={guardando || procesandoFoto}>
                  {guardando
                    ? 'Guardando…'
                    : modo === 'crear'
                      ? esCombo
                        ? 'Agregar combo'
                        : 'Agregar producto'
                      : 'Guardar cambios'}
                </Boton>
                <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
                  Cancelar
                </Boton>
              </>
            )}
          </div>
        </form>
      </Tarjeta>
    </div>
  );
}
