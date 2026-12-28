export const PRECIO_MAXIMO_CLP = 99_999_999;

export type ResultadoAnalisisPrecio =
  | { ok: true; valor: number | null }
  | { ok: false; motivo: 'decimales' | 'maximo' | 'invalido' };

/**
 * Formatea un monto entero en pesos chilenos (por ejemplo, `6700` -> `$6.700`).
 */
export function formatearPrecioClp(pesos: number): string {
  const entero = Math.max(0, Math.trunc(pesos));
  const texto = String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${texto}`;
}

/**
 * Analiza un texto de precio en CLP aceptando `"6700"`, `"6.700"`, `"$6.700"` y `"$ 6.700"`.
 * Rechaza decimales (`"6.700,50"`, `"6700.50"`) y montos mayores a `99.999.999`.
 */
export function analizarPrecioClp(texto: string): ResultadoAnalisisPrecio {
  const sinSimbolo = texto.replace(/[\$\s]/g, '');
  if (!sinSimbolo) {
    return { ok: true, valor: null };
  }
  if (sinSimbolo.startsWith('-')) {
    return { ok: false, motivo: 'invalido' };
  }
  if (sinSimbolo.includes(',') || /^\d{4,}\.\d{1,2}$/.test(sinSimbolo)) {
    return { ok: false, motivo: 'decimales' };
  }
  const digitos = sinSimbolo.replace(/\D/g, '');
  if (!digitos) {
    return { ok: false, motivo: 'invalido' };
  }
  const numero = Number.parseInt(digitos, 10);
  if (!Number.isSafeInteger(numero) || numero < 0) {
    return { ok: false, motivo: 'invalido' };
  }
  if (numero > PRECIO_MAXIMO_CLP) {
    return { ok: false, motivo: 'maximo' };
  }
  return { ok: true, valor: numero };
}

/**
 * Extrae el monto entero en CLP desde un texto con o sin `$` y separadores de miles.
 * Devuelve `null` si está vacío, negativo, con decimales, sobre el máximo o sin dígitos.
 */
export function leerPrecioClp(texto: string): number | null {
  const resultado = analizarPrecioClp(texto);
  return resultado.ok ? resultado.valor : null;
}

/**
 * Calcula la posición del cursor después de formatear el precio,
 * conservando la misma cantidad de dígitos a la izquierda del cursor.
 */
export function calcularCursorPrecio(
  valorAntes: string,
  cursorAntes: number,
  valorDespues: string,
): number {
  const digitosAntes = valorAntes.slice(0, Math.max(0, cursorAntes)).replace(/\D/g, '').length;
  if (digitosAntes === 0) {
    return valorDespues.startsWith('$') ? 1 : 0;
  }

  let contados = 0;
  for (let i = 0; i < valorDespues.length; i += 1) {
    if (/\d/.test(valorDespues[i])) {
      contados += 1;
      if (contados === digitosAntes) {
        return i + 1;
      }
    }
  }
  return valorDespues.length;
}
