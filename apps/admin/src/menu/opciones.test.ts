import { describe, expect, it, vi } from 'vitest';
import {
  calcularVistaPreviaPrecio,
  describirReglaSeleccion,
  formatearPrecioExtra,
} from './opciones';
import { buscarEnPaginas, cargarTodasPaginas, type GrupoOpciones } from './tipos';

const GRUPO_TAMANO: GrupoOpciones = {
  id: 'g-tamano',
  nombre: 'Tamaño',
  minSeleccion: 1,
  maxSeleccion: 1,
  opciones: [
    { id: 'o-normal', nombre: 'Normal', precioExtraClp: 0, disponible: true },
    { id: 'o-grande', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
  ],
};

const GRUPO_AGREGADOS: GrupoOpciones = {
  id: 'g-agregados',
  nombre: 'Agregados',
  minSeleccion: 0,
  maxSeleccion: 3,
  opciones: [
    { id: 'o-palta', nombre: 'Palta extra', precioExtraClp: 800, disponible: true },
    { id: 'o-queso', nombre: 'Queso', precioExtraClp: 600, disponible: true },
  ],
};

describe('Reglas y vista previa de opciones', () => {
  it('describe las reglas de selección en palabras', () => {
    expect(describirReglaSeleccion(0, 1)).toBe('Opcional, hasta 1');
    expect(describirReglaSeleccion(0, 3)).toBe('Opcional, hasta 3');
    expect(describirReglaSeleccion(1, 1)).toBe('Obligatorio, elige 1');
    expect(describirReglaSeleccion(2, 2)).toBe('Obligatorio, elige 2');
    expect(describirReglaSeleccion(1, 3)).toBe('Obligatorio, de 1 a 3');
  });

  it('formatea precios extra como +$500 o Sin costo', () => {
    expect(formatearPrecioExtra(0)).toBe('Sin costo');
    expect(formatearPrecioExtra(500)).toBe('+$500');
    expect(formatearPrecioExtra(1200)).toBe('+$1.200');
  });

  it('CA_T02.1: calcula vista previa sumando una opción de ejemplo con precio extra', () => {
    const resultado = calcularVistaPreviaPrecio({
      nombreProducto: 'Completo italiano',
      precioBaseClp: 6700,
      grupos: [GRUPO_TAMANO, GRUPO_AGREGADOS],
    });

    expect(resultado.tipo).toBe('ok');
    if (resultado.tipo !== 'ok') return;
    expect(resultado.totalClp).toBe(7500);
    expect(resultado.textoFormula).toBe(
      'Completo italiano $6.700 + Palta extra $800 = $7.500',
    );
  });

  it('toma las primeras opciones disponibles de grupos obligatorios y suma su extra', () => {
    const tamanoPagado: GrupoOpciones = {
      ...GRUPO_TAMANO,
      opciones: [
        { id: 'o-grande', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
      ],
    };

    const resultado = calcularVistaPreviaPrecio({
      nombreProducto: 'Completo italiano',
      precioBaseClp: 6700,
      grupos: [tamanoPagado],
    });

    expect(resultado.tipo).toBe('ok');
    if (resultado.tipo !== 'ok') return;
    expect(resultado.totalClp).toBe(7700);
    expect(resultado.textoFormula).toBe(
      'Completo italiano $6.700 + Grande $1.000 = $7.700',
    );
  });

  it('avisa cuando un grupo obligatorio no tiene suficientes opciones disponibles', () => {
    const agotado: GrupoOpciones = {
      ...GRUPO_TAMANO,
      opciones: [
        { id: 'o-normal', nombre: 'Normal', precioExtraClp: 0, disponible: false },
        { id: 'o-grande', nombre: 'Grande', precioExtraClp: 1000, disponible: false },
      ],
    };

    const resultado = calcularVistaPreviaPrecio({
      nombreProducto: 'Completo italiano',
      precioBaseClp: 6700,
      grupos: [agotado],
    });

    expect(resultado).toEqual({
      tipo: 'imposible',
      mensaje: 'Con las opciones agotadas de Tamaño, este producto no se puede pedir.',
    });
  });

  it('corta la paginación con error si el servidor repite un cursor', async () => {
    const obtenerTodas = vi.fn(async () => ({
      elementos: [{ id: '1' }],
      siguiente: 'cursor-repetido',
    }));

    await expect(cargarTodasPaginas(obtenerTodas)).rejects.toThrow();
    expect(obtenerTodas).toHaveBeenCalledTimes(2);

    const obtenerBusqueda = vi.fn(async () => ({
      elementos: [{ id: '1' }],
      siguiente: 'cursor-repetido',
    }));

    await expect(
      buscarEnPaginas(obtenerBusqueda, (item) => item.id === 'no-existe'),
    ).rejects.toThrow();
    expect(obtenerBusqueda).toHaveBeenCalledTimes(2);
  });
});
