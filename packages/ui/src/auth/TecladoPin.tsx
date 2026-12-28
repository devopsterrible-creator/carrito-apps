import { Delete } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

const LARGO_PIN = 4;
const FILAS_TECLADO: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export interface TecladoPinProps {
  digitos: string;
  onCambiarDigitos: (nuevos: string) => void;
  onCompletar: (pin: string) => void;
  onCancelar: () => void;
  deshabilitado?: boolean;
  /** Bloquea la captura de teclado físico cuando el diálogo no está en el paso del PIN. */
  capturarTeclado?: boolean;
}

export function TecladoPin({
  digitos,
  onCambiarDigitos,
  onCompletar,
  onCancelar,
  deshabilitado = false,
  capturarTeclado = true,
}: TecladoPinProps) {
  const digitosRef = useRef(digitos);
  const bloqueoEnvioRef = useRef(false);

  useLayoutEffect(() => {
    digitosRef.current = digitos;
    if (digitos.length < LARGO_PIN) {
      bloqueoEnvioRef.current = false;
    }
  }, [digitos]);

  const agregarDigito = (digito: string) => {
    if (deshabilitado || bloqueoEnvioRef.current) return;
    if (digitosRef.current.length >= LARGO_PIN) return;

    const siguiente = `${digitosRef.current}${digito}`;
    digitosRef.current = siguiente;
    onCambiarDigitos(siguiente);

    if (siguiente.length === LARGO_PIN) {
      bloqueoEnvioRef.current = true;
      onCompletar(siguiente);
    }
  };

  const borrarUltimo = () => {
    if (deshabilitado || bloqueoEnvioRef.current) return;
    if (digitosRef.current.length === 0) return;

    const siguiente = digitosRef.current.slice(0, -1);
    digitosRef.current = siguiente;
    onCambiarDigitos(siguiente);
  };

  useLayoutEffect(() => {
    if (!capturarTeclado) return;

    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        onCancelar();
        return;
      }
      if (deshabilitado || bloqueoEnvioRef.current) return;

      if (/^[0-9]$/.test(evento.key)) {
        evento.preventDefault();
        agregarDigito(evento.key);
      } else if (evento.key === 'Backspace') {
        evento.preventDefault();
        borrarUltimo();
      }
    };

    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  });

  const claseTeclaNumero =
    'min-h-16 min-w-16 rounded-control border border-borde-fuerte bg-superficie-sutil text-2xl font-semibold text-texto hover:bg-superficie active:bg-marca-suave outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const claseTeclaAccion =
    'min-h-16 min-w-16 rounded-control border border-borde-fuerte bg-superficie px-2 text-sm font-medium text-texto hover:bg-superficie-sutil outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-1';

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-4" aria-hidden="true">
          {Array.from({ length: LARGO_PIN }).map((_, indice) => {
            const lleno = indice < digitos.length;
            return (
              <span
                key={indice}
                className={`size-4 rounded-full border-2 ${
                  lleno
                    ? 'border-texto bg-texto'
                    : 'border-borde-fuerte bg-superficie'
                }`}
              />
            );
          })}
        </div>
        <p role="status" aria-live="polite" className="text-xs text-texto-secundario">
          {digitos.length} de {LARGO_PIN} dígitos ingresados
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {FILAS_TECLADO.flat().map((numero) => (
          <button
            key={numero}
            type="button"
            disabled={deshabilitado}
            onClick={() => agregarDigito(numero)}
            className={claseTeclaNumero}
          >
            {numero}
          </button>
        ))}

        <button
          type="button"
          disabled={deshabilitado || digitos.length === 0}
          onClick={borrarUltimo}
          className={claseTeclaAccion}
        >
          <Delete aria-hidden="true" className="size-4 shrink-0" />
          <span>Borrar</span>
        </button>

        <button
          type="button"
          disabled={deshabilitado}
          onClick={() => agregarDigito('0')}
          className={claseTeclaNumero}
        >
          0
        </button>

        <button
          type="button"
          onClick={onCancelar}
          className={claseTeclaAccion}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
