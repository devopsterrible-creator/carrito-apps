import { GripVertical, Plus, Trash2, Undo2 } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  Boton,
  CampoPrecio,
  CampoTexto,
  Tarjeta,
  formatearPrecioClp,
  leerPrecioClp,
} from '@carrito/ui';
import { describirReglaSeleccion } from './opciones';
import {
  obtenerMensajeErrorMenu,
  type CambioOpcion,
  type GrupoOpciones,
  type ServicioMenu,
} from './tipos';
import { useOrdenPuntero } from './useOrdenPuntero';

interface FilaOpcion {
  clave: string;
  id: string | null;
  nombre: string;
  precioTexto: string;
  errorNombre?: string;
  errorPrecio?: string;
}

interface OpcionQuitada {
  fila: FilaOpcion;
}

interface ErroresGrupo {
  nombre?: string;
  min?: string;
  max?: string;
  opciones?: string;
}

type ObjetivoFoco =
  | { tipo: 'nombreGrupo' }
  | { tipo: 'min' }
  | { tipo: 'max' }
  | { tipo: 'nombreOpcion'; clave: string }
  | { tipo: 'precioOpcion'; clave: string }
  | { tipo: 'agregarOpcion' };

function normalizarNombreOpcion(texto: string): string {
  return texto.trim().replace(/\s+/g, ' ').toLowerCase();
}

function leerEnteroNoNegativo(texto: string): number | null {
  const limpio = texto.trim();
  if (!/^\d+$/.test(limpio)) return null;
  const n = Number.parseInt(limpio, 10);
  return Number.isSafeInteger(n) ? n : null;
}

export interface FormularioGrupoOpcionesProps {
  modo: 'crear' | 'editar';
  grupoInicial?: GrupoOpciones;
  servicio: ServicioMenu;
  onGuardado: (grupo: GrupoOpciones, esNuevo: boolean) => void;
  onCancelar: () => void;
}

