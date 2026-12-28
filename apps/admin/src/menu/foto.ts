import { ErrorMenu } from './tipos';

export const TIPOS_FOTO_ADMITIDOS = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const TAMANO_MAXIMO_FOTO_BYTES = 2 * 1024 * 1024;
export const LADO_MAXIMO_FOTO_PX = 1200;
const CALIDAD_EXPORTACION = 0.8;

export function validarTipoFoto(tipoMime: string): boolean {
  return (TIPOS_FOTO_ADMITIDOS as readonly string[]).includes(tipoMime.trim().toLowerCase());
}

export function calcularDimensionesFoto(
  ancho: number,
  alto: number,
  ladoMaximo = LADO_MAXIMO_FOTO_PX,
): { ancho: number; alto: number } {
  const mayor = Math.max(ancho, alto);
  if (mayor <= ladoMaximo || mayor <= 0) {
    return { ancho: Math.max(1, Math.round(ancho)), alto: Math.max(1, Math.round(alto)) };
  }
  const escala = ladoMaximo / mayor;
  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala)),
  };
}

export function blobADataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => {
      if (typeof lector.result === 'string') {
        resolve(lector.result);
      } else {
        reject(new ErrorMenu('formato_no_admitido'));
      }
    };
    lector.onerror = () => reject(new ErrorMenu('formato_no_admitido'));
    lector.readAsDataURL(blob);
  });
}

function exportarCanvas(
  canvas: HTMLCanvasElement,
  mime: string,
  calidad: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(null);
      return;
    }
    canvas.toBlob((blob) => resolve(blob), mime, calidad);
  });
}

async function decodificarConImagen(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ErrorMenu('formato_no_admitido'));
    img.src = dataUrl;
  });
}

export interface FotoProcesada {
  blob: Blob;
  vistaPreviaDataUrl: string;
}

/**
 * Valida, reduce a 1.200 px en el lado mayor (sin agrandar pequeñas y respetando orientación),
 * exporta a WebP calidad 0,8 (o JPEG si el navegador no soporta WebP) y verifica <= 2 MB.
 * Usa `data:` para la vista previa porque la CSP no permite `blob:`.
 */
export async function procesarFotoParaSubir(archivo: File): Promise<FotoProcesada> {
  if (!validarTipoFoto(archivo.type)) {
    throw new ErrorMenu('formato_no_admitido');
  }

  let anchoOrigen = 0;
  let altoOrigen = 0;
  let fuente: CanvasImageSource;
  let limpiar: (() => void) | undefined;

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
      anchoOrigen = bitmap.width;
      altoOrigen = bitmap.height;
      fuente = bitmap;
      limpiar = () => bitmap.close?.();
    } catch {
      throw new ErrorMenu('formato_no_admitido');
    }
  } else {
    const dataUrlOriginal = await blobADataUrl(archivo);
    const img = await decodificarConImagen(dataUrlOriginal);
    anchoOrigen = img.naturalWidth || img.width;
    altoOrigen = img.naturalHeight || img.height;
    fuente = img;
  }

  try {
    if (anchoOrigen <= 0 || altoOrigen <= 0) {
      throw new ErrorMenu('formato_no_admitido');
    }

    const { ancho, alto } = calcularDimensionesFoto(anchoOrigen, altoOrigen);
    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new ErrorMenu('formato_no_admitido');
    }
    ctx.drawImage(fuente, 0, 0, ancho, alto);

    let salida = await exportarCanvas(canvas, 'image/webp', CALIDAD_EXPORTACION);
    if (!salida || salida.type !== 'image/webp') {
      salida = await exportarCanvas(canvas, 'image/jpeg', CALIDAD_EXPORTACION);
    }
    if (!salida) {
      throw new ErrorMenu('formato_no_admitido');
    }
    if (salida.size > TAMANO_MAXIMO_FOTO_BYTES) {
      throw new ErrorMenu('foto_muy_grande');
    }

    const vistaPreviaDataUrl = await blobADataUrl(salida);
    return { blob: salida, vistaPreviaDataUrl };
  } finally {
    limpiar?.();
  }
}
