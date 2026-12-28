import { useCallback, useEffect, useState } from 'react';

function normalizarRuta(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const sinBarraFinal = pathname.replace(/\/+$/, '');
  return sinBarraFinal || '/';
}

function leerRutaActual(): string {
  if (typeof window === 'undefined') return '/';
  return normalizarRuta(window.location.pathname);
}

function extraerTokenDesdeHash(hash: string): string | null {
  if (!hash || hash === '#') return null;
  const sinNumeral = hash.startsWith('#') ? hash.slice(1) : hash;
  const parametros = new URLSearchParams(sinNumeral);
  const token = parametros.get('token')?.trim();
  return token ? token : null;
}

export function useRuta() {
  const [ruta, setRuta] = useState<string>(leerRutaActual);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const alCambiar = () => {
      setRuta(leerRutaActual());
    };
    window.addEventListener('popstate', alCambiar);
    return () => window.removeEventListener('popstate', alCambiar);
  }, []);

  const navegar = useCallback((nuevaRuta: string, opciones?: { reemplazar?: boolean }) => {
    if (typeof window === 'undefined') return;
    const destino = normalizarRuta(nuevaRuta);
    if (opciones?.reemplazar) {
      window.history.replaceState(null, '', destino);
    } else if (leerRutaActual() !== destino) {
      window.history.pushState(null, '', destino);
    }
    setRuta(destino);
  }, []);

  return { ruta, navegar };
}

/**
 * Lee `#token=...` del fragmento de la URL, lo conserva en memoria
 * y lo limpia de la barra de direcciones con `history.replaceState`.
 */
export function useTokenFragmento(rutaActual: string): string | null {
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return extraerTokenDesdeHash(window.location.hash);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const limpiar = () => {
      const encontrado = extraerTokenDesdeHash(window.location.hash);
      if (encontrado !== null) {
        setToken(encontrado);
        const urlSinFragmento = `${window.location.pathname}${window.location.search}`;
        window.history.replaceState(window.history.state, '', urlSinFragmento);
      }
    };

    limpiar();
    window.addEventListener('hashchange', limpiar);
    return () => window.removeEventListener('hashchange', limpiar);
  }, [rutaActual]);

  return token;
}
