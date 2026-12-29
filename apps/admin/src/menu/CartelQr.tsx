import { useEffect, useState } from 'react';
import { CodigoQr } from '@carrito/ui';
import {
  COLOR_MARCA_POR_DEFECTO,
  elegirColorSobreMarca,
  normalizarHex,
} from '@carrito/ui-tokens';

export interface CartelQrProps {
  nombreLocal: string;
  logoUrl?: string | null;
  colorMarca?: string | null;
  titulo: string;
  instruccion: string;
  enlace: string;
  textoAlternativoQr: string;
  variante: 'vista' | 'impresion';
  onEstadoLogo?: (estado: 'cargado' | 'error') => void;
}

/**
 * Plantilla reutilizable de cartel QR tamaño carta (8,5 x 11 pulgadas).
 * Siempre renderiza fondo blanco y tinta negra puros, sin depender del tema oscuro.
 * El color del local se aplica únicamente en una franja decorativa sin texto para que
 * siga siendo legible aunque el navegador no imprima fondos.
 */
export function CartelQr({
  nombreLocal,
  logoUrl,
  colorMarca,
  titulo,
  instruccion,
  enlace,
  textoAlternativoQr,
  variante,
  onEstadoLogo,
}: CartelQrProps) {
  const [logoConError, setLogoConError] = useState(false);

  useEffect(() => {
    setLogoConError(false);
  }, [logoUrl]);

  const colorNormalizado = colorMarca ? normalizarHex(colorMarca) : null;
  const colorFranja = colorNormalizado ?? COLOR_MARCA_POR_DEFECTO;
  const colorContrasteFranja = elegirColorSobreMarca(colorFranja);
  const mostrarLogo = Boolean(logoUrl) && !logoConError;
  const esImpresion = variante === 'impresion';

  return (
    <article
      data-cartel-variante={variante}
      data-color-franja={colorFranja}
      data-color-contraste={colorContrasteFranja}
      className={
        esImpresion
          ? 'flex flex-col bg-cartel-fondo text-cartel-tinta w-[8.5in] h-[11in] overflow-hidden'
          : 'flex flex-col bg-cartel-fondo text-cartel-tinta w-full max-w-md aspect-[8.5/11] rounded-panel border border-borde overflow-hidden shadow-panel'
      }
    >
      <div
        aria-hidden="true"
        className={esImpresion ? 'h-5 w-full shrink-0' : 'h-3 w-full shrink-0'}
        style={{ backgroundColor: colorFranja }}
      />

      <div
        className={
          esImpresion
            ? 'flex-1 min-h-0 flex flex-col items-center justify-between px-[0.75in] py-[0.6in] text-center gap-6'
            : 'flex-1 min-h-0 flex flex-col items-center justify-between px-5 py-5 text-center gap-3'
        }
      >
        <div className="flex flex-col items-center gap-2 min-w-0 w-full">
          {mostrarLogo ? (
            <img
              src={logoUrl!}
              alt={`Logo de ${nombreLocal}`}
              onLoad={() => onEstadoLogo?.('cargado')}
              onError={() => {
                setLogoConError(true);
                onEstadoLogo?.('error');
              }}
              className={
                esImpresion
                  ? 'max-h-[1.1in] max-w-[3.2in] object-contain'
                  : 'max-h-12 max-w-32 object-contain'
              }
            />
          ) : null}

          <p
            className={
              esImpresion
                ? 'text-2xl font-semibold text-cartel-tinta min-w-0 w-full wrap-anywhere leading-tight'
                : 'text-sm font-semibold text-cartel-tinta min-w-0 w-full wrap-anywhere leading-tight'
            }
          >
            {nombreLocal}
          </p>
        </div>

        <h2
          className={
            esImpresion
              ? 'text-5xl font-bold tracking-tight text-cartel-tinta min-w-0 w-full wrap-anywhere leading-tight'
              : 'text-xl sm:text-2xl font-bold tracking-tight text-cartel-tinta min-w-0 w-full wrap-anywhere leading-tight'
          }
        >
          {titulo}
        </h2>

        <div
          className={
            esImpresion
              ? 'w-[4.8in] h-[4.8in] max-w-full shrink-0 flex items-center justify-center'
              : 'w-[58%] max-w-[240px] aspect-square shrink-0 flex items-center justify-center'
          }
        >
          <CodigoQr
            valor={enlace}
            textoAlternativo={textoAlternativoQr}
            nivel="Q"
            margenModulos={4}
            className="w-full h-full"
          />
        </div>

        <div className="space-y-2 min-w-0 w-full">
          <p
            className={
              esImpresion
                ? 'text-xl text-cartel-tinta leading-snug'
                : 'text-xs sm:text-sm text-cartel-tinta leading-snug'
            }
          >
            {instruccion}
          </p>
          <p
            className={
              esImpresion
                ? 'text-base font-medium text-cartel-tinta min-w-0 w-full wrap-anywhere'
                : 'text-xs font-medium text-cartel-tinta min-w-0 w-full wrap-anywhere'
            }
          >
            {enlace}
          </p>
        </div>
      </div>
    </article>
  );
}
