import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useRuta, useTokenFragmento } from './ruta';

describe('Hook de rutas y token en fragmento', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('navega con pushState y reacciona a popstate', () => {
    const { result } = renderHook(() => useRuta());
    expect(result.current.ruta).toBe('/');

    act(() => {
      result.current.navegar('/carta');
    });
    expect(window.location.pathname).toBe('/carta');
    expect(result.current.ruta).toBe('/carta');

    act(() => {
      window.history.replaceState(null, '', '/pedidos');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.ruta).toBe('/pedidos');
  });

  it('lee #token= del fragmento, lo guarda en memoria y lo limpia de la URL', () => {
    window.history.replaceState(null, '', '/restablecer#token=valido');

    const { result } = renderHook(() => useTokenFragmento('/restablecer'));

    expect(result.current).toBe('valido');
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/restablecer');
  });
});
