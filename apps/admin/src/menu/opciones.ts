import { formatearPrecioClp } from '@carrito/ui';
import type { GrupoOpciones, Opcion } from './tipos';

export function describirReglaSeleccion(
  minSeleccion: number,
  maxSeleccion: number,
): string {
  if (minSeleccion <= 0) {
    return `Opcional, hasta ${maxSeleccion}`;
  }
  if (minSeleccion === maxSeleccion) {
    return `Obligatorio, elige ${minSeleccion}`;
  }
  return `Obligatorio, de ${minSeleccion} a ${maxSeleccion}`;
}

export function formatearPrecioExtra(precioExtraClp: number): string {
  if (precioExtraClp <= 0) {
    return 'Sin costo';
  }
  return `+${formatearPrecioClp(precioExtraClp)}`;
}

export interface DatosVistaPreviaPrecio {
  nombreProducto: string;
  precioBaseClp: number;
  grupos: GrupoOpciones[];
}

export type ResultadoVistaPreviaPrecio =
  | {
      tipo: 'ok';
      totalClp: number;
      textoFormula: string;
      opcionesConExtra: Opcion[];
    }
  | {
      tipo: 'imposible';
      mensaje: string;
    };

/**
 * Calcula una selección de ejemplo para mostrar al administrador cómo se verá el precio.
 * De cada grupo obligatorio toma las primeras opciones disponibles hasta cumplir el mínimo;
 * si ninguna tiene precio extra, agrega la primera opción disponible con precio extra que
 * quepa en el máximo de su grupo.
 */
export function calcularVistaPreviaPrecio({
  nombreProducto,
  precioBaseClp,
  grupos,
}: DatosVistaPreviaPrecio): ResultadoVistaPreviaPrecio {
  const elegidas: Opcion[] = [];
  const idsElegidos = new Set<string>();
  const cuentaPorGrupo = new Map<string, number>();

  for (const grupo of grupos) {
    const disponibles = grupo.opciones.filter((op) => op.disponible);
    if (grupo.minSeleccion > 0) {
      if (disponibles.length < grupo.minSeleccion) {
        return {
          tipo: 'imposible',
          mensaje: `Con las opciones agotadas de ${grupo.nombre}, este producto no se puede pedir.`,
        };
      }
      const tomadas = disponibles.slice(0, grupo.minSeleccion);
      for (const op of tomadas) {
        elegidas.push(op);
        idsElegidos.add(op.id);
      }
      cuentaPorGrupo.set(grupo.id, tomadas.length);
    } else {
      cuentaPorGrupo.set(grupo.id, 0);
    }
  }

  const hayExtra = elegidas.some((op) => op.precioExtraClp > 0);
  if (!hayExtra) {
    for (const grupo of grupos) {
      const yaElegidas = cuentaPorGrupo.get(grupo.id) ?? 0;
      if (yaElegidas >= grupo.maxSeleccion) continue;
      const conExtra = grupo.opciones.find(
        (op) => op.disponible && op.precioExtraClp > 0 && !idsElegidos.has(op.id),
      );
      if (conExtra) {
        elegidas.push(conExtra);
        idsElegidos.add(conExtra.id);
        break;
      }
    }
  }

  const opcionesConExtra = elegidas.filter((op) => op.precioExtraClp > 0);
  const sumaExtras = opcionesConExtra.reduce((acc, op) => acc + op.precioExtraClp, 0);
  const totalClp = precioBaseClp + sumaExtras;

  const nombre = nombreProducto.trim() || 'Producto';
  const partes = [
    `${nombre} ${formatearPrecioClp(precioBaseClp)}`,
    ...opcionesConExtra.map(
      (op) => `${op.nombre} ${formatearPrecioClp(op.precioExtraClp)}`,
    ),
  ];

  return {
    tipo: 'ok',
    totalClp,
    textoFormula: `${partes.join(' + ')} = ${formatearPrecioClp(totalClp)}`,
    opcionesConExtra,
  };
}
