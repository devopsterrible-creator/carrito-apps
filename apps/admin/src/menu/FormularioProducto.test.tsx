import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormularioProducto } from './FormularioProducto';
import * as fotoModulo from './foto';
import { ErrorMenu, type Categoria, type Producto, type ServicioMenu } from './tipos';

const CATEGORIAS: Categoria[] = [
  { id: 'cat-1', nombre: 'Sándwiches', visible: true },
  { id: 'cat-2', nombre: 'Bebidas', visible: true },
];

function crearServicioStub(sobreescribir: Partial<ServicioMenu> = {}): ServicioMenu {
  return {
    listarCategorias: vi.fn(async () => ({ elementos: CATEGORIAS, siguiente: null })),
    crearCategoria: vi.fn(),
    editarCategoria: vi.fn(),
    ordenarCategorias: vi.fn(),
    listarProductos: vi.fn(async () => ({ elementos: [], siguiente: null })),
    crearProducto: vi.fn(async (datos) => ({
      id: 'prod-nuevo',
      ...datos,
      descripcion: datos.descripcion ?? null,
      descripcionContenido: datos.descripcionContenido ?? null,
      vigencia: datos.vigencia ?? null,
      fotoUrl: null,
      disponible: true,
      enVigencia: true,
      gruposIds: [],
    })),
    editarProducto: vi.fn(async (id, datos) => ({
      id,
      ...datos,
      descripcion: datos.descripcion ?? null,
      descripcionContenido: datos.descripcionContenido ?? null,
      vigencia: datos.vigencia ?? null,
      fotoUrl: null,
      disponible: true,
      enVigencia: true,
      gruposIds: [],
    })),
    ordenarProductos: vi.fn(),
    cambiarDisponibilidadProducto: vi.fn(),
    subirFoto: vi.fn(async () => ({ fotoUrl: 'data:image/webp;base64,AAA=' })),
    listarGrupos: vi.fn(async () => ({ elementos: [], siguiente: null })),
    crearGrupo: vi.fn(),
    editarGrupo: vi.fn(),
    cambiarDisponibilidadOpcion: vi.fn(),
    guardarGruposDeProducto: vi.fn(async () => undefined),
    ...sobreescribir,
  };
}

