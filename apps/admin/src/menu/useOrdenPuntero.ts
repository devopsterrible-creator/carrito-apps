import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

const ZONA_AUTOSCROLL_PX = 64;
const PASO_AUTOSCROLL_PX = 14;

export function moverElemento<T>(lista: readonly T[], desde: number, hasta: number): T[] {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= lista.length || hasta >= lista.length) {
    return [...lista];
  }
  const copia = [...lista];
  const [movido] = copia.splice(desde, 1);
  copia.splice(hasta, 0, movido);
  return copia;
}

function buscarContenedorDesplazable(elemento: HTMLElement | null): HTMLElement | null {
  let actual = elemento?.parentElement ?? null;
  while (actual && actual !== document.body && actual !== document.documentElement) {
    const estilos = window.getComputedStyle(actual);
    const desplazaY = estilos.overflowY === 'auto' || estilos.overflowY === 'scroll';
    if (desplazaY && actual.scrollHeight > actual.clientHeight) {
      return actual;
    }
    actual = actual.parentElement;
  }
  return null;
}

export interface OpcionesUseOrdenPuntero<T extends { id: string; nombre: string }> {
  items: T[];
  onReordenarLocal: (nuevos: T[]) => void;
  onConfirmarOrden: (ids: string[]) => void;
  onAnunciar: (mensaje: string) => void;
}

/**
 * Reordenamiento con eventos de puntero escuchados en `window` (mouse y dedo, sin drag nativo HTML)
 * y teclado (`ArrowUp` / `ArrowDown`) sobre el botón de agarre.
 */
