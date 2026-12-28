/**
 * Formatea un monto entero en pesos chilenos (por ejemplo, `6700` -> `$6.700`).
 */
export function formatearPrecioClp(pesos: number): string {
  const entero = Math.max(0, Math.trunc(pesos));
  const texto = String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${texto}`;
}

/**
 * Extrae el monto entero en CLP desde un texto con o sin `$` y separadores de miles.
 * Devuelve `null` si está vacío, negativo o no contiene dígitos.
 */
export function leerPrecioClp(texto: string): number | null {
  const limpio = texto.trim();
  if (!limpio || limpio.startsWith('-')) return null;
  const digitos = limpio.replace(/\D/g, '');
  if (!digitos) return null;
  const numero = Number.parseInt(digitos, 10);
  if (!Number.isSafeInteger(numero) || numero < 0) return null;
  return numero;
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
