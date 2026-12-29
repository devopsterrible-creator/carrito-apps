import { Image, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Boton, Insignia, Interruptor, Tarjeta, formatearPrecioClp } from '@carrito/ui';
import { PestanasCarta } from './PestanasCarta';
import {
  cargarTodasPaginas,
  obtenerMensajeErrorMenu,
  type Producto,
  type ServicioMenu,
} from './tipos';
import { useDisponibilidadCola } from './useDisponibilidadCola';
import { describirVigencia } from './vigencia';

export interface VistaCombosProps {
  servicio: ServicioMenu;
  aviso?: string | null;
  claveRecarga?: number;
  claveFocoTitulo?: number;
  onCombosCargados?: (combos: Producto[]) => void;
  onNavegarPestana?: (ruta: string) => void;
  onAgregarCombo: () => void;
  onEditarCombo: (combo: Producto) => void;
}

export function VistaCombos({
  servicio,
  aviso,
  claveRecarga = 0,
  claveFocoTitulo = 0,
  onCombosCargados,
  onNavegarPestana,
  onAgregarCombo,
  onEditarCombo,
}: VistaCombosProps) {
  const [combos, setCombos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [errorCombo, setErrorCombo] = useState<{ comboId: string; mensaje: string } | null>(
    null,
  );
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);

  const cargaIdRef = useRef(0);
  const tituloRef = useRef<HTMLHeadingElement | null>(null);
  const onCombosCargadosRef = useRef(onCombosCargados);

  useEffect(() => {
    onCombosCargadosRef.current = onCombosCargados;
  }, [onCombosCargados]);

  useEffect(() => {
    if (claveFocoTitulo > 0) {
      tituloRef.current?.focus();
    }
  }, [claveFocoTitulo]);

  useEffect(() => {
    if (combos.length > 0) {
      onCombosCargadosRef.current?.(combos);
    }
  }, [combos]);

  const { registrarConfirmado: registrarComboConfirmado, alternar: alternarCombo } =
    useDisponibilidadCola({
      ejecutarCambio: (comboId, disponible) =>
        servicio.cambiarDisponibilidadProducto(comboId, disponible),
      aplicarLocal: (comboId, disponible) => {
        setCombos((previos) =>
          previos.map((item) =>
            item.id === comboId ? { ...item, disponible } : item,
          ),
        );
      },
      onError: (mensaje, comboId) => {
        setErrorCombo({ comboId, mensaje });
      },
      onInicio: () => {
        setErrorCombo(null);
        setAvisoLocal(null);
      },
    });

  const cargarCombos = useCallback(async () => {
    const idActual = cargaIdRef.current + 1;
    cargaIdRef.current = idActual;
    setCargando(true);
    setErrorCarga(null);

    try {
      const lista = await cargarTodasPaginas((cursor) =>
        servicio.listarProductos({ tipo: 'combo', cursor }),
      );
      if (cargaIdRef.current !== idActual) return;
      for (const combo of lista) {
        registrarComboConfirmado(combo.id, combo.disponible);
      }
      setCombos(lista);
    } catch (error: unknown) {
      if (cargaIdRef.current !== idActual) return;
      setErrorCarga(obtenerMensajeErrorMenu(error));
    } finally {
      if (cargaIdRef.current === idActual) {
        setCargando(false);
      }
    }
  }, [registrarComboConfirmado, servicio]);

  useEffect(() => {
    void cargarCombos();
  }, [cargarCombos, claveRecarga]);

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
        <Boton onClick={onAgregarCombo}>
          <Plus aria-hidden="true" className="size-4 shrink-0" />
          <span>Agregar combo</span>
        </Boton>
      </div>

      {onNavegarPestana ? (
        <PestanasCarta activa="combos" onNavegar={onNavegarPestana} />
      ) : null}

      <p className="text-sm text-texto-secundario">
        Los combos y promociones aparecen en una lista aparte de tu carta, con su propio precio.
      </p>

      {avisoVisible ? (
        <div
          role="status"
          className="rounded-control border border-ok bg-ok-suave px-4 py-3 text-sm text-ok-texto"
        >
          {avisoVisible}
        </div>
      ) : null}

      {cargando ? (
        <Tarjeta as="section" vidrio className="p-6 text-center">
          <p role="status" className="text-sm text-texto-secundario">
            Cargando combos…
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
          <Boton variante="secundario" onClick={() => void cargarCombos()}>
            Reintentar
          </Boton>
        </Tarjeta>
      ) : combos.length === 0 ? (
        <Tarjeta as="section" vidrio className="p-8 text-center space-y-4">
          <p className="text-sm text-texto-secundario">
            Todavía no tienes combos ni promociones.
          </p>
          <Boton onClick={onAgregarCombo}>Agregar combo</Boton>
        </Tarjeta>
      ) : (
        <Tarjeta as="section" vidrio className="p-4 min-w-0">
          <ul className="space-y-3" aria-label="Combos y promociones">
            {combos.map((combo) => {
              const fueraDeVigencia = !combo.enVigencia;
              return (
                <li
                  key={combo.id}
                  data-en-vigencia={combo.enVigencia ? 'true' : 'false'}
                  className={`rounded-panel border p-3 space-y-3 ${
                    fueraDeVigencia
                      ? 'border-dashed border-borde-fuerte bg-superficie-sutil'
                      : 'border-borde bg-superficie'
                  }`}
                >
                  {errorCombo?.comboId === combo.id ? (
                    <div
                      role="alert"
                      className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
                    >
                      {errorCombo.mensaje}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-start gap-3">
                    {combo.fotoUrl ? (
                      <img
                        src={combo.fotoUrl}
                        alt={combo.nombre}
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

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <p className="font-medium text-texto min-w-0 wrap-anywhere">
                          {combo.nombre}
                        </p>
                        {!combo.visible ? (
                          <Insignia variante="neutro">Oculto</Insignia>
                        ) : null}
                        {fueraDeVigencia ? (
                          <Insignia variante="alerta">Fuera de vigencia</Insignia>
                        ) : null}
                      </div>
                      {combo.descripcionContenido ? (
                        <p className="text-xs text-texto-secundario min-w-0 wrap-anywhere whitespace-pre-line">
                          {combo.descripcionContenido}
                        </p>
                      ) : null}
                      <p className="text-sm font-semibold text-texto">
                        {formatearPrecioClp(combo.precioClp)}
                      </p>
                      <p className="text-xs text-texto-secundario">
                        {describirVigencia(combo.vigencia)}
                      </p>
                    </div>

                    <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2 pt-1 sm:pt-0">
                      <Interruptor
                        encendido={combo.disponible}
                        nombreAccesible={`Disponibilidad de ${combo.nombre}`}
                        etiquetaEncendido="Disponible"
                        etiquetaApagado="Agotado"
                        onCambiar={(siguiente) =>
                          void alternarCombo(
                            combo.id,
                            combo.nombre,
                            combo.disponible,
                            siguiente,
                          )
                        }
                      />
                      <Boton
                        variante="secundario"
                        tamano="sm"
                        aria-label={`Editar ${combo.nombre}`}
                        onClick={() => onEditarCombo(combo)}
                      >
                        Editar
                      </Boton>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Tarjeta>
      )}
    </div>
  );
}
