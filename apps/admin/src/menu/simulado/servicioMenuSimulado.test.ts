import { describe, expect, it } from 'vitest';
import { crearServicioMenuSimulado } from './servicioMenuSimulado';

describe('servicioMenuSimulado (combos y vigencia en America/Santiago)', () => {
  it('incluye el último día y excluye el día siguiente', async () => {
    // 2027-01-31 15:00 UTC = 2027-01-31 12:00 en Santiago (verano UTC-3)
    const ultimoDia = new Date('2027-01-31T15:00:00Z');
    const servicioUltimo = crearServicioMenuSimulado({
      demoraMs: 0,
      ahora: () => ultimoDia,
    });
    const creado = await servicioUltimo.crearProducto({
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Enero',
      precioClp: 8900,
      visible: true,
      descripcion: null,
      descripcionContenido: '2 completos + bebida',
      vigencia: { desde: '2027-01-01', hasta: '2027-01-31', diasSemana: [] },
    });
    expect(creado.enVigencia).toBe(true);

    // 2027-02-01 15:00 UTC = 2027-02-01 12:00 en Santiago
    const diaSiguiente = new Date('2027-02-01T15:00:00Z');
    const servicioSiguiente = crearServicioMenuSimulado({
      demoraMs: 0,
      ahora: () => diaSiguiente,
    });
    const creadoFuera = await servicioSiguiente.crearProducto({
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Enero',
      precioClp: 8900,
      visible: true,
      descripcion: null,
      descripcionContenido: '2 completos + bebida',
      vigencia: { desde: '2027-01-01', hasta: '2027-01-31', diasSemana: [] },
    });
    expect(creadoFuera.enVigencia).toBe(false);
  });

  it('respeta el día de la semana en America/Santiago y el cambio de día respecto a UTC', async () => {
    // 2027-02-01T01:30:00Z = lunes 1 feb en UTC, pero DOMINGO 31 ene 22:30 en Santiago (UTC-3).
    const domingoNocheSantiago = new Date('2027-02-01T01:30:00Z');
    const servicio = crearServicioMenuSimulado({
      demoraMs: 0,
      ahora: () => domingoNocheSantiago,
    });

    const soloLunesAViernes = await servicio.crearProducto({
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Semana',
      precioClp: 7500,
      visible: true,
      descripcion: null,
      descripcionContenido: '1 sándwich + bebida',
      vigencia: { desde: null, hasta: null, diasSemana: [1, 2, 3, 4, 5] },
    });
    expect(soloLunesAViernes.enVigencia).toBe(false);

    const soloDomingo = await servicio.crearProducto({
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Domingo',
      precioClp: 7900,
      visible: true,
      descripcion: null,
      descripcionContenido: '2 sándwiches + papas',
      vigencia: { desde: null, hasta: '2027-01-31', diasSemana: [7] },
    });
    expect(soloDomingo.enVigencia).toBe(true);
  });

  it('trae 12 combos paginados de a 10 y Falla de prueba rechaza disponibilidad, grupos y foto', async () => {
    const servicio = crearServicioMenuSimulado({
      demoraMs: 0,
      ahora: () => new Date('2026-12-28T15:00:00Z'),
    });

    const pag1 = await servicio.listarProductos({ tipo: 'combo' });
    expect(pag1.elementos).toHaveLength(10);
    expect(pag1.siguiente).not.toBeNull();
    const pag2 = await servicio.listarProductos({
      tipo: 'combo',
      cursor: pag1.siguiente!,
    });
    expect(pag2.elementos).toHaveLength(2);
    expect(pag2.siguiente).toBeNull();

    const todos = [...pag1.elementos, ...pag2.elementos];
    expect(todos.some((c) => c.enVigencia === false)).toBe(true);
    expect(todos.some((c) => c.visible === false)).toBe(true);
    expect(todos.some((c) => c.disponible === false)).toBe(true);
    expect(todos.some((c) => c.vigencia === null)).toBe(true);

    const falla = todos.find((c) => c.nombre === 'Falla de prueba');
    expect(falla).toBeTruthy();
    await expect(
      servicio.cambiarDisponibilidadProducto(falla!.id, false),
    ).rejects.toThrow(/sin_conexion/);
    await expect(
      servicio.guardarGruposDeProducto(falla!.id, ['grp-1']),
    ).rejects.toThrow(/sin_conexion/);
    await expect(
      servicio.subirFoto(
        falla!.id,
        new Blob(['x'], { type: 'image/png' }),
      ),
    ).rejects.toThrow(/sin_conexion/);
  });
});
