import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormularioGrupoOpciones } from './FormularioGrupoOpciones';
import type { CambioGrupoOpciones, GrupoOpciones, ServicioMenu } from './tipos';

function crearServicioStub(sobreescribir: Partial<ServicioMenu> = {}): ServicioMenu {
  return {
    listarCategorias: vi.fn(),
    crearCategoria: vi.fn(),
    editarCategoria: vi.fn(),
    ordenarCategorias: vi.fn(),
    listarProductos: vi.fn(),
    crearProducto: vi.fn(),
    editarProducto: vi.fn(),
    ordenarProductos: vi.fn(),
    cambiarDisponibilidadProducto: vi.fn(),
    subirFoto: vi.fn(),
    listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
    crearGrupo: vi.fn(async (datos: CambioGrupoOpciones) => ({
      id: 'grp-nuevo',
      ...datos,
      opciones: datos.opciones.map((op, i) => ({
        id: `op-nueva-${i + 1}`,
        nombre: op.nombre,
        precioExtraClp: op.precioExtraClp,
        disponible: true,
      })),
    })),
    editarGrupo: vi.fn(async (id: string, datos: CambioGrupoOpciones) => ({
      id,
      ...datos,
      opciones: datos.opciones.map((op, i) => ({
        id: op.id ?? `op-nueva-${i + 1}`,
        nombre: op.nombre,
        precioExtraClp: op.precioExtraClp,
        disponible: true,
      })),
    })),
    cambiarDisponibilidadOpcion: vi.fn(),
    guardarGruposDeProducto: vi.fn(),
    ...sobreescribir,
  };
}

