import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type Ref,
} from 'react';
import {
  analizarPrecioClp,
  calcularCursorPrecio,
  formatearPrecioClp,
} from '../moneda';
import { CampoTexto } from './CampoTexto';

export interface CampoPrecioProps {
  etiqueta: string;
  valor: string;
  onCambiarValor: (nuevoValor: string) => void;
  onCambiarError?: (mensaje: string | null) => void;
  onBlur?: (evento: FocusEvent<HTMLInputElement>) => void;
  error?: string;
  name?: string;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  ariaLabel?: string;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Campo numérico reutilizable para montos enteros en pesos chilenos ($6.700).
 * Rechaza decimales y montos sobre $99.999.999 conservando el valor anterior y el cursor.
 */
export function CampoPrecio({
  etiqueta,
  valor,
  onCambiarValor,
  onCambiarError,
  onBlur,
  error,
  name,
  id,
  placeholder = 'Ej.: $6.700',
  disabled,
  required,
  ariaLabel,
  ref,
}: CampoPrecioProps) {
  const [cursorTick, setCursorTick] = useState(0);
  const cursorPendienteRef = useRef<number | null>(null);
  const inputInternoRef = useRef<HTMLInputElement | null>(null);

  const asignarRef = (el: HTMLInputElement | null) => {
    inputInternoRef.current = el;
    if (typeof ref === 'function') {
      ref(el);
    } else if (ref && 'current' in ref) {
      ref.current = el;
    }
  };

  useLayoutEffect(() => {
    if (cursorPendienteRef.current !== null && inputInternoRef.current) {
      const pos = cursorPendienteRef.current;
      cursorPendienteRef.current = null;
      inputInternoRef.current.setSelectionRange?.(pos, pos);
    }
  }, [valor, cursorTick]);

  const manejarCambio = (evento: ChangeEvent<HTMLInputElement>) => {
    const valorAntes = evento.target.value;
    const cursorAntes = evento.target.selectionStart ?? valorAntes.length;
    const analisis = analizarPrecioClp(valorAntes);

    if (!analisis.ok) {
      if (analisis.motivo === 'decimales') {
        onCambiarError?.('Ingresa el precio en pesos, sin decimales.');
      } else if (analisis.motivo === 'maximo') {
        onCambiarError?.('El precio máximo es $99.999.999.');
      }
      cursorPendienteRef.current = calcularCursorPrecio(valorAntes, cursorAntes, valor);
      setCursorTick((n) => n + 1);
      return;
    }

    const valorDespues = analisis.valor === null ? '' : formatearPrecioClp(analisis.valor);
    cursorPendienteRef.current = valorDespues
      ? calcularCursorPrecio(valorAntes, cursorAntes, valorDespues)
      : null;
    onCambiarValor(valorDespues);
    setCursorTick((n) => n + 1);

    if (error) {
      onCambiarError?.(null);
    }
  };

  return (
    <CampoTexto
      ref={asignarRef}
      id={id}
      name={name}
      etiqueta={etiqueta}
      aria-label={ariaLabel}
      type="text"
      inputMode="numeric"
      placeholder={placeholder}
      tamano="md"
      value={valor}
      error={error}
      onChange={manejarCambio}
      onBlur={onBlur}
      disabled={disabled}
      required={required}
    />
  );
}
