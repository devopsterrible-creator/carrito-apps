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
  /** Cuando es `false` (por ejemplo, mientras guarda), bloquea cierre por Escape o fondo y mantiene foco en el contenedor. */
  puedeCerrar?: boolean;
  enfocarInicialRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

/** Diálogo modal accesible de superficie sólida con foco atrapado, cierre por Escape y devolución de foco. */
export function Dialogo({
  abierto,
  titulo,
  onCerrar,
  puedeCerrar = true,
  enfocarInicialRef,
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
    if (!abierto || puedeCerrar) return;
    contenedorRef.current?.focus();
  }, [abierto, puedeCerrar]);

  useEffect(() => {
    if (!abierto) return;

    elementoPrevioRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const contenedor = contenedorRef.current;
    if (contenedor) {
      if (!puedeCerrarRef.current) {
        contenedor.focus();
      } else if (enfocarInicialRef?.current) {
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

      const actual = contenedorRef.current;
      if (!puedeCerrarRef.current) {
        evento.preventDefault();
        actual.focus();
        return;
      }

      const enfocables = obtenerElementosEnfocables(actual);
      if (enfocables.length === 0) {
        evento.preventDefault();
        actual.focus();
        return;
      }

      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const activo = document.activeElement;
      const focoFuera = !activo || !actual.contains(activo);

      if (focoFuera) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primero).focus();
        return;
      }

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
        className="w-full max-w-md rounded-tarjeta bg-superficie border border-borde shadow-panel p-5 sm:p-6 text-texto space-y-4 outline-none"
      >
        <h2 id={idTitulo} className="text-lg font-semibold text-texto">
          {titulo}
        </h2>
        {children}
      </div>
    </div>
  );
}