export function useOrdenPuntero<T extends { id: string; nombre: string }>({
  items,
  onReordenarLocal,
  onConfirmarOrden,
  onAnunciar,
}: OpcionesUseOrdenPuntero<T>) {
  const [arrastrandoId, setArrastrandoId] = useState<string | null>(null);
  const itemsRef = useRef(items);
  const onReordenarLocalRef = useRef(onReordenarLocal);
  const onConfirmarOrdenRef = useRef(onConfirmarOrden);
  const onAnunciarRef = useRef(onAnunciar);
  const botonesRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const filasRef = useRef<Map<string, HTMLElement>>(new Map());
  const rafAutoScrollRef = useRef<number | null>(null);
  const listenersActivosRef = useRef<(() => void) | null>(null);
  const estadoArrastreRef = useRef<{
    id: string;
    indiceActual: number;
    pointerId: number;
    cambio: boolean;
    ordenInicial: T[];
    ultimoY: number;
    contenedorScroll: HTMLElement | null;
  } | null>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    onReordenarLocalRef.current = onReordenarLocal;
    onConfirmarOrdenRef.current = onConfirmarOrden;
    onAnunciarRef.current = onAnunciar;
  }, [onAnunciar, onConfirmarOrden, onReordenarLocal]);

  const detenerAutoScroll = useCallback(() => {
    if (rafAutoScrollRef.current !== null) {
      cancelAnimationFrame(rafAutoScrollRef.current);
      rafAutoScrollRef.current = null;
    }
  }, []);

  const limpiarListeners = useCallback(() => {
    detenerAutoScroll();
    listenersActivosRef.current?.();
    listenersActivosRef.current = null;
  }, [detenerAutoScroll]);

  useEffect(() => {
    return () => {
      limpiarListeners();
      estadoArrastreRef.current = null;
    };
  }, [limpiarListeners]);

  const recalcularPosicion = useCallback((y: number) => {
    const arrastre = estadoArrastreRef.current;
    if (!arrastre) return;

    const lista = itemsRef.current;
    let nuevoIndice = arrastre.indiceActual;
    for (let i = 0; i < lista.length; i += 1) {
      if (i === arrastre.indiceActual) continue;
      const el = filasRef.current.get(lista[i].id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const centro = rect.top + rect.height / 2;
      if (i < arrastre.indiceActual && y < centro) {
        nuevoIndice = i;
        break;
      }
      if (i > arrastre.indiceActual && y > centro) {
        nuevoIndice = i;
      }
    }

    if (nuevoIndice !== arrastre.indiceActual) {
      const nuevos = moverElemento(lista, arrastre.indiceActual, nuevoIndice);
      itemsRef.current = nuevos;
      arrastre.indiceActual = nuevoIndice;
      arrastre.cambio = true;
      onReordenarLocalRef.current(nuevos);
    }
  }, []);

  const ejecutarAutoScroll = useCallback(() => {
    const arrastre = estadoArrastreRef.current;
    if (!arrastre) {
      rafAutoScrollRef.current = null;
      return;
    }

    const contenedor = arrastre.contenedorScroll;
    const limiteSup = contenedor ? contenedor.getBoundingClientRect().top : 0;
    const limiteInf = contenedor
      ? contenedor.getBoundingClientRect().bottom
      : window.innerHeight;
    const y = arrastre.ultimoY;

    let delta = 0;
    if (y < limiteSup + ZONA_AUTOSCROLL_PX) {
      delta = -PASO_AUTOSCROLL_PX;
    } else if (y > limiteInf - ZONA_AUTOSCROLL_PX) {
      delta = PASO_AUTOSCROLL_PX;
    }

    if (delta !== 0) {
      if (contenedor) {
        const antes = contenedor.scrollTop;
        contenedor.scrollTop += delta;
        if (contenedor.scrollTop !== antes) {
          recalcularPosicion(y);
        }
      } else {
        const antes = window.scrollY;
        window.scrollBy(0, delta);
        if (window.scrollY !== antes) {
          recalcularPosicion(y);
        }
      }
      rafAutoScrollRef.current = requestAnimationFrame(ejecutarAutoScroll);
    } else {
      rafAutoScrollRef.current = null;
    }
  }, [recalcularPosicion]);

  const registrarBoton = (id: string) => (el: HTMLButtonElement | null) => {
    if (el) {
      botonesRef.current.set(id, el);
    } else {
      botonesRef.current.delete(id);
    }
  };

  const registrarFila = (id: string) => (el: HTMLElement | null) => {
    if (el) {
      filasRef.current.set(id, el);
    } else {
      filasRef.current.delete(id);
    }
  };

  const manejarKeyDown =
    (indice: number) => (evento: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (evento.key !== 'ArrowUp' && evento.key !== 'ArrowDown') return;
      evento.preventDefault();

      const actual = itemsRef.current;
      const destino = evento.key === 'ArrowUp' ? indice - 1 : indice + 1;
      if (destino < 0 || destino >= actual.length) return;

      const item = actual[indice];
      const nuevos = moverElemento(actual, indice, destino);
      itemsRef.current = nuevos;
      onReordenarLocalRef.current(nuevos);
      onConfirmarOrdenRef.current(nuevos.map((x) => x.id));
      onAnunciarRef.current(`${item.nombre}, posición ${destino + 1} de ${nuevos.length}`);

      requestAnimationFrame(() => {
        botonesRef.current.get(item.id)?.focus();
      });
    };

  const manejarPointerDown =
    (indice: number) => (evento: ReactPointerEvent<HTMLButtonElement>) => {
      if (evento.button !== 0 && evento.pointerType === 'mouse') return;
      const item = itemsRef.current[indice];
      if (!item) return;

      evento.preventDefault();
      evento.stopPropagation();
      limpiarListeners();

      const fila = filasRef.current.get(item.id) ?? evento.currentTarget;
      const pointerId = evento.pointerId;

      estadoArrastreRef.current = {
        id: item.id,
        indiceActual: indice,
        pointerId,
        cambio: false,
        ordenInicial: [...itemsRef.current],
        ultimoY: evento.clientY,
        contenedorScroll: buscarContenedorDesplazable(fila),
      };
      setArrastrandoId(item.id);

      const alMover = (e: PointerEvent) => {
        const arrastre = estadoArrastreRef.current;
        if (!arrastre || e.pointerId !== arrastre.pointerId) return;
        arrastre.ultimoY = e.clientY;
        recalcularPosicion(e.clientY);
        if (rafAutoScrollRef.current === null && typeof requestAnimationFrame === 'function') {
          rafAutoScrollRef.current = requestAnimationFrame(ejecutarAutoScroll);
        }
      };

      const finalizar = (cancelado: boolean) => (e: PointerEvent) => {
        const arrastre = estadoArrastreRef.current;
        if (!arrastre || e.pointerId !== arrastre.pointerId) return;

        limpiarListeners();
        estadoArrastreRef.current = null;
        setArrastrandoId(null);

        if (cancelado) {
          itemsRef.current = arrastre.ordenInicial;
          onReordenarLocalRef.current(arrastre.ordenInicial);
          return;
        }

        if (arrastre.cambio) {
          const listaFinal = itemsRef.current;
          const movido = listaFinal.find((x) => x.id === arrastre.id);
          if (movido) {
            onAnunciarRef.current(
              `${movido.nombre}, posición ${arrastre.indiceActual + 1} de ${listaFinal.length}`,
            );
          }
          onConfirmarOrdenRef.current(listaFinal.map((x) => x.id));
        }

        botonesRef.current.get(arrastre.id)?.focus();
      };

      const alSoltar = finalizar(false);
      const alCancelar = finalizar(true);

      window.addEventListener('pointermove', alMover);
      window.addEventListener('pointerup', alSoltar);
      window.addEventListener('pointercancel', alCancelar);

      listenersActivosRef.current = () => {
        window.removeEventListener('pointermove', alMover);
        window.removeEventListener('pointerup', alSoltar);
        window.removeEventListener('pointercancel', alCancelar);
      };
    };

  return {
    arrastrandoId,
    registrarBoton,
    registrarFila,
    obtenerPropsAgarre: (indice: number) => ({
      onKeyDown: manejarKeyDown(indice),
      onPointerDown: manejarPointerDown(indice),
    }),
  };
}
