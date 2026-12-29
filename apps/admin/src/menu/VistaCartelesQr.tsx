import { ExternalLink, Printer } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Boton, Tarjeta } from '@carrito/ui';
import { obtenerMensajeErrorLocal, type Local, type ServicioLocal } from '../local/tipos';
import { CartelQr } from './CartelQr';
import { cargarTodasPaginas } from './tipos';

const TITULO_CARTEL_CARTA = 'Escanea y pide';
const INSTRUCCION_CARTEL_CARTA = 'Apunta con la cámara de tu celular y abre la carta.';
const ESPERA_MAXIMA_LOGO_MS = 3000;
const ESPERA_POST_IMPRESION_MS = 2000;

export function esUrlCartaValida(valor: string): boolean {
  try {
    const url = new URL(valor.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface VistaCartelesQrProps {
  servicio: ServicioLocal;
}

export function VistaCartelesQr({ servicio }: VistaCartelesQrProps) {
  const idSelectorLocal = useId();
  const [locales, setLocales] = useState<Local[]>([]);
  const [localId, setLocalId] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [preparandoImpresion, setPreparandoImpresion] = useState(false);
  const [logosConError, setLogosConError] = useState<Set<string>>(() => new Set());

  const cargaIdRef = useRef(0);
  const imprimiendoRef = useRef(false);
  const montadoRef = useRef(true);
  const limpiarImpresionRef = useRef<(() => void) | null>(null);
  const logosResueltosRef = useRef<Set<string>>(new Set());
  const resolversLogoRef = useRef<Map<string, Array<() => void>>>(new Map());

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      limpiarImpresionRef.current?.();
    };
  }, []);

  const notificarLogoListo = useCallback(
    (url: string, estado: 'cargado' | 'error') => {
      logosResueltosRef.current.add(url);
      if (estado === 'error') {
        setLogosConError((prev) => {
          if (prev.has(url)) return prev;
          const copia = new Set(prev);
          copia.add(url);
          return copia;
        });
      }
      const pendientes = resolversLogoRef.current.get(url);
      if (pendientes) {
        resolversLogoRef.current.delete(url);
        for (const resolver of pendientes) {
          resolver();
        }
      }
    },
    [],
  );

  const cargarLocales = useCallback(async () => {
    const idActual = cargaIdRef.current + 1;
    cargaIdRef.current = idActual;
    setCargando(true);
    setErrorCarga(null);

    try {
      const lista = await cargarTodasPaginas((cursor) =>
        servicio.listarLocales(cursor),
      );
      if (cargaIdRef.current !== idActual) return;
      setLocales(lista);
      setLocalId((actual) => {
        if (actual && lista.some((item) => item.id === actual)) return actual;
        return lista[0]?.id ?? null;
      });
    } catch (error: unknown) {
      if (cargaIdRef.current !== idActual) return;
      setErrorCarga(obtenerMensajeErrorLocal(error));
    } finally {
      if (cargaIdRef.current === idActual) {
        setCargando(false);
      }
    }
  }, [servicio]);

  useEffect(() => {
    void cargarLocales();
  }, [cargarLocales]);

  const localActivo = locales.find((item) => item.id === localId) ?? locales[0] ?? null;
  const urlRecortada = localActivo ? localActivo.urlCarta.trim() : '';
  const urlValida = urlRecortada ? esUrlCartaValida(urlRecortada) : false;
  const logoUrlVisible =
    localActivo?.logoUrl && !logosConError.has(localActivo.logoUrl)
      ? localActivo.logoUrl
      : null;

  useEffect(() => {
    if (!localActivo || !urlValida) {
      document.body.classList.remove('tiene-cartel-qr');
      return;
    }
    document.body.classList.add('tiene-cartel-qr');
    return () => {
      document.body.classList.remove('tiene-cartel-qr');
    };
  }, [localActivo, urlValida]);

  const esperarLogo = (url: string | null) =>
    new Promise<void>((resolve) => {
      if (!url || logosResueltosRef.current.has(url)) {
        resolve();
        return;
      }
      let resuelto = false;
      const finalizar = () => {
        if (resuelto) return;
        resuelto = true;
        clearTimeout(temporizador);
        resolve();
      };
      const temporizador = setTimeout(finalizar, ESPERA_MAXIMA_LOGO_MS);
      const lista = resolversLogoRef.current.get(url) ?? [];
      lista.push(finalizar);
      resolversLogoRef.current.set(url, lista);
    });

  const manejarImprimir = async () => {
    if (!localActivo || !urlValida || imprimiendoRef.current) return;
    imprimiendoRef.current = true;
    setPreparandoImpresion(true);

    const tituloAnterior = document.title;
    let finalizado = false;
    let temporizadorPost: ReturnType<typeof setTimeout> | null = null;

    const finalizarImpresion = () => {
      if (finalizado) return;
      finalizado = true;
      if (temporizadorPost !== null) {
        clearTimeout(temporizadorPost);
        temporizadorPost = null;
      }
      window.removeEventListener('afterprint', finalizarImpresion);
      document.title = tituloAnterior;
      limpiarImpresionRef.current = null;
      imprimiendoRef.current = false;
      if (montadoRef.current) {
        setPreparandoImpresion(false);
      }
    };

    limpiarImpresionRef.current = finalizarImpresion;

    await esperarLogo(localActivo.logoUrl);
    if (!montadoRef.current || finalizado) {
      finalizarImpresion();
      return;
    }

    document.title = `Cartel QR - ${localActivo.nombre}`;
    window.addEventListener('afterprint', finalizarImpresion, { once: true });

    try {
      window.print();
      if (!finalizado) {
        temporizadorPost = setTimeout(finalizarImpresion, ESPERA_POST_IMPRESION_MS);
      }
    } catch {
      finalizarImpresion();
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-texto">Carteles QR</h1>
        <p className="text-sm text-texto-secundario">
          Imprime el cartel en tamaño carta y ponlo donde tus clientes lo vean.
        </p>
      </div>

      {cargando ? (
        <Tarjeta as="section" vidrio className="p-6 text-center">
          <p role="status" className="text-sm text-texto-secundario">
            Cargando locales…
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
          <Boton variante="secundario" onClick={() => void cargarLocales()}>
            Reintentar
          </Boton>
        </Tarjeta>
      ) : locales.length === 0 ? (
        <Tarjeta as="section" vidrio className="p-8 text-center">
          <p className="text-sm text-texto-secundario">
            Todavía no tienes locales.
          </p>
        </Tarjeta>
      ) : (
        <div className="space-y-4">
          {locales.length > 1 ? (
            <div className="max-w-sm space-y-1">
              <label
                htmlFor={idSelectorLocal}
                className="block text-sm font-medium text-texto"
              >
                Local
              </label>
              <select
                id={idSelectorLocal}
                value={localActivo?.id ?? ''}
                onChange={(e) => setLocalId(e.target.value)}
                className="w-full min-h-12 h-12 rounded-control border border-borde-fuerte bg-superficie px-3 text-sm text-texto outline-none focus:ring-2 focus:ring-marca"
              >
                {locales.map((local) => (
                  <option key={local.id} value={local.id}>
                    {local.nombre}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {localActivo && !urlValida ? (
            <Tarjeta as="section" vidrio className="p-5 space-y-3 max-w-xl">
              <div
                role="alert"
                className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
              >
                No pudimos leer la dirección de la carta de este local.
              </div>
              <Boton variante="secundario" onClick={() => void cargarLocales()}>
                Reintentar
              </Boton>
            </Tarjeta>
          ) : localActivo ? (
            <Tarjeta as="section" vidrio className="p-4 sm:p-6 space-y-5 max-w-xl">
              <div className="flex justify-center min-w-0">
                <CartelQr
                  nombreLocal={localActivo.nombre}
                  logoUrl={logoUrlVisible}
                  colorMarca={localActivo.colorMarca}
                  titulo={TITULO_CARTEL_CARTA}
                  instruccion={INSTRUCCION_CARTEL_CARTA}
                  enlace={urlRecortada}
                  textoAlternativoQr={`Código QR de la carta de ${localActivo.nombre}`}
                  variante="vista"
                  onEstadoLogo={notificarLogoListo}
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Boton
                  onClick={() => void manejarImprimir()}
                  disabled={preparandoImpresion}
                >
                  <Printer aria-hidden="true" className="size-4 shrink-0" />
                  <span>{preparandoImpresion ? 'Preparando…' : 'Imprimir cartel'}</span>
                </Boton>

                <a
                  href={urlRecortada}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-borde-fuerte bg-superficie px-4 text-sm font-medium text-texto hover:bg-superficie-sutil outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
                >
                  <span>Abrir la carta</span>
                  <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
                </a>
              </div>

              <p className="text-center text-xs text-texto-secundario">
                Antes de imprimir varios, prueba uno con tu celular.
              </p>

              {typeof document !== 'undefined'
                ? createPortal(
                    <div
                      className="cartel-qr-hoja-impresion"
                      aria-hidden="true"
                    >
                      <CartelQr
                        nombreLocal={localActivo.nombre}
                        logoUrl={logoUrlVisible}
                        colorMarca={localActivo.colorMarca}
                        titulo={TITULO_CARTEL_CARTA}
                        instruccion={INSTRUCCION_CARTEL_CARTA}
                        enlace={urlRecortada}
                        textoAlternativoQr={`Código QR de la carta de ${localActivo.nombre}`}
                        variante="impresion"
                        onEstadoLogo={notificarLogoListo}
                      />
                    </div>,
                    document.body,
                  )
                : null}
            </Tarjeta>
          ) : null}
        </div>
      )}
    </div>
  );
}