export function FormularioGrupoOpciones({
  modo,
  grupoInicial,
  servicio,
  onGuardado,
  onCancelar,
}: FormularioGrupoOpcionesProps) {
  const seqClaveRef = useRef(0);
  const ordenInicialPorClaveRef = useRef<Map<string, number>>(
    new Map((grupoInicial?.opciones ?? []).map((op, idx) => [op.id, idx])),
  );
  const crearClave = () => {
    seqClaveRef.current += 1;
    return `fila-op-${seqClaveRef.current}`;
  };

  const [nombre, setNombre] = useState(grupoInicial?.nombre ?? '');
  const [minTexto, setMinTexto] = useState(
    String(grupoInicial?.minSeleccion ?? 0),
  );
  const [maxTexto, setMaxTexto] = useState(
    String(grupoInicial?.maxSeleccion ?? 1),
  );
  const [filas, setFilas] = useState<FilaOpcion[]>(() => {
    if (grupoInicial && grupoInicial.opciones.length > 0) {
      return grupoInicial.opciones.map((op) => ({
        clave: op.id,
        id: op.id,
        nombre: op.nombre,
        precioTexto: op.precioExtraClp > 0 ? formatearPrecioClp(op.precioExtraClp) : '',
      }));
    }
    return [{ clave: 'fila-op-inicial', id: null, nombre: '', precioTexto: '' }];
  });
  const [quitadasGuardadas, setQuitadasGuardadas] = useState<OpcionQuitada[]>([]);
  const [errores, setErrores] = useState<ErroresGrupo>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [anuncioOrden, setAnuncioOrden] = useState('');
  const [guardando, setGuardando] = useState(false);

  const guardandoRef = useRef(false);
  const focoPendienteRef = useRef<ObjetivoFoco | null>(null);
  const nombreGrupoRef = useRef<HTMLInputElement | null>(null);
  const minRef = useRef<HTMLInputElement | null>(null);
  const maxRef = useRef<HTMLInputElement | null>(null);
  const agregarBtnRef = useRef<HTMLButtonElement | null>(null);
  const nombresOpcionesRef = useRef<Map<string, HTMLInputElement>>(new Map());
  const preciosOpcionesRef = useRef<Map<string, HTMLInputElement>>(new Map());

  const aplicarFoco = (objetivo: ObjetivoFoco) => {
    if (objetivo.tipo === 'nombreGrupo') nombreGrupoRef.current?.focus();
    else if (objetivo.tipo === 'min') minRef.current?.focus();
    else if (objetivo.tipo === 'max') maxRef.current?.focus();
    else if (objetivo.tipo === 'agregarOpcion') agregarBtnRef.current?.focus();
    else if (objetivo.tipo === 'nombreOpcion') {
      nombresOpcionesRef.current.get(objetivo.clave)?.focus();
    } else if (objetivo.tipo === 'precioOpcion') {
      preciosOpcionesRef.current.get(objetivo.clave)?.focus();
    }
  };

  useEffect(() => {
    if (!guardando && focoPendienteRef.current) {
      const objetivo = focoPendienteRef.current;
      focoPendienteRef.current = null;
      aplicarFoco(objetivo);
    }
  }, [filas, guardando]);

  const itemsOrdenables = useMemo(
    () =>
      filas.map((fila, idx) => ({
        id: fila.clave,
        nombre: fila.nombre.trim() || `Opción ${idx + 1}`,
      })),
    [filas],
  );

  const ordenOpciones = useOrdenPuntero({
    items: itemsOrdenables,
    onReordenarLocal: (nuevosItems) => {
      setFilas((prev) => {
        const mapa = new Map(prev.map((fila) => [fila.clave, fila]));
        return nuevosItems
          .map((item) => mapa.get(item.id))
          .filter((fila): fila is FilaOpcion => Boolean(fila));
      });
    },
    onConfirmarOrden: () => {
      // El orden se confirma al guardar el grupo completo.
    },
    onAnunciar: setAnuncioOrden,
  });

  const minValor = leerEnteroNoNegativo(minTexto);
  const maxValor = leerEnteroNoNegativo(maxTexto);
  const textoRegla =
    minValor !== null && maxValor !== null && maxValor >= 1 && minValor <= maxValor
      ? describirReglaSeleccion(minValor, maxValor)
      : 'Revisa los valores de mínimo y máximo.';

  const actualizarFila = (clave: string, cambios: Partial<FilaOpcion>) => {
    setFilas((prev) =>
      prev.map((fila) => (fila.clave === clave ? { ...fila, ...cambios } : fila)),
    );
  };

  const agregarOpcion = () => {
    const clave = crearClave();
    setFilas((prev) => [
      ...prev,
      { clave, id: null, nombre: '', precioTexto: '' },
    ]);
    setErrores((prev) => {
      if (!prev.opciones && !prev.max) return prev;
      const copia = { ...prev };
      delete copia.opciones;
      delete copia.max;
      return copia;
    });
    focoPendienteRef.current = { tipo: 'nombreOpcion', clave };
  };

  const quitarOpcion = (indice: number) => {
    const fila = filas[indice];
    if (!fila) return;

    const siguientes = filas.filter((item) => item.clave !== fila.clave);
    setFilas(siguientes);

    if (fila.id !== null) {
      setQuitadasGuardadas((prev) =>
        prev.some((item) => item.fila.clave === fila.clave)
          ? prev
          : [...prev, { fila }],
      );
    }

    if (siguientes[indice]) {
      focoPendienteRef.current = {
        tipo: 'nombreOpcion',
        clave: siguientes[indice].clave,
      };
    } else if (siguientes[indice - 1]) {
      focoPendienteRef.current = {
        tipo: 'nombreOpcion',
        clave: siguientes[indice - 1].clave,
      };
    } else {
      focoPendienteRef.current = { tipo: 'agregarOpcion' };
    }
  };

  const deshacerQuitar = (clave: string) => {
    const registro = quitadasGuardadas.find((item) => item.fila.clave === clave);
    if (!registro) return;

    setQuitadasGuardadas((prev) => prev.filter((item) => item.fila.clave !== clave));
    setFilas((prev) => {
      if (prev.some((item) => item.clave === clave)) return prev;
      const restaurada: FilaOpcion = {
        ...registro.fila,
        errorNombre: undefined,
        errorPrecio: undefined,
      };
      const posObjetivo = ordenInicialPorClaveRef.current.get(clave);
      if (posObjetivo === undefined) {
        return [...prev, restaurada];
      }
      const copia = [...prev];
      const destino = copia.findIndex((item) => {
        const posItem = ordenInicialPorClaveRef.current.get(item.clave);
        return posItem !== undefined && posItem > posObjetivo;
      });
      if (destino === -1) {
        copia.push(restaurada);
      } else {
        copia.splice(destino, 0, restaurada);
      }
      return copia;
    });
    focoPendienteRef.current = { tipo: 'nombreOpcion', clave };
  };

  const validarTodo = (): {
    valido: boolean;
    primerFoco: ObjetivoFoco | null;
    payloadOpciones: CambioOpcion[];
    min: number;
    max: number;
  } => {
    const nuevosErrores: ErroresGrupo = {};
    const erroresFila = new Map<string, { nombre?: string; precio?: string }>();
    let primerFoco: ObjetivoFoco | null = null;

    const fijarFoco = (obj: ObjetivoFoco) => {
      if (!primerFoco) primerFoco = obj;
    };

    if (!nombre.trim()) {
      nuevosErrores.nombre = 'Ingresa el nombre del grupo.';
      fijarFoco({ tipo: 'nombreGrupo' });
    }

    const min = leerEnteroNoNegativo(minTexto);
    const max = leerEnteroNoNegativo(maxTexto);

    if (min === null) {
      nuevosErrores.min = 'Ingresa un número entero desde 0.';
      fijarFoco({ tipo: 'min' });
    }
    if (max === null || max < 1) {
      nuevosErrores.max = 'Ingresa un número entero desde 1.';
      fijarFoco({ tipo: 'max' });
    } else if (min !== null && min > max) {
      nuevosErrores.min = 'El mínimo no puede ser mayor que el máximo.';
      fijarFoco({ tipo: 'min' });
    }

    if (filas.length === 0) {
      nuevosErrores.opciones = 'Agrega al menos una opción.';
      fijarFoco({ tipo: 'agregarOpcion' });
    } else if (max !== null && max > filas.length) {
      nuevosErrores.max = 'El máximo no puede ser mayor que la cantidad de opciones.';
      fijarFoco({ tipo: 'max' });
    }

    const nombresVistos = new Map<string, string>();
    const payloadOpciones: CambioOpcion[] = [];

    for (const fila of filas) {
      const err: { nombre?: string; precio?: string } = {};
      const limpio = fila.nombre.trim();
      const normalizado = normalizarNombreOpcion(fila.nombre);

      if (!limpio) {
        err.nombre = 'Ingresa el nombre de la opción.';
        fijarFoco({ tipo: 'nombreOpcion', clave: fila.clave });
      } else if (nombresVistos.has(normalizado)) {
        err.nombre = 'Este nombre está repetido en el grupo.';
        fijarFoco({ tipo: 'nombreOpcion', clave: fila.clave });
      } else {
        nombresVistos.set(normalizado, fila.clave);
      }

      let precioExtraClp = 0;
      if (fila.precioTexto.trim()) {
        const leido = leerPrecioClp(fila.precioTexto);
        if (leido === null) {
          err.precio = 'Ingresa un precio en pesos enteros desde 0.';
          fijarFoco({ tipo: 'precioOpcion', clave: fila.clave });
        } else {
          precioExtraClp = leido;
        }
      }

      if (err.nombre || err.precio) {
        erroresFila.set(fila.clave, err);
      }

      payloadOpciones.push({
        id: fila.id,
        nombre: limpio,
        precioExtraClp,
      });
    }

    setErrores(nuevosErrores);
    setFilas((prev) =>
      prev.map((fila) => {
        const e = erroresFila.get(fila.clave);
        return {
          ...fila,
          errorNombre: e?.nombre,
          errorPrecio: e?.precio,
        };
      }),
    );

    const hayErrores =
      Object.keys(nuevosErrores).length > 0 || erroresFila.size > 0;

    return {
      valido: !hayErrores && min !== null && max !== null,
      primerFoco,
      payloadOpciones,
      min: min ?? 0,
      max: max ?? 1,
    };
  };

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (guardandoRef.current) return;

    const resultado = validarTodo();
    if (!resultado.valido) {
      setErrorGeneral(null);
      if (resultado.primerFoco) {
        aplicarFoco(resultado.primerFoco);
      }
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);
    setErrorGeneral(null);

    const payload = {
      nombre: nombre.trim(),
      minSeleccion: resultado.min,
      maxSeleccion: resultado.max,
      opciones: resultado.payloadOpciones,
    };

    try {
      const guardado =
        modo === 'crear'
          ? await servicio.crearGrupo(payload)
          : await servicio.editarGrupo(grupoInicial!.id, payload);
      setQuitadasGuardadas([]);
      onGuardado(guardado, modo === 'crear');
    } catch (error: unknown) {
      setErrorGeneral(obtenerMensajeErrorMenu(error));
      focoPendienteRef.current = { tipo: 'nombreGrupo' };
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
            ? 'Agregar grupo de opciones'
            : `Editar ${grupoInicial?.nombre ?? 'grupo'}`}
        </h1>
        <p className="text-sm text-texto-secundario">
          Define cuántas opciones puede elegir tu cliente y sus precios extra.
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

        <form onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-6">
          <fieldset className="border-0 p-0">
            <legend className="text-base font-semibold text-texto mb-4">
              Datos del grupo
            </legend>
            <div className="space-y-4">
              <CampoTexto
                ref={nombreGrupoRef}
                etiqueta="Nombre del grupo"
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
                onBlur={() => {
                  if (!nombre.trim()) {
                    setErrores((prev) => ({
                      ...prev,
                      nombre: 'Ingresa el nombre del grupo.',
                    }));
                  }
                }}
                disabled={guardando}
                required
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <CampoTexto
                  ref={minRef}
                  etiqueta="Mínimo a elegir"
                  name="minSeleccion"
                  type="text"
                  inputMode="numeric"
                  tamano="md"
                  value={minTexto}
                  error={errores.min}
                  onChange={(e) => {
                    setMinTexto(e.target.value);
                    if (errores.min) {
                      setErrores((prev) => {
                        const copia = { ...prev };
                        delete copia.min;
                        return copia;
                      });
                    }
                  }}
                  disabled={guardando}
                  required
                />

                <CampoTexto
                  ref={maxRef}
                  etiqueta="Máximo a elegir"
                  name="maxSeleccion"
                  type="text"
                  inputMode="numeric"
                  tamano="md"
                  value={maxTexto}
                  error={errores.max}
                  onChange={(e) => {
                    setMaxTexto(e.target.value);
                    if (errores.max) {
                      setErrores((prev) => {
                        const copia = { ...prev };
                        delete copia.max;
                        return copia;
                      });
                    }
                  }}
                  disabled={guardando}
                  required
                />
              </div>

              <p className="text-sm text-texto-secundario">{textoRegla}</p>
            </div>
          </fieldset>

          <div className="border-t border-borde pt-6">
            <fieldset className="border-0 p-0">
              <legend className="text-base font-semibold text-texto mb-4">
                Opciones
              </legend>

              {errores.opciones ? (
                <div
                  role="alert"
                  className="mb-4 rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
                >
                  {errores.opciones}
                </div>
              ) : null}

              {quitadasGuardadas.length > 0 ? (
                <div className="mb-4 space-y-2">
                  {quitadasGuardadas.map((registro) => {
                    const etiqueta = registro.fila.nombre.trim() || 'esta opción';
                    return (
                      <div
                        key={registro.fila.clave}
                        role="status"
                        className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-alerta bg-alerta-suave px-3 py-2.5 text-sm text-alerta-texto"
                      >
                        <span>
                          {`Al guardar, ${etiqueta} ya no se podrá elegir en los productos que usan este grupo.`}
                        </span>
                        <Boton
                          variante="secundario"
                          tamano="sm"
                          disabled={guardando}
                          aria-label={`Deshacer quitar ${etiqueta}`}
                          onClick={() => deshacerQuitar(registro.fila.clave)}
                        >
                          <Undo2 aria-hidden="true" className="size-4 shrink-0" />
                          <span>Deshacer</span>
                        </Boton>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              <ul className="space-y-3" aria-label="Lista de opciones">
                {filas.map((fila, indice) => {
                  const arrastrando = ordenOpciones.arrastrandoId === fila.clave;
                  const etiquetaQuitar =
                    fila.nombre.trim() || `opción ${indice + 1}`;
                  return (
                    <li
                      key={fila.clave}
                      ref={ordenOpciones.registrarFila(fila.clave)}
                      className={`rounded-panel border border-borde bg-superficie p-3 transition-colors ${
                        arrastrando ? 'opacity-80 shadow-panel border-marca' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start gap-2">
                        <button
                          ref={ordenOpciones.registrarBoton(fila.clave)}
                          type="button"
                          disabled={guardando}
                          aria-label={`Mover ${etiquetaQuitar}, posición ${indice + 1} de ${filas.length}. Usa flechas arriba y abajo.`}
                          className="min-h-12 min-w-12 shrink-0 grid place-items-center rounded-control text-texto-secundario hover:text-texto touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-50"
                          {...ordenOpciones.obtenerPropsAgarre(indice)}
                        >
                          <GripVertical aria-hidden="true" className="size-5" />
                        </button>

                        <div className="flex-1 min-w-[200px] grid gap-3 sm:grid-cols-2">
                          <CampoTexto
                            ref={(el) => {
                              if (el) nombresOpcionesRef.current.set(fila.clave, el);
                              else nombresOpcionesRef.current.delete(fila.clave);
                            }}
                            etiqueta={`Nombre de opción ${indice + 1}`}
                            tamano="md"
                            value={fila.nombre}
                            error={fila.errorNombre}
                            onChange={(e) => {
                              actualizarFila(fila.clave, {
                                nombre: e.target.value,
                                errorNombre: undefined,
                              });
                            }}
                            disabled={guardando}
                            required
                          />

                          <CampoPrecio
                            ref={(el) => {
                              if (el) preciosOpcionesRef.current.set(fila.clave, el);
                              else preciosOpcionesRef.current.delete(fila.clave);
                            }}
                            etiqueta={`Precio extra de opción ${indice + 1}`}
                            valor={fila.precioTexto}
                            error={fila.errorPrecio}
                            placeholder="Ej.: $500"
                            onCambiarValor={(nuevoValor) =>
                              actualizarFila(fila.clave, { precioTexto: nuevoValor })
                            }
                            onCambiarError={(mensaje) =>
                              actualizarFila(fila.clave, {
                                errorPrecio: mensaje ?? undefined,
                              })
                            }
                            disabled={guardando}
                          />
                        </div>

                        <button
                          type="button"
                          disabled={guardando}
                          aria-label={`Quitar ${etiquetaQuitar}`}
                          onClick={() => quitarOpcion(indice)}
                          className="min-h-12 min-w-12 shrink-0 grid place-items-center rounded-control text-texto-secundario hover:bg-error-suave hover:text-error outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4">
                <button
                  ref={agregarBtnRef}
                  type="button"
                  disabled={guardando}
                  onClick={agregarOpcion}
                  className="inline-flex items-center justify-center rounded-control font-medium transition-colors outline-none disabled:opacity-70 disabled:pointer-events-none cursor-pointer bg-superficie text-texto border border-borde-fuerte hover:bg-superficie-sutil focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca min-h-12 px-4 text-sm gap-2"
                >
                  <Plus aria-hidden="true" className="size-4 shrink-0" />
                  <span>Agregar opción</span>
                </button>
              </div>
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Boton type="submit" disabled={guardando}>
              {guardando
                ? 'Guardando…'
                : modo === 'crear'
                  ? 'Crear grupo'
                  : 'Guardar cambios'}
            </Boton>
            <Boton variante="secundario" onClick={onCancelar} disabled={guardando}>
              Cancelar
            </Boton>
          </div>
        </form>
      </Tarjeta>
    </div>
  );
}
