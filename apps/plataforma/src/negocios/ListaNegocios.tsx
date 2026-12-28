import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Boton, Insignia, Tarjeta } from '@carrito/ui';
import {
  ESTADO_NEGOCIO_INFO,
  obtenerMensajeErrorNegocio,
  type NegocioResumen,
  type ServicioNegocios,
} from './tipos';
import { formatearFechaChile, formatearRut } from './validaciones';

export interface ListaNegociosProps {
  servicio: ServicioNegocios;
  aviso?: string | null;
  negocioRecienCreado?: NegocioResumen | null;
  onNuevoNegocio: () => void;
}

function combinarSinDuplicados(
  base: NegocioResumen[],
  nuevos: NegocioResumen[],
): NegocioResumen[] {
  const vistos = new Set(base.map((item) => item.id));
  const resultado = [...base];
  for (const item of nuevos) {
    if (!vistos.has(item.id)) {
      vistos.add(item.id);
      resultado.push(item);
    }
  }
  return resultado;
}

export function ListaNegocios({
  servicio,
  aviso,
  negocioRecienCreado,
  onNuevoNegocio,
}: ListaNegociosProps) {
  const [negocios, setNegocios] = useState<NegocioResumen[]>([]);
  const [siguiente, setSiguiente] = useState<string | null>(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorInicial, setErrorInicial] = useState<string | null>(null);
  const [errorMas, setErrorMas] = useState<string | null>(null);

  const cargarPrimeraPagina = useCallback(async () => {
    setCargandoInicial(true);
    setErrorInicial(null);
    setErrorMas(null);
    try {
      const pagina = await servicio.listar(undefined);
      const base = negocioRecienCreado ? [negocioRecienCreado] : [];
      setNegocios(combinarSinDuplicados(base, pagina.elementos));
      setSiguiente(pagina.siguiente);
    } catch (error: unknown) {
      setErrorInicial(obtenerMensajeErrorNegocio(error));
    } finally {
      setCargandoInicial(false);
    }
  }, [negocioRecienCreado, servicio]);

  useEffect(() => {
    void cargarPrimeraPagina();
  }, [cargarPrimeraPagina]);

  const cargarSiguientePagina = async () => {
    if (!siguiente || cargandoMas) return;
    setCargandoMas(true);
    setErrorMas(null);
    try {
      const pagina = await servicio.listar(siguiente);
      setNegocios((previos) => combinarSinDuplicados(previos, pagina.elementos));
      setSiguiente(pagina.siguiente);
    } catch (error: unknown) {
      setErrorMas(obtenerMensajeErrorNegocio(error));
    } finally {
      setCargandoMas(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-texto">Altas</h1>
        <Boton onClick={onNuevoNegocio}>
          <Plus aria-hidden="true" className="size-4 shrink-0" />
          <span>Nuevo negocio</span>
        </Boton>
      </div>

      {aviso ? (
        <div
          role="status"
          className="rounded-control border border-ok bg-ok-suave px-4 py-3 text-sm text-ok"
        >
          {aviso}
        </div>
      ) : null}

      <Tarjeta as="section" vidrio className="p-4 sm:p-5 space-y-4">
        {cargandoInicial ? (
          <p role="status" className="text-sm text-texto-secundario py-6 text-center">
            Cargando negocios…
          </p>
        ) : errorInicial ? (
          <div className="space-y-3 py-4">
            <div
              role="alert"
              className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
            >
              {errorInicial}
            </div>
            <Boton variante="secundario" onClick={() => void cargarPrimeraPagina()}>
              Reintentar
            </Boton>
          </div>
        ) : negocios.length === 0 ? (
          <div className="py-8 text-center space-y-4">
            <p className="text-sm text-texto-secundario">
              Todavía no hay negocios. Crea el primero.
            </p>
            <Boton onClick={onNuevoNegocio}>
              <Plus aria-hidden="true" className="size-4 shrink-0" />
              <span>Nuevo negocio</span>
            </Boton>
          </div>
        ) : (
          <>
            {/* Vista escritorio: tabla */}
            <div className="hidden md:block overflow-x-auto scroll-fino">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-borde text-xs uppercase tracking-wide text-texto-secundario">
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Nombre de fantasía
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Razón social
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium whitespace-nowrap">
                      RUT
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Estado
                    </th>
                    <th scope="col" className="py-2.5 font-medium whitespace-nowrap">
                      Fecha de alta
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {negocios.map((negocio) => {
                    const infoEstado = ESTADO_NEGOCIO_INFO[negocio.estado];
                    return (
                      <tr key={negocio.id} className="text-texto">
                        <td className="py-3 pr-4 font-medium">{negocio.nombreFantasia}</td>
                        <td className="py-3 pr-4 text-texto-secundario">
                          {negocio.razonSocial}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap text-texto-secundario">
                          {formatearRut(negocio.rut)}
                        </td>
                        <td className="py-3 pr-4">
                          <Insignia variante={infoEstado.variante}>
                            {infoEstado.etiqueta}
                          </Insignia>
                        </td>
                        <td className="py-3 whitespace-nowrap text-texto-secundario">
                          {formatearFechaChile(negocio.creadoEn)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Vista móvil (360 px): tarjetas sin scroll horizontal */}
            <ul className="md:hidden space-y-3" aria-label="Lista de negocios">
              {negocios.map((negocio) => {
                const infoEstado = ESTADO_NEGOCIO_INFO[negocio.estado];
                return (
                  <li
                    key={negocio.id}
                    className="rounded-panel border border-borde bg-superficie p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-texto min-w-0 break-words">
                        {negocio.nombreFantasia}
                      </p>
                      <Insignia variante={infoEstado.variante} className="shrink-0">
                        {infoEstado.etiqueta}
                      </Insignia>
                    </div>
                    <p className="text-sm text-texto-secundario break-words">
                      {negocio.razonSocial}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-texto-secundario pt-1 border-t border-borde">
                      <span>{formatearRut(negocio.rut)}</span>
                      <span>Alta: {formatearFechaChile(negocio.creadoEn)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {errorMas ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
              >
                <span>{errorMas}</span>
                <Boton
                  variante="secundario"
                  tamano="sm"
                  onClick={() => void cargarSiguientePagina()}
                >
                  Reintentar
                </Boton>
              </div>
            ) : null}

            {siguiente !== null && !errorMas ? (
              <div className="pt-2 flex justify-center">
                <Boton
                  variante="secundario"
                  disabled={cargandoMas}
                  onClick={() => void cargarSiguientePagina()}
                >
                  {cargandoMas ? 'Cargando…' : 'Cargar más'}
                </Boton>
              </div>
            ) : null}
          </>
        )}
      </Tarjeta>
    </div>
  );
}
