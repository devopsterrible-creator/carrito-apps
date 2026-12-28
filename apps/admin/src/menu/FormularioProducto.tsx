import { Image, Upload } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  Boton,
  CampoTexto,
  Casilla,
  Tarjeta,
  analizarPrecioClp,
  calcularCursorPrecio,
  formatearPrecioClp,
  leerPrecioClp,
} from '@carrito/ui';
import { procesarFotoParaSubir } from './foto';
import {
  obtenerMensajeErrorMenu,
  type Categoria,
  type Producto,
  type ServicioMenu,
} from './tipos';

type CampoFoco = 'categoriaId' | 'nombre' | 'precio';

interface ErroresFormulario {
  categoriaId?: string;
  nombre?: string;
  precio?: string;
}

export interface FormularioProductoProps {
  modo: 'crear' | 'editar';
  categorias: Categoria[];
  categoriaInicialId?: string;
  productoInicial?: Producto;
  servicio: ServicioMenu;
  onGuardado: (producto: Producto, esNuevo: boolean) => void;
  onCancelar: () => void;
}

export function FormularioProducto({
  modo,
  categorias,
  categoriaInicialId,
  productoInicial,
  servicio,
  onGuardado,
  onCancelar,
}: FormularioProductoProps) {
  const idCategoria = useId();
  const idErrorCategoria = useId();
  const idDescripcion = useId();
  const idFoto = useId();
  const idErrorFoto = useId();

  const [categoriaId, setCategoriaId] = useState(
    productoInicial?.categoriaId ?? categoriaInicialId ?? categorias[0]?.id ?? '',
  );
  const [nombre, setNombre] = useState(productoInicial?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(productoInicial?.descripcion ?? '');
  const [precioTexto, setPrecioTexto] = useState(
    productoInicial ? formatearPrecioClp(productoInicial.precioClp) : '',
  );
  const [cursorTick, setCursorTick] = useState(0);
  const [visible, setVisible] = useState(productoInicial?.visible ?? true);
  const [vistaPreviaFoto, setVistaPreviaFoto] = useState<string | null>(
    productoInicial?.fotoUrl ?? null,
  );
  const [fotoPendiente, setFotoPendiente] = useState<Blob | null>(null);
  const [errorFoto, setErrorFoto] = useState<string | null>(null);
  const [procesandoFoto, setProcesandoFoto] = useState(false);

  const [productoGuardado, setProductoGuardado] = useState<Producto | null>(null);
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardandoRef = useRef(false);
  const campoPorEnfocarRef = useRef<CampoFoco | null>(null);
  const focoReintentarFotoRef = useRef(false);
  const cursorPendienteRef = useRef<number | null>(null);
  const categoriaRef = useRef<HTMLSelectElement | null>(null);
  const nombreRef = useRef<HTMLInputElement | null>(null);
  const precioRef = useRef<HTMLInputElement | null>(null);
  const reintentarFotoRef = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => {
    if (cursorPendienteRef.current !== null && precioRef.current) {
      const pos = cursorPendienteRef.current;
      cursorPendienteRef.current = null;
      precioRef.current.setSelectionRange?.(pos, pos);
    }
  }, [precioTexto, cursorTick]);

  useEffect(() => {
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

  const enfocar = (campo: CampoFoco) => {
    if (campo === 'categoriaId') categoriaRef.current?.focus();
    else if (campo === 'nombre') nombreRef.current?.focus();
    else if (campo === 'precio') precioRef.current?.focus();
  };

  const validarCampo = (campo: CampoFoco): string | undefined => {
    if (campo === 'categoriaId') {
      return categoriaId ? undefined : 'Elige una categoría.';
    }
    if (campo === 'nombre') {
      return nombre.trim() ? undefined : 'Ingresa el nombre del producto.';
    }
    if (campo === 'precio') {
      const valor = leerPrecioClp(precioTexto);
      if (valor === null) {
        return 'Ingresa un precio en pesos enteros desde 0.';
      }
    }
    return undefined;
  };

  const validarAlSalir = (campo: CampoFoco) => {
    const mensaje = validarCampo(campo);
    setErrores((prev) => {
      if (!mensaje && !prev[campo]) return prev;
      const copia = { ...prev };
      if (mensaje) copia[campo] = mensaje;
      else delete copia[campo];
      return copia;
    });
  };

  const manejarCambioPrecio = (evento: ChangeEvent<HTMLInputElement>) => {
    const valorAntes = evento.target.value;
    const cursorAntes = evento.target.selectionStart ?? valorAntes.length;
    const analisis = analizarPrecioClp(valorAntes);

    if (!analisis.ok) {
      if (analisis.motivo === 'decimales') {
        setErrores((prev) => ({
          ...prev,
          precio: 'Ingresa el precio en pesos, sin decimales.',
        }));
      } else if (analisis.motivo === 'maximo') {
        setErrores((prev) => ({
          ...prev,
          precio: 'El precio máximo es $99.999.999.',
        }));
      }
      const pos = calcularCursorPrecio(valorAntes, cursorAntes, precioTexto);
      cursorPendienteRef.current = pos;
      setCursorTick((n) => n + 1);
      return;
    }

    const valorDespues = analisis.valor === null ? '' : formatearPrecioClp(analisis.valor);
    cursorPendienteRef.current = valorDespues
      ? calcularCursorPrecio(valorAntes, cursorAntes, valorDespues)
      : null;
    setPrecioTexto(valorDespues);
    setCursorTick((n) => n + 1);

    if (errores.precio) {
      setErrores((prev) => {
        const copia = { ...prev };
        delete copia.precio;
        return copia;
      });
    }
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

  const subirFotoDeProducto = async (producto: Producto, blob: Blob) => {
    try {
      const guardada = await servicio.subirFoto(producto.id, blob);
      setFotoPendiente(null);
      onGuardado({ ...producto, fotoUrl: guardada.fotoUrl }, modo === 'crear');
    } catch (error: unknown) {
      setProductoGuardado(producto);
      setErrorFoto(
        `Guardamos el producto, pero no la foto. ${obtenerMensajeErrorMenu(error)}`,
      );
      focoReintentarFotoRef.current = true;
    }
  };

  const reintentarFoto = async () => {
    if (!productoGuardado || !fotoPendiente || guardandoRef.current) return;
    guardandoRef.current = true;
    setGuardando(true);
    setErrorFoto(null);
    try {
      await subirFotoDeProducto(productoGuardado, fotoPendiente);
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
      if (fotoPendiente) {
        await reintentarFoto();
      }
      return;
    }

    const nuevosErrores: ErroresFormulario = {};
    const orden: CampoFoco[] = ['categoriaId', 'nombre', 'precio'];
    for (const campo of orden) {
      const msg = validarCampo(campo);
      if (msg) nuevosErrores[campo] = msg;
    }
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      setErrorGeneral(null);
      const primero = orden.find((c) => Boolean(nuevosErrores[c]));
      if (primero) enfocar(primero);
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

    const payload = {
      categoriaId,
      tipo: productoInicial?.tipo ?? 'producto',
      nombre: nombre.trim(),
      precioClp,
      visible,
      descripcion: descripcion.trim() ? descripcion.trim() : null,
      descripcionContenido: productoInicial?.descripcionContenido ?? null,
      vigencia: productoInicial?.vigencia ?? null,
    };

    try {
      const guardado =
        modo === 'crear'
          ? await servicio.crearProducto(payload)
          : await servicio.editarProducto(productoInicial!.id, payload);

      if (fotoPendiente) {
        await subirFotoDeProducto(guardado, fotoPendiente);
      } else {
        onGuardado(guardado, modo === 'crear');
      }
    } catch (error: unknown) {
      setErrorGeneral(obtenerMensajeErrorMenu(error));
      campoPorEnfocarRef.current = 'nombre';
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-texto">
          {modo === 'crear'
            ? 'Agregar producto'
            : `Editar ${productoInicial?.nombre ?? 'producto'}`}
        </h1>
        <p className="text-sm text-texto-secundario">
          El precio se guarda en pesos enteros. La foto se reduce antes de subir.
        </p>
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

        <form onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-6">
          <fieldset className="border-0 p-0">
            <legend className="text-base font-semibold text-texto mb-4">Datos del producto</legend>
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
                  disabled={guardando || Boolean(productoGuardado)}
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
                disabled={guardando || Boolean(productoGuardado)}
                required
              />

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
                  disabled={guardando || Boolean(productoGuardado)}
                  className="w-full rounded-control border border-borde-fuerte bg-superficie px-3 py-2.5 text-sm text-texto placeholder:text-texto-tenue outline-none focus:ring-2 focus:ring-marca disabled:opacity-50"
                />
              </div>

              <CampoTexto
                ref={precioRef}
                etiqueta="Precio"
                name="precio"
                type="text"
                inputMode="numeric"
                placeholder="Ej.: $6.700"
                tamano="md"
                value={precioTexto}
                error={errores.precio}
                onChange={manejarCambioPrecio}
                onBlur={() => validarAlSalir('precio')}
                disabled={guardando || Boolean(productoGuardado)}
                required
              />

              <Casilla
                etiqueta="Mostrar en la carta"
                checked={visible}
                onChange={(e) => setVisible(e.target.checked)}
                disabled={guardando || Boolean(productoGuardado)}
              />
            </div>
          </fieldset>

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
                {fotoPendiente ? (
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
                  Volver a la carta
                </Boton>
              </>
            ) : (
              <>
                <Boton type="submit" disabled={guardando || procesandoFoto}>
                  {guardando
                    ? 'Guardando…'
                    : modo === 'crear'
                      ? 'Agregar producto'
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
