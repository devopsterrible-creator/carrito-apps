import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearServicioMenuSimulado } from './simulado';
import { ErrorMenu, type Producto, type ServicioMenu } from './tipos';
import { VistaCombos } from './VistaCombos';

function crearComboPrueba(parcial: Partial<Producto> = {}): Producto {
  return {
    id: 'combo-1',
    categoriaId: 'cat-1',
    tipo: 'combo',
    nombre: 'Combo Uno',
    descripcion: 'Promo',
    descripcionContenido: '2 completos + bebida',
    precioClp: 10900,
    fotoUrl: null,
    disponible: true,
    visible: true,
    vigencia: null,
    enVigencia: true,
    gruposIds: [],
    ...parcial,
  };
}

function crearServicioStub(sobreescribir: Partial<ServicioMenu> = {}): ServicioMenu {
  return {
    listarCategorias: vi.fn(),
    crearCategoria: vi.fn(),
    editarCategoria: vi.fn(),
    ordenarCategorias: vi.fn(),
    listarProductos: vi.fn(async () => ({ elementos: [], siguiente: null })),
    crearProducto: vi.fn(),
    editarProducto: vi.fn(),
    ordenarProductos: vi.fn(),
    cambiarDisponibilidadProducto: vi.fn(async () => undefined),
    subirFoto: vi.fn(),
    listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
    crearGrupo: vi.fn(),
    editarGrupo: vi.fn(),
    cambiarDisponibilidadOpcion: vi.fn(),
    guardarGruposDeProducto: vi.fn(),
    ...sobreescribir,
  };
}

describe('VistaCombos', () => {
  afterEach(() => {
    cleanup();
  });

  it('pide tipo combo sin categoría, recorre todas las páginas, muestra vigencia y etiqueta Fuera de vigencia', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const servicio = crearServicioMenuSimulado({
      demoraMs: 0,
      ahora: () => new Date('2026-12-28T15:00:00Z'),
    });
    const spyListar = vi.spyOn(servicio, 'listarProductos');

    try {
      render(
        <VistaCombos
          servicio={servicio}
          onNavegarPestana={vi.fn()}
          onAgregarCombo={vi.fn()}
          onEditarCombo={vi.fn()}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('Combo Demo Uno')).toBeTruthy();
        expect(screen.getByText('Combo Demo 12')).toBeTruthy();
      });

      expect(spyListar).toHaveBeenCalledWith({ tipo: 'combo', cursor: undefined });
      expect(
        screen.getByText(
          'Los combos y promociones aparecen en una lista aparte de tu carta, con su propio precio.',
        ),
      ).toBeTruthy();
      expect(screen.getAllByText('Fuera de vigencia').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Oculto').length).toBeGreaterThan(0);
      expect(screen.getByText('Lunes a viernes')).toBeTruthy();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('muestra estado vacío y estado de error con Reintentar', async () => {
    const servicioVacio = crearServicioStub();
    const { unmount } = render(
      <VistaCombos
        servicio={servicioVacio}
        onAgregarCombo={vi.fn()}
        onEditarCombo={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByText('Todavía no tienes combos ni promociones.'),
      ).toBeTruthy();
    });
    unmount();

    const listarProductos = vi
      .fn()
      .mockRejectedValueOnce(new ErrorMenu('sin_conexion'))
      .mockResolvedValueOnce({ elementos: [crearComboPrueba()], siguiente: null });
    const servicioError = crearServicioStub({ listarProductos });
    render(
      <VistaCombos
        servicio={servicioError}
        onAgregarCombo={vi.fn()}
        onEditarCombo={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => {
      expect(screen.getByText('Combo Uno')).toBeTruthy();
    });
  });

  it('CA_T03.1: combo fuera de vigencia muestra la etiqueta usando enVigencia del servidor y permite editar e interruptor', async () => {
    const comboVencido = crearComboPrueba({
      id: 'c-vencido',
      nombre: 'Combo Pasado',
      vigencia: { desde: '2026-01-01', hasta: '2026-01-10', diasSemana: [] },
      enVigencia: false,
    });
    const comboActivo = crearComboPrueba({
      id: 'c-activo',
      nombre: 'Combo Vigente',
      enVigencia: true,
    });

    const onEditarCombo = vi.fn();
    const cambiarDisponibilidadProducto = vi
      .fn()
      .mockRejectedValueOnce(new ErrorMenu('sin_conexion'))
      .mockResolvedValueOnce(undefined);

    const servicio = crearServicioStub({
      listarProductos: vi.fn(async () => ({
        elementos: [comboActivo, comboVencido],
        siguiente: null,
      })),
      cambiarDisponibilidadProducto,
    });

    render(
      <VistaCombos
        servicio={servicio}
        onAgregarCombo={vi.fn()}
        onEditarCombo={onEditarCombo}
      />,
    );

    const tarjetaVencido = (await screen.findByText('Combo Pasado')).closest('li')!;
    const tarjetaActivo = screen.getByText('Combo Vigente').closest('li')!;

    expect(within(tarjetaVencido).getByText('Fuera de vigencia')).toBeTruthy();
    expect(within(tarjetaActivo).queryByText('Fuera de vigencia')).toBeNull();

    // Editar sigue funcionando en combo fuera de vigencia
    fireEvent.click(within(tarjetaVencido).getByRole('button', { name: 'Editar Combo Pasado' }));
    expect(onEditarCombo).toHaveBeenCalledWith(comboVencido);

    // Si falla el interruptor, el error va dentro de la tarjeta del combo afectado
    const interruptor = within(tarjetaVencido).getByRole('switch', {
      name: 'Disponibilidad de Combo Pasado',
    });
    fireEvent.click(interruptor);

    await waitFor(() => {
      const alerta = within(tarjetaVencido).getByRole('alert');
      expect(alerta.textContent).toContain('Combo Pasado');
      expect(interruptor.getAttribute('aria-checked')).toBe('true');
    });
    expect(within(tarjetaActivo).queryByRole('alert')).toBeNull();

    // Al volver a tocar se limpia el error
    fireEvent.click(interruptor);
    await waitFor(() => {
      expect(within(tarjetaVencido).queryByRole('alert')).toBeNull();
    });
  });

  it('corta nombres largos sin espacios con wrap-anywhere y contenedor min-w-0', async () => {
    const nombreLargo = 'ComboSuperLargoSinEspaciosParaProbarCelular360px'.repeat(2);
    const servicio = crearServicioStub({
      listarProductos: vi.fn(async () => ({
        elementos: [crearComboPrueba({ nombre: nombreLargo })],
        siguiente: null,
      })),
    });

    render(
      <VistaCombos
        servicio={servicio}
        onAgregarCombo={vi.fn()}
        onEditarCombo={vi.fn()}
      />,
    );

    const texto = await screen.findByText(nombreLargo);
    expect(texto.className).toContain('wrap-anywhere');
    expect(texto.className).toContain('min-w-0');
    expect(texto.parentElement?.className).toContain('min-w-0');
  });
});
