import { Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Boton, Interruptor, Tarjeta } from '@carrito/ui';
import { PestanasCarta } from './PestanasCarta';
import { describirReglaSeleccion, formatearPrecioExtra } from './opciones';
import {
  cargarTodasPaginas,
  obtenerMensajeErrorMenu,
  type GrupoOpciones,
  type ServicioMenu,
} from './tipos';
import { useDisponibilidadCola } from './useDisponibilidadCola';

export interface VistaOpcionesProps {
  servicio: ServicioMenu;
  aviso?: string | null;
  claveRecarga?: number;
  claveFocoTitulo?: number;
  onGruposCargados?: (grupos: GrupoOpciones[]) => void;
  onNavegarPestana?: (ruta: string) => void;
  onAgregarGrupo: () => void;
  onEditarGrupo: (grupo: GrupoOpciones) => void;
}

export function VistaOpciones({
  servicio,
  aviso,
  claveRecarga = 0,
  claveFocoTitulo = 0,
  onGruposCargados,
  onNavegarPestana,
  onAgregarGrupo,
  onEditarGrupo,
}: VistaOpcionesProps) {
  const [grupos, setGrupos] = useState<GrupoOpciones[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [errorGrupo, setErrorGrupo] = useState<{ grupoId: string; mensaje: string } | null>(null);
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);

  const cargaIdRef = useRef(0);
  const tituloRef = useRef<HTMLHeadingElement | null>(null);
  const onGruposCargadosRef = useRef(onGruposCargados);
  const mapaOpcionAGrupoRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    onGruposCargadosRef.current = onGruposCargados;
  }, [onGruposCargados]);

  useEffect(() => {
    if (claveFocoTitulo > 0) {
      tituloRef.current?.focus();
    }
  }, [claveFocoTitulo]);

  useEffect(() => {
    if (grupos.length > 0) {
      onGruposCargadosRef.current?.(grupos);
    }
  }, [grupos]);

  const { registrarConfirmado: registrarOpcionConfirmada, alternar: alternarOpcion } =
    useDisponibilidadCola({
      ejecutarCambio: (opcionId, disponible) =>
        servicio.cambiarDisponibilidadOpcion(opcionId, disponible),
      aplicarLocal: (opcionId, disponible) => {
        setGrupos((previos) =>
          previos.map((grupo) => ({
            ...grupo,
            opciones: grupo.opciones.map((op) =>
              op.id === opcionId ? { ...op, disponible } : op,
            ),
          })),
        );
      },
      onError: (mensaje, opcionId) => {
        const grupoId = mapaOpcionAGrupoRef.current.get(opcionId);
        if (grupoId) {
          setErrorGrupo({ grupoId, mensaje });
        } else {
          setErrorAccion(mensaje);
        }
      },
      onInicio: () => {
        setErrorAccion(null);
        setErrorGrupo(null);
        setAvisoLocal(null);
      },
    });

  const cargarGrupos = useCallback(async () => {
    const idActual = cargaIdRef.current + 1;
    cargaIdRef.current = idActual;
    setCargando(true);
    setErrorCarga(null);

    try {
      const lista = await cargarTodasPaginas((cursor) =>
        servicio.listarGrupos(cursor),
      );
      if (cargaIdRef.current !== idActual) return;
      const mapa = new Map<string, string>();
      for (const grupo of lista) {
        for (const op of grupo.opciones) {
          mapa.set(op.id, grupo.id);
          registrarOpcionConfirmada(op.id, op.disponible);
        }
      }
      mapaOpcionAGrupoRef.current = mapa;
      setGrupos(lista);
    } catch (error: unknown) {
      if (cargaIdRef.current !== idActual) return;
      setErrorCarga(obtenerMensajeErrorMenu(error));
    } finally {
      if (cargaIdRef.current === idActual) {
        setCargando(false);
      }
    }
  }, [registrarOpcionConfirmada, servicio]);

  useEffect(() => {
    void cargarGrupos();
  }, [cargarGrupos, claveRecarga]);

  const avisoVisible = avisoLocal ?? aviso ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          ref={tituloRef}
          tabIndex={-1}
          className="text-xl font-semibold text-texto outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca rounded-control"
        >
          Carta
        </h1>
        <Boton onClick={onAgregarGrupo}>
          <Plus aria-hidden="true" className="size-4 shrink-0" />
          <span>Agregar grupo</span>
        </Boton>
      </div>

      {onNavegarPestana ? (
        <PestanasCarta activa="opciones" onNavegar={onNavegarPestana} />
      ) : null}

      <p className="text-sm text-texto-secundario">
        Crea un grupo una vez y úsalo en varios productos. Por ejemplo: Tamaño, Agregados o Sin.
      </p>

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

      {cargando ? (
        <Tarjeta as="section" vidrio className="p-6 text-center">
          <p role="status" className="text-sm text-texto-secundario">
            Cargando grupos de opciones…
          </p>
        </Tarjeta>
      ) : errorCarga ? (
        <Tarjeta as="section" vidrio className="p-5 space-y-3">
          <div
            role="alert"
            className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
          >
            {errorCarga}
          </div>
          <Boton variante="secundario" onClick={() => void cargarGrupos()}>
            Reintentar
          </Boton>
        </Tarjeta>
      ) : grupos.length === 0 ? (
        <Tarjeta as="section" vidrio className="p-8 text-center space-y-4">
          <p className="text-sm text-texto-secundario">
            Todavía no tienes grupos de opciones.
          </p>
          <Boton onClick={onAgregarGrupo}>Agregar grupo</Boton>
        </Tarjeta>
      ) : (
        <div className="space-y-4">
          {grupos.map((grupo) => (
            <Tarjeta key={grupo.id} as="section" vidrio className="p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h2 className="text-base font-semibold text-texto break-words">
                    {grupo.nombre}
                  </h2>
                  <p className="text-xs text-texto-secundario">
                    {describirReglaSeleccion(grupo.minSeleccion, grupo.maxSeleccion)}
                  </p>
                </div>
                <Boton
                  variante="secundario"
                  tamano="sm"
                  aria-label={`Editar ${grupo.nombre}`}
                  onClick={() => onEditarGrupo(grupo)}
                >
                  Editar
                </Boton>
              </div>

              {errorGrupo?.grupoId === grupo.id ? (
                <div
                  role="alert"
                  className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
                >
                  {errorGrupo.mensaje}
                </div>
              ) : null}

              <ul
                className="divide-y divide-borde rounded-panel border border-borde bg-superficie"
                aria-label={`Opciones de ${grupo.nombre}`}
              >
                {grupo.opciones.map((opcion) => (
                  <li
                    key={opcion.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-medium text-texto break-words">
                        {opcion.nombre}
                      </p>
                      <p className="text-xs text-texto-secundario">
                        {formatearPrecioExtra(opcion.precioExtraClp)}
                      </p>
                    </div>
                    <Interruptor
                      encendido={opcion.disponible}
                      nombreAccesible={`Disponibilidad de ${opcion.nombre} en ${grupo.nombre}`}
                      etiquetaEncendido="Disponible"
                      etiquetaApagado="Agotado"
                      onCambiar={(siguiente) =>
                        void alternarOpcion(
                          opcion.id,
                          opcion.nombre,
                          opcion.disponible,
                          siguiente,
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  );
}