describe('FormularioProducto', () => {
  afterEach(() => {
    cleanup();
  });

  it('CA_T01.1: formatea el precio como $6.700 y lo envía como entero 6700 con descripción vacía como null', async () => {
    const servicio = crearServicioStub();
    const onGuardado = vi.fn();

    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={onGuardado}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Completo italiano' },
    });
    const campoPrecio = screen.getByLabelText('Precio') as HTMLInputElement;
    fireEvent.change(campoPrecio, { target: { value: '6700' } });
    expect(campoPrecio.value).toBe('$6.700');

    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }));

    await waitFor(() => {
      expect(servicio.crearProducto).toHaveBeenCalledWith({
        categoriaId: 'cat-1',
        tipo: 'producto',
        nombre: 'Completo italiano',
        precioClp: 6700,
        visible: true,
        descripcion: null,
        descripcionContenido: null,
        vigencia: null,
      });
      expect(onGuardado).toHaveBeenCalledTimes(1);
    });
  });

  it('al editar conserva tipo, descripcionContenido y vigencia tal como venían', async () => {
    const producto: Producto = {
      id: 'combo-1',
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Demo',
      descripcion: 'Rico combo',
      descripcionContenido: '2 completos + bebida',
      precioClp: 9500,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: {
        desde: '2026-12-01',
        hasta: '2026-12-31',
        diasSemana: [1, 2, 3],
      },
      enVigencia: true,
      gruposIds: [],
    };
    const servicio = crearServicioStub();

    render(
      <FormularioProducto
        modo="editar"
        productoInicial={producto}
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Combo Actualizado' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(servicio.editarProducto).toHaveBeenCalledWith('combo-1', {
        categoriaId: 'cat-1',
        tipo: 'combo',
        nombre: 'Combo Actualizado',
        precioClp: 9500,
        visible: true,
        descripcion: 'Rico combo',
        descripcionContenido: '2 completos + bebida',
        vigencia: producto.vigencia,
      });
    });
  });

  it('rechaza formato no admitido de foto con mensaje claro', async () => {
    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={crearServicioStub()}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const inputFoto = screen.getByLabelText('Foto (opcional)');
    const archivoInvalido = new File(['abc'], 'anim.gif', { type: 'image/gif' });
    fireEvent.change(inputFoto, { target: { files: [archivoInvalido] } });

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Usa una foto jpg, png o webp.',
      );
    });
  });

  it('si falla la foto tras guardar el producto, avisa y permite reintentar solo la foto', async () => {
    const subirFoto = vi
      .fn()
      .mockRejectedValueOnce(new ErrorMenu('sin_conexion'))
      .mockResolvedValueOnce({ fotoUrl: 'data:image/webp;base64,OK=' });
    const servicio = crearServicioStub({ subirFoto });
    const onGuardado = vi.fn();

    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={onGuardado}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Falla de prueba' },
    });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '3500' } });

    const spyProcesar = vi
      .spyOn(fotoModulo, 'procesarFotoParaSubir')
      .mockResolvedValueOnce({
        blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' }),
        vistaPreviaDataUrl: 'data:image/webp;base64,AAA=',
      });

    try {
      // Simula selección de foto válida
      const inputFoto = screen.getByLabelText('Foto (opcional)');
      const foto = new File([new Uint8Array([1, 2, 3])], 'foto.jpg', {
        type: 'image/jpeg',
      });
      fireEvent.change(inputFoto, { target: { files: [foto] } });

      await waitFor(() => {
        expect(spyProcesar).toHaveBeenCalledTimes(1);
        expect(screen.getByAltText('Vista previa de la foto')).toBeTruthy();
      });

      fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }));

      await waitFor(() => {
        expect(servicio.crearProducto).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('alert').textContent).toContain(
          'Guardamos el producto, pero no la foto.',
        );
        expect(document.activeElement).toBe(
          screen.getByRole('button', { name: 'Reintentar foto' }),
        );
      });

      // Elegir un archivo inválido no borra la foto válida ni reabre "Agregar producto"
      const archivoInvalido = new File(['bad'], 'malo.gif', { type: 'image/gif' });
      fireEvent.change(inputFoto, { target: { files: [archivoInvalido] } });
      await waitFor(() => {
        expect(screen.getByRole('alert').textContent).toContain(
          'Usa una foto jpg, png o webp.',
        );
      });
      expect(screen.queryByRole('button', { name: 'Agregar producto' })).toBeNull();
      expect(screen.getByAltText('Vista previa de la foto').getAttribute('src')).toBe(
        'data:image/webp;base64,AAA=',
      );
      expect(screen.getByRole('button', { name: 'Reintentar foto' })).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Reintentar foto' }));
      await waitFor(() => {
        expect(subirFoto).toHaveBeenCalledTimes(2);
        expect(servicio.crearProducto).toHaveBeenCalledTimes(1);
        expect(onGuardado).toHaveBeenCalledTimes(1);
      });
    } finally {
      spyProcesar.mockRestore();
    }
  });

  it('rechaza decimales en precio sin cambiar el valor, respeta tope 99.999.999 y usa placeholder Ej.: $6.700', () => {
    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={crearServicioStub()}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const campoPrecio = screen.getByLabelText('Precio') as HTMLInputElement;
    expect(campoPrecio.getAttribute('placeholder')).toBe('Ej.: $6.700');

    fireEvent.change(campoPrecio, { target: { value: '6700' } });
    expect(campoPrecio.value).toBe('$6.700');

    // Pegar decimales no altera el precio y avisa
    fireEvent.change(campoPrecio, { target: { value: '6.700,50' } });
    expect(campoPrecio.value).toBe('$6.700');
    expect(screen.getByRole('alert').textContent).toBe(
      'Ingresa el precio en pesos, sin decimales.',
    );

    // Superar el tope conserva el valor anterior y lo explica
    fireEvent.change(campoPrecio, { target: { value: '100000000' } });
    expect(campoPrecio.value).toBe('$6.700');
    expect(screen.getByRole('alert').textContent).toBe(
      'El precio máximo es $99.999.999.',
    );

    // Escribir una letra en medio conserva el cursor donde estaba
    campoPrecio.setSelectionRange(2, 2);
    fireEvent.change(campoPrecio, {
      target: { value: '$6a.700', selectionStart: 3 },
    });
    expect(campoPrecio.value).toBe('$6.700');
    expect(campoPrecio.selectionStart).toBe(2);
  });

  it('limpia el valor del input de archivo después de cada selección', async () => {
    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={crearServicioStub()}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const inputFoto = screen.getByLabelText('Foto (opcional)') as HTMLInputElement;
    const archivoInvalido = new File(['abc'], 'mal.gif', { type: 'image/gif' });
    fireEvent.change(inputFoto, { target: { files: [archivoInvalido] } });

    await waitFor(() => {
      expect(inputFoto.value).toBe('');
    });
  });

  it('muestra vista previa de precio con grupos y si fallan los grupos ofrece Reintentar opciones sin duplicar producto', async () => {
    const grupos = [
      {
        id: 'grp-tamano',
        nombre: 'Tamaño',
        minSeleccion: 1,
        maxSeleccion: 1,
        opciones: [
          { id: 'op-g', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
        ],
      },
    ];

    const guardarGruposDeProducto = vi
      .fn()
      .mockRejectedValueOnce(new ErrorMenu('sin_conexion'))
      .mockResolvedValueOnce(undefined);

    const servicio = crearServicioStub({
      listarGrupos: vi.fn(async () => ({ elementos: grupos, siguiente: null })),
      guardarGruposDeProducto,
    });
    const onGuardado = vi.fn();

    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={onGuardado}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Completo italiano' },
    });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '6700' } });

    const casillaTamano = await screen.findByRole('checkbox', { name: /Tamaño/ });
    fireEvent.click(casillaTamano);

    // Vista previa del precio final
    expect(screen.getByText('Así lo verá tu cliente')).toBeTruthy();
    expect(
      screen.getByText('Completo italiano $6.700 + Grande $1.000 = $7.700'),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }));

    await waitFor(() => {
      expect(servicio.crearProducto).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('alert').textContent).toContain(
        'Guardamos el producto, pero no sus opciones.',
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar opciones' }));
    await waitFor(() => {
      expect(guardarGruposDeProducto).toHaveBeenCalledTimes(2);
      expect(servicio.crearProducto).toHaveBeenCalledTimes(1);
      expect(onGuardado).toHaveBeenCalledWith(
        expect.objectContaining({ gruposIds: ['grp-tamano'] }),
        true,
      );
    });
  });

  it('conserva el foco en la casilla del mismo grupo al marcar y desmarcar', async () => {
    const grupos = [
      {
        id: 'grp-tamano',
        nombre: 'Tamaño',
        minSeleccion: 1,
        maxSeleccion: 1,
        opciones: [
          { id: 'op-g', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
        ],
      },
      {
        id: 'grp-sin',
        nombre: 'Sin',
        minSeleccion: 0,
        maxSeleccion: 2,
        opciones: [
          { id: 'op-s', nombre: 'Sin mayo', precioExtraClp: 0, disponible: true },
        ],
      },
    ];
    const servicio = crearServicioStub({
      listarGrupos: vi.fn(async () => ({ elementos: grupos, siguiente: null })),
    });

    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const casillaSin = await screen.findByRole('checkbox', { name: /Sin/ });
    casillaSin.focus();
    fireEvent.click(casillaSin);

    await waitFor(() => {
      const casillaMarcada = screen.getByRole('checkbox', { name: /Sin/ });
      expect((casillaMarcada as HTMLInputElement).checked).toBe(true);
      expect(document.activeElement).toBe(casillaMarcada);
    });

    fireEvent.click(screen.getByRole('checkbox', { name: /Sin/ }));
    await waitFor(() => {
      const casillaDesmarcada = screen.getByRole('checkbox', { name: /Sin/ });
      expect((casillaDesmarcada as HTMLInputElement).checked).toBe(false);
      expect(document.activeElement).toBe(casillaDesmarcada);
    });
  });

  it('en vista previa muestra mensaje si no hay precio válido y sí calcula cuando el precio es 0', async () => {
    const grupos = [
      {
        id: 'grp-tamano',
        nombre: 'Tamaño',
        minSeleccion: 1,
        maxSeleccion: 1,
        opciones: [
          { id: 'op-g', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
        ],
      },
    ];
    const servicio = crearServicioStub({
      listarGrupos: vi.fn(async () => ({ elementos: grupos, siguiente: null })),
    });

    render(
      <FormularioProducto
        modo="crear"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Completo' },
    });
    const casillaTamano = await screen.findByRole('checkbox', { name: /Tamaño/ });
    fireEvent.click(casillaTamano);

    expect(screen.getByText('Ingresa el precio para ver un ejemplo.')).toBeTruthy();
    expect(screen.queryByText(/Completo \$0/)).toBeNull();

    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '0' } });
    expect(screen.getByText('Completo $0 + Grande $1.000 = $1.000')).toBeTruthy();
  });

  it('conserva al final un id de grupo que no vino en la lista al reordenar los demás', async () => {
    const grupos = [
      {
        id: 'grp-tamano',
        nombre: 'Tamaño',
        minSeleccion: 1,
        maxSeleccion: 1,
        opciones: [
          { id: 'op-g', nombre: 'Grande', precioExtraClp: 1000, disponible: true },
        ],
      },
      {
        id: 'grp-agregados',
        nombre: 'Agregados',
        minSeleccion: 0,
        maxSeleccion: 3,
        opciones: [
          { id: 'op-p', nombre: 'Palta', precioExtraClp: 800, disponible: true },
        ],
      },
    ];
    const guardarGruposDeProducto = vi.fn(async () => undefined);
    const servicio = crearServicioStub({
      listarGrupos: vi.fn(async () => ({ elementos: grupos, siguiente: null })),
      guardarGruposDeProducto,
    });
    const producto: Producto = {
      id: 'prod-1',
      categoriaId: 'cat-1',
      tipo: 'producto',
      nombre: 'Completo italiano',
      descripcion: null,
      descripcionContenido: null,
      precioClp: 6700,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: null,
      enVigencia: true,
      gruposIds: ['grp-tamano', 'grp-agregados', 'grp-desconocido'],
    };

    render(
      <FormularioProducto
        modo="editar"
        categorias={CATEGORIAS}
        productoInicial={producto}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const agarreTamano = await screen.findByRole('button', {
      name: /Mover Tamaño, posición 1 de 2/i,
    });
    fireEvent.keyDown(agarreTamano, { key: 'ArrowDown' });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(guardarGruposDeProducto).toHaveBeenCalledWith('prod-1', [
        'grp-agregados',
        'grp-tamano',
        'grp-desconocido',
      ]);
    });
  });

  it('en modo combo exige Qué trae, usa textos de combo y valida vigencia conservando lo escrito al cambiar a Siempre', async () => {
    const crearProducto = vi.fn(async (datos) => ({
      id: 'combo-nuevo',
      ...datos,
      descripcion: datos.descripcion ?? null,
      descripcionContenido: datos.descripcionContenido ?? null,
      vigencia: datos.vigencia ?? null,
      fotoUrl: null,
      disponible: true,
      enVigencia: true,
      gruposIds: [],
    }));
    const servicio = crearServicioStub({ crearProducto });
    const onGuardado = vi.fn();

    render(
      <FormularioProducto
        modo="crear"
        tipo="combo"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={onGuardado}
        onCancelar={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Agregar combo' })).toBeTruthy();

    // Sin nombre ni Qué trae -> mensajes de combo
    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));
    await waitFor(() => {
      expect(screen.getByText('Ingresa el nombre del combo.')).toBeTruthy();
      expect(screen.getByText('Cuenta qué trae el combo.')).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Combo Familiar' },
    });
    fireEvent.change(screen.getByLabelText('Qué trae'), {
      target: { value: '2 completos italianos + bebida de 1,5 L' },
    });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '12900' } });

    // Activar vigencia restringida sin fechas ni días -> error con foco
    fireEvent.click(screen.getByLabelText('Solo en ciertas fechas o días'));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));
    await waitFor(() => {
      expect(screen.getByText('Elige al menos una fecha o un día.')).toBeTruthy();
    });

    // Desde posterior a Hasta -> error
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2027-02-10' },
    });
    fireEvent.change(screen.getByLabelText('Hasta (último día incluido)'), {
      target: { value: '2027-02-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));
    await waitFor(() => {
      expect(
        screen.getByText('La fecha de término no puede ser anterior a la de inicio.'),
      ).toBeTruthy();
      expect(document.activeElement).toBe(
        screen.getByLabelText('Hasta (último día incluido)'),
      );
    });

    // Corregir Hasta, marcar Lunes y Martes, pasar a Siempre y volver -> conserva lo escrito
    fireEvent.change(screen.getByLabelText('Hasta (último día incluido)'), {
      target: { value: '2027-02-28' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Lunes' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Martes' }));
    expect(
      screen.getByText('Lunes y martes, del 10-02-2027 al 28-02-2027'),
    ).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Siempre'));
    fireEvent.click(screen.getByLabelText('Solo en ciertas fechas o días'));
    expect((screen.getByLabelText('Desde') as HTMLInputElement).value).toBe('2027-02-10');
    expect(
      (screen.getByLabelText('Hasta (último día incluido)') as HTMLInputElement).value,
    ).toBe('2027-02-28');
    expect((screen.getByRole('checkbox', { name: 'Lunes' }) as HTMLInputElement).checked).toBe(true);

    // Guardar
    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));
    await waitFor(() => {
      expect(crearProducto).toHaveBeenCalledWith({
        categoriaId: 'cat-1',
        tipo: 'combo',
        nombre: 'Combo Familiar',
        precioClp: 12900,
        visible: true,
        descripcion: null,
        descripcionContenido: '2 completos italianos + bebida de 1,5 L',
        vigencia: {
          desde: '2027-02-10',
          hasta: '2027-02-28',
          diasSemana: [1, 2],
        },
      });
      expect(onGuardado).toHaveBeenCalledTimes(1);
    });
  });

  it('en modo combo muestra mensajes de combo si fallan opciones o foto', async () => {
    const grupos = [
      {
        id: 'grp-1',
        nombre: 'Bebida',
        minSeleccion: 0,
        maxSeleccion: 1,
        opciones: [{ id: 'op-1', nombre: 'Cola', precioExtraClp: 0, disponible: true }],
      },
    ];
    const servicio = crearServicioStub({
      listarGrupos: vi.fn(async () => ({ elementos: grupos, siguiente: null })),
      guardarGruposDeProducto: vi.fn(async () => {
        throw new ErrorMenu('sin_conexion');
      }),
    });

    render(
      <FormularioProducto
        modo="crear"
        tipo="combo"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Combo Fallido' },
    });
    fireEvent.change(screen.getByLabelText('Qué trae'), {
      target: { value: 'Completo + bebida' },
    });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '5000' } });
    fireEvent.click(await screen.findByRole('checkbox', { name: /Bebida/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain(
        'Guardamos el combo, pero no sus opciones.',
      );
    });
  });

  it('rechaza fecha incompleta (badInput) con foco y limpia el error al borrar y salir del campo', async () => {
    const crearProducto = vi.fn();
    const servicio = crearServicioStub({ crearProducto });

    render(
      <FormularioProducto
        modo="crear"
        tipo="combo"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Combo Fecha Incompleta' },
    });
    fireEvent.change(screen.getByLabelText('Qué trae'), {
      target: { value: '2 completos + bebida' },
    });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '8900' } });

    fireEvent.click(screen.getByLabelText('Solo en ciertas fechas o días'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Lunes' }));

    const inputHasta = screen.getByLabelText(
      'Hasta (último día incluido)',
    ) as HTMLInputElement;
    let badInput = true;
    Object.defineProperty(inputHasta, 'validity', {
      configurable: true,
      get: () => ({ badInput }),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));

    await waitFor(() => {
      expect(screen.getByText('Completa la fecha o bórrala.')).toBeTruthy();
      expect(inputHasta.getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(inputHasta);
    });
    expect(crearProducto).not.toHaveBeenCalled();

    // Al borrar la fecha incompleta (value sigue vacío), se limpia al salir del campo
    badInput = false;
    fireEvent.blur(inputHasta);

    await waitFor(() => {
      expect(screen.queryByText('Completa la fecha o bórrala.')).toBeNull();
    });
  });

  it('pone min/max en fechas, avisa "Revisa el año de la fecha." y "Revisa las fechas." fuera de 2020-2099', async () => {
    const crearProducto = vi.fn();
    const servicio = crearServicioStub({ crearProducto });

    render(
      <FormularioProducto
        modo="crear"
        tipo="combo"
        categorias={CATEGORIAS}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: 'Combo Año Malo' },
    });
    fireEvent.change(screen.getByLabelText('Qué trae'), {
      target: { value: 'Sándwich + bebida' },
    });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '6000' } });
    fireEvent.click(screen.getByLabelText('Solo en ciertas fechas o días'));

    const inputDesde = screen.getByLabelText('Desde') as HTMLInputElement;
    const inputHasta = screen.getByLabelText(
      'Hasta (último día incluido)',
    ) as HTMLInputElement;

    expect(inputDesde.getAttribute('min')).toBe('2020-01-01');
    expect(inputDesde.getAttribute('max')).toBe('2099-12-31');
    expect(inputHasta.getAttribute('min')).toBe('2020-01-01');
    expect(inputHasta.getAttribute('max')).toBe('2099-12-31');

    fireEvent.change(inputDesde, { target: { value: '0002-05-10' } });
    expect(screen.getByText('Revisa las fechas.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar combo' }));
    await waitFor(() => {
      expect(screen.getByText('Revisa el año de la fecha.')).toBeTruthy();
      expect(document.activeElement).toBe(inputDesde);
    });
    expect(crearProducto).not.toHaveBeenCalled();
  });

  it('al editar un combo con vigencia vacía o con los 7 días y sin fechas abre en modo Siempre', async () => {
    const editarProducto = vi.fn(async (_id, datos) => ({
      id: 'combo-vacio',
      ...datos,
      descripcion: null,
      descripcionContenido: datos.descripcionContenido ?? null,
      vigencia: datos.vigencia ?? null,
      fotoUrl: null,
      disponible: true,
      enVigencia: true,
      gruposIds: [],
    }));
    const servicio = crearServicioStub({ editarProducto });

    const comboVacio: Producto = {
      id: 'combo-vacio',
      categoriaId: 'cat-1',
      tipo: 'combo',
      nombre: 'Combo Siempre',
      descripcion: null,
      descripcionContenido: '2 completos',
      precioClp: 8000,
      fotoUrl: null,
      disponible: true,
      visible: true,
      vigencia: { desde: null, hasta: null, diasSemana: [] },
      enVigencia: true,
      gruposIds: [],
    };

    const { unmount } = render(
      <FormularioProducto
        modo="editar"
        tipo="combo"
        categorias={CATEGORIAS}
        productoInicial={comboVacio}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    expect((screen.getByLabelText('Siempre') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => {
      expect(editarProducto).toHaveBeenCalledWith(
        'combo-vacio',
        expect.objectContaining({ vigencia: null }),
      );
    });
    unmount();

    const comboSieteDias: Producto = {
      ...comboVacio,
      vigencia: { desde: null, hasta: null, diasSemana: [1, 2, 3, 4, 5, 6, 7] },
    };
    render(
      <FormularioProducto
        modo="editar"
        tipo="combo"
        categorias={CATEGORIAS}
        productoInicial={comboSieteDias}
        servicio={servicio}
        onGuardado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );
    expect((screen.getByLabelText('Siempre') as HTMLInputElement).checked).toBe(true);
  });
});
