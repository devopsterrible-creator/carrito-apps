import { QRCodeSVG } from 'qrcode.react';

export interface CodigoQrProps {
  valor: string;
  textoAlternativo: string;
  tamano?: number;
  nivel?: 'L' | 'M' | 'Q' | 'H';
  margenModulos?: number;
  className?: string;
}

/**
 * Envuelve `qrcode.react` en SVG negro sobre blanco con texto alternativo.
 * Evita que las apps importen la librería de QR directamente.
 */
export function CodigoQr({
  valor,
  textoAlternativo,
  tamano = 256,
  nivel = 'Q',
  margenModulos = 4,
  className = '',
}: CodigoQrProps) {
  return (
    <QRCodeSVG
      value={valor}
      size={tamano}
      level={nivel}
      marginSize={margenModulos}
      bgColor="var(--color-cartel-fondo)"
      fgColor="var(--color-cartel-tinta)"
      title={textoAlternativo}
      role="img"
      data-qr-valor={valor}
      className={className}
    />
  );
}
