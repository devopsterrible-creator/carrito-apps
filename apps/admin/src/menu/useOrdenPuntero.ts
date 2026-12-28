import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

export function moverElemento<T>(lista: readonly T[], desde: number, hasta: number): T[] {
  if (desde === hasta || desde < 0 || hasta < 0 || desde >= lista.length || hasta >= lista.length) {
    return [...lista];
  }
  const copia = [...lista];
  const [movido] = copia.splice(desde, 1);
  copia.splice(hasta, 0, movido);
  return copia;
}

export interface OpcionesUseOrdenPuntero<T extends { id: string; nombre: string }> {
  items: T[];
  onReordenarLocal: (nuevos: T[]) => void;
  onConfirmarOrden: (ids: string[]) => void;
  onAnunciar: (mensaje: string) => void;
}

/**
 * Reordenamiento con eventos de puntero (mouse y dedo, sin drag nativo HTML)
 * y teclado (ArrowUp / ArrowDown) sobre el botón de agarre.
 */
export function useOrdenPuntero<T extends { id: string; nombre: string }>({
  items,
  onReordenarLocal,
  onConfirmarOrden,
  onAnunciar,
}: OpcionesUseOrdenPuntero<T>) {
  const [arrastrandoId, setArrastrandoId] = useState<string | null>(null);
  const itemsRef = useRef(items);
  const botonesRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const filasRef = useRef<Map<string, HTMLElement>>(new Map());
  const estadoArrastreRef = useRef<{
    id: string;
    indiceActual: number;
    pointerId: number;
    cambio: boolean;
  } | null>(null);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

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

  const manejarKeyDown = (indice: number) => (evento: KeyboardEvent<HTMLButtonElement>) => {
    if (evento.key !== 'ArrowUp' && evento.key !== 'ArrowDown') return;
    evento.preventDefault();

    const actual = itemsRef.current;
    const destino = evento.key === 'ArrowUp' ? indice - 1 : indice + 1;
    if (destino < 0 || destino >= actual.length) return;

    const item = actual[indice];
    const nuevos = moverElemento(actual, indice, destino);
    itemsRef.current = nuevos;
    onReordenarLocal(nuevos);
    onConfirmarOrden(nuevos.map((x) => x.id));
    onAnunciar(`${item.nombre}, posición ${destino + 1} de ${nuevos.length}`);

    requestAnimationFrame(() => {
      botonesRef.current.get(item.id)?.focus();
    });
  };

  const manejarPointerDown = (indice: number) => (evento: PointerEvent<HTMLButtonElement>) => {
    if (evento.button !== 0 && evento.pointerType === 'mouse') return;
    const item = itemsRef.current[indice];
    if (!item) return;

    evento.preventDefault();
    evento.stopPropagation();
    evento.currentTarget.setPointerCapture?.(evento.pointerId);

    estadoArrastreRef.current = {
      id: item.id,
      indiceActual: indice,
      pointerId: evento.pointerId,
      cambio: false,
    };
    setArrastrandoId(item.id);
  };

  const manejarPointerMove = (evento: PointerEvent<HTMLButtonElement>) => {
    const arrastre = estadoArrastreRef.current;
    if (!arrastre || arrastre.pointerId !== evento.pointerId) return;

    const lista = itemsRef.current;
    const y = evento.clientY;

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
      onReordenarLocal(nuevos);
    }
  };

  const finalizarArrastre = (evento: PointerEvent<HTMLButtonElement>) => {
    const arrastre = estadoArrastreRef.current;
    if (!arrastre || arrastre.pointerId !== evento.pointerId) return;

    evento.currentTarget.releasePointerCapture?.(evento.pointerId);
    const cambio = arrastre.cambio;
    const id = arrastre.id;
    const posicionFinal = arrastre.indiceActual;
    estadoArrastreRef.current = null;
    setArrastrandoId(null);

    if (cambio) {
      const listaFinal = itemsRef.current;
      const item = listaFinal.find((x) => x.id === id);
      if (item) {
        onAnunciar(`${item.nombre}, posición ${posicionFinal + 1} de ${listaFinal.length}`);
      }
      onConfirmarOrden(listaFinal.map((x) => x.id));
    }
  };

  return {
    arrastrandoId,
    registrarBoton,
    registrarFila,
    obtenerPropsAgarre: (indice: number) => ({
      onKeyDown: manejarKeyDown(indice),
      onPointerDown: manejarPointerDown(indice),
      onPointerMove: manejarPointerMove,
      onPointerUp: finalizarArrastre,
      onPointerCancel: finalizarArrastre,
    }),
  };
}
