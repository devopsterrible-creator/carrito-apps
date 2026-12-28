export function calcularDigitoVerificador(cuerpo: string): string {
  let suma = 0;
  let multiplicador = 2;

  for (let i = cuerpo.length - 1; i >= 0; i -= 1) {
    suma += Number(cuerpo[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }

  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return String(resto);
}

/**
 * Normaliza un RUT chileno al formato `11111111-1` (sin puntos, con guion y DV en mayúscula).
 * Devuelve `null` si el texto no tiene la estructura básica de RUT.
 */
export function normalizarRut(entrada: string): string | null {
  const limpio = entrada.trim().replace(/[.\s-]/g, '').toUpperCase();
  if (!/^[0-9]{2,}[0-9K]$/.test(limpio)) {
    return null;
  }

  const cuerpoRaw = limpio.slice(0, -1);
  const dv = limpio.slice(-1);
  const cuerpo = cuerpoRaw.replace(/^0+/, '');
  if (!cuerpo || cuerpo.length > 8) return null;

  return `${cuerpo}-${dv}`;
}

export function validarRut(entrada: string): boolean {
  const normalizado = normalizarRut(entrada);
  if (!normalizado) return false;
  const [cuerpo, dv] = normalizado.split('-');
  return dv === calcularDigitoVerificador(cuerpo);
}

export function formatearRut(rut: string): string {
  const normalizado = normalizarRut(rut);
  if (!normalizado) return rut.trim();

  const [cuerpo, dv] = normalizado.split('-');
  const cuerpoConPuntos = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpoConPuntos}-${dv}`;
}

export function sugerirSlugLocal(nombreLocal: string): string {
  return nombreLocal
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function validarCorreo(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
}

const formateadorFechaChile = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatearFechaChile(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return formateadorFechaChile.format(fecha);
}
