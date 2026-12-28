import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';

function obtenerElementosEnfocables(contenedor: HTMLElement): HTMLElement[] {
  const selector = [
    'button:not([disabled])',
    '[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(contenedor.querySelectorAll<HTMLElement>(selector));
}

export interface DialogoProps {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  /** Cuando es `false` (por ejemplo, mientras guarda), bloquea cierre por Escape o fondo. */
  puedeCerrar?: boolean;
  enfocarInicialRef?: RefObject<HTMLElement | null>;
  vidrio?: boolean;
  children: ReactNode;
}

/** Diálogo modal accesible con foco atrapado, cierre por Escape y devolución de foco. */
export function Dialogo({
  abierto,
  titulo,
  onCerrar,
  puedeCerrar = true,
  enfocarInicialRef,
  vidrio = true,
  children,
}: DialogoProps) {
  const idTitulo = useId();
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const elementoPrevioRef = useRef<HTMLElement | null>(null);
  const onCerrarRef = useRef(onCerrar);
  const puedeCerrarRef = useRef(puedeCerrar);

  useEffect(() => {
    onCerrarRef.current = onCerrar;
    puedeCerrarRef.current = puedeCerrar;
  }, [onCerrar, puedeCerrar]);

  useEffect(() => {
    if (!abierto) return;

    elementoPrevioRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const contenedor = contenedorRef.current;
    if (contenedor) {
      if (enfocarInicialRef?.current) {
        enfocarInicialRef.current.focus();
      } else {
        const enfocables = obtenerElementosEnfocables(contenedor);
        if (enfocables.length > 0) {
          enfocables[0].focus();
        } else {
          contenedor.focus();
        }
      }
    }

    const manejarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        if (puedeCerrarRef.current) {
          evento.preventDefault();
          onCerrarRef.current();
        }
        return;
      }
      if (evento.key !== 'Tab' || !contenedorRef.current) return;

      const enfocables = obtenerElementosEnfocables(contenedorRef.current);
      if (enfocables.length === 0) {
        evento.preventDefault();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const activo = document.activeElement;

      if (evento.shiftKey && activo === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && activo === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };

    window.addEventListener('keydown', manejarTecla);
    return () => {
      window.removeEventListener('keydown', manejarTecla);
      const previo = elementoPrevioRef.current;
      elementoPrevioRef.current = null;
      if (previo && previo.isConnected) {
        previo.focus();
      }
    };
  }, [abierto, enfocarInicialRef]);

  if (!abierto) return null;

  const clasesSuperficie = vidrio
    ? 'superficie-vidrio border border-borde'
    : 'bg-superficie border-2 border-borde-fuerte';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-texto/50 p-4"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && puedeCerrarRef.current) {
          onCerrarRef.current();
        }
      }}
    >
      <div
        ref={contenedorRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className={`w-full max-w-md rounded-tarjeta p-5 sm:p-6 text-texto space-y-4 outline-none ${clasesSuperficie}`}
      >
        <h2 id={idTitulo} className="text-lg font-semibold text-texto">
          {titulo}
        </h2>
        {children}
      </div>
    </div>
  );
}