describe('FormularioGrupoOpciones', () => {
  afterEach(() => {
    cleanup();
  });

  it('parte con mínimo 0, máximo 1 y una opción vacía, valida duplicados y envía precio extra 0 si está vacío', async () => {
    const servicio = crearServicioStub();
    const onGuardado = vi.fn();

    render(
      <FormularioGrupoOpciones
        modo="crear"
        servicio={servicio}
        onGuardado={onGuardado}
        onCancelar={vi.fn()}
      />,
    );

    expect((screen.getByLabelText('Mínimo a elegir') as HTMLInputElement).value).toBe('0');
    expect((screen.getByLabelText('Máximo a elegir') as HTMLInputElement).value).toBe('1');
    expect(screen.getByText('Opcional, hasta 1')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Nombre del grupo'), {
      target: { value: 'Extras' },
    });
    const primerNombre = screen.getByLabelText('Nombre de opción 1');
    fireEvent.change(primerNombre, { target: { value: 'Queso' } });

    // Agrega segunda opción y comprueba foco automático
    fireEvent.click(screen.getByRole('button', { name: 'Agregar opción' }));
    const segundoNombre = screen.getByLabelText('Nombre de opción 2');
    expect(document.activeElement).toBe(segundoNombre);

    // Duplicado sin distinguir mayúsculas ni espacios
    fireEvent.change(segundoNombre, { target: { value: '  queso ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear grupo' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/repetid/i);
    });
    expect(servicio.crearGrupo).not.toHaveBeenCalled();

    // Corrige nombre, cambia máximo a 2 y guarda (precio extra vacío -> 0)
    fireEvent.change(segundoNombre, { target: { value: 'Palta' } });
    fireEvent.change(screen.getByLabelText('Precio extra de opción 2'), {
      target: { value: '800' },
    });
    fireEvent.change(screen.getByLabelText('Máximo a elegir'), {
      target: { value: '2' },
    });
    expect(screen.getByText('Opcional, hasta 2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Crear grupo' }));

    await waitFor(() => {
      expect(servicio.crearGrupo).toHaveBeenCalledWith({
        nombre: 'Extras',
        minSeleccion: 0,
        maxSeleccion: 2,
        opciones: [
          { id: null, nombre: 'Queso', precioExtraClp: 0 },
          { id: null, nombre: 'Palta', precioExtraClp: 800 },
        ],
      });
      expect(onGuardado).toHaveBeenCalledTimes(1);
    });
  });

  it('al editar conserva ids existentes, avisa al quitar una guardada y permite deshacer', async () => {
    const grupo: GrupoOpciones = {
      id: 'grp-tamano',
      nombre: 'Tamaño',
      minSeleccion: 1,
      maxSeleccion: 1,
      opciones: [
        { id: 'op-normal', nombre: 'Normal', precioExtraClp: 0, disponible: true },
        { id: 'op-grande', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
      ],
    };
    const servicio = crearServicioStub();

    render(
      <FormularioGrupoOpciones
        modo="editar"
        grupoInicial={grupo}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    // Quitar opción guardada "Grande"
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Grande' }));
    expect(
      screen.getByText(
        'Al guardar, Grande ya no se podrá elegir en los productos que usan este grupo.',
      ),
    ).toBeTruthy();

    // Deshacer la restaura
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer quitar Grande' }));
    expect(screen.getByDisplayValue('Grande')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => {
      expect(servicio.editarGrupo).toHaveBeenCalledWith('grp-tamano', {
        nombre: 'Tamaño',
        minSeleccion: 1,
        maxSeleccion: 1,
        opciones: [
          { id: 'op-normal', nombre: 'Normal', precioExtraClp: 0 },
          { id: 'op-grande', nombre: 'Grande', precioExtraClp: 1000 },
        ],
      });
    });
  });

  it('al deshacer varias opciones quitadas (en mismo orden, inverso o tras mover/agregar) restaura el orden relativo sin duplicar ni perder ninguna', async () => {
    const leerNombres = () =>
      screen
        .getAllByLabelText(/^Nombre de opción /)
        .map((el) => (el as HTMLInputElement).value);

    const grupo: GrupoOpciones = {
      id: 'grp-agregados',
      nombre: 'Agregados',
      minSeleccion: 0,
      maxSeleccion: 3,
      opciones: [
        { id: 'op-palta', nombre: 'Palta extra', precioExtraClp: 800, disponible: true },
        { id: 'op-queso', nombre: 'Queso', precioExtraClp: 600, disponible: true },
        { id: 'op-tocino', nombre: 'Tocino', precioExtraClp: 900, disponible: true },
      ],
    };

    // Caso 1: mismo orden (quita Palta extra, quita Queso, deshace Palta extra, deshace Queso)
    const { unmount } = render(
      <FormularioGrupoOpciones
        modo="editar"
        grupoInicial={grupo}
        servicio={crearServicioStub()}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Quitar Palta extra' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Queso' }));
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer quitar Palta extra' }));
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer quitar Queso' }));
    expect(leerNombres()).toEqual(['Palta extra', 'Queso', 'Tocino']);
    unmount();

    // Caso 2: orden inverso
    const { unmount: unmount2 } = render(
      <FormularioGrupoOpciones
        modo="editar"
        grupoInicial={grupo}
        servicio={crearServicioStub()}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Quitar Palta extra' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Queso' }));
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer quitar Queso' }));
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer quitar Palta extra' }));
    expect(leerNombres()).toEqual(['Palta extra', 'Queso', 'Tocino']);
    unmount2();

    // Caso 3: después de mover Tocino y agregar una opción nueva
    render(
      <FormularioGrupoOpciones
        modo="editar"
        grupoInicial={grupo}
        servicio={crearServicioStub()}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Quitar Queso' }));
    fireEvent.keyDown(screen.getByRole('button', { name: /Mover Tocino/i }), {
      key: 'ArrowUp',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar opción' }));
    fireEvent.change(screen.getByLabelText('Nombre de opción 3'), {
      target: { value: 'Huevo' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Deshacer quitar Queso' }));

    const finales = leerNombres();
    expect(finales).toHaveLength(4);
    expect(new Set(finales).size).toBe(4);
    expect(finales).toContain('Palta extra');
    expect(finales).toContain('Queso');
    expect(finales).toContain('Tocino');
    expect(finales).toContain('Huevo');
  });
});
