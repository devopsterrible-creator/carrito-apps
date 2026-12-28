import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormularioNuevoNegocio } from './FormularioNuevoNegocio';
import { crearServicioNegociosSimulado } from './simulado';
import { ErrorNegocio, type ServicioNegocios } from './tipos';

function llenarFormularioValido(sobreescribir: Partial<Record<string, string>> = {}) {
  const valores = {
    rut: '76.086.428-5',
    razonSocial: 'Inversiones Demo SpA',
    nombreFantasia: 'Comedor Demo',
    nombreLocal: 'Local Ñuñoa Norte',
    correoAdministrador: 'admin@ejemplo.cl',
    ...sobreescribir,
  };

  fireEvent.change(screen.getByLabelText('RUT'), { target: { value: valores.rut } });
  fireEvent.change(screen.getByLabelText('Razón social'), {
    target: { value: valores.razonSocial },
  });
  fireEvent.change(screen.getByLabelText('Nombre de fantasía'), {
    target: { value: valores.nombreFantasia },
  });
  fireEvent.change(screen.getByLabelText('Nombre del local'), {
    target: { value: valores.nombreLocal },
  });
  if (sobreescribir.slugLocal !== undefined) {
    fireEvent.change(screen.getByLabelText('Dirección de la carta'), {
      target: { value: sobreescribir.slugLocal },
    });
  }
  fireEvent.change(screen.getByLabelText('Correo del administrador'), {
    target: { value: valores.correoAdministrador },
  });
}

describe('FormularioNuevoNegocio', () => {
  afterEach(() => {
    cleanup();
  });

  it('sugiere slugLocal desde el nombre del local y deja de cambiar si la persona lo edita', () => {
    render(
      <FormularioNuevoNegocio
        servicio={crearServicioNegociosSimulado({ demoraMs: 0 })}
        onCreado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    const nombreLocal = screen.getByLabelText('Nombre del local') as HTMLInputElement;
    const slugLocal = screen.getByLabelText('Dirección de la carta') as HTMLInputElement;

    fireEvent.change(nombreLocal, { target: { value: 'Café Ñuñoa Centro!' } });
    expect(slugLocal.value).toBe('cafe-nunoa-centro');

    // Edición manual del slug
    fireEvent.change(slugLocal, { target: { value: 'mi-direccion-propia' } });
    fireEvent.change(nombreLocal, { target: { value: 'Otro Nombre Distinto' } });
    expect(slugLocal.value).toBe('mi-direccion-propia');
  });

  it('valida campos obligatorios al enviar y enfoca el primer campo con error', () => {
    const crear = vi.fn();
    render(
      <FormularioNuevoNegocio
        servicio={{ listar: vi.fn(), crear }}
        onCreado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));

    const rutInput = screen.getByLabelText('RUT');
    expect(document.activeElement).toBe(rutInput);
    expect(rutInput.getAttribute('aria-invalid')).toBe('true');
    expect(rutInput.getAttribute('aria-describedby')).toBeTruthy();
    expect(crear).not.toHaveBeenCalled();
  });

  it('CA_T01.1: muestra errores del servidor junto a su campo (RUT, slug y correo) y devuelve el foco', async () => {
    const servicio = crearServicioNegociosSimulado({ demoraMs: 0 });
    const onCreado = vi.fn();

    render(
      <FormularioNuevoNegocio
        servicio={servicio}
        onCreado={onCreado}
        onCancelar={vi.fn()}
      />,
    );

    // 1. RUT duplicado (11111111-1 es válido matemáticamente)
    llenarFormularioValido({ rut: '11.111.111-1' });
    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));
    await waitFor(() => {
      const rut = screen.getByLabelText('RUT');
      const idError = rut.getAttribute('aria-describedby')!;
      expect(document.getElementById(idError)?.textContent).toBe(
        'Ya existe un negocio con este RUT.',
      );
      expect(document.activeElement).toBe(rut);
    });

    // 2. Slug duplicado ("ocupado")
    llenarFormularioValido({ rut: '76.086.428-5', slugLocal: 'ocupado' });
    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));
    await waitFor(() => {
      const slug = screen.getByLabelText('Dirección de la carta');
      const idError = slug.getAttribute('aria-describedby')!;
      expect(document.getElementById(idError)?.textContent).toBe(
        'Esta dirección ya está ocupada. Prueba con otra.',
      );
      expect(document.activeElement).toBe(slug);
    });

    // 3. Correo en uso ("ocupado@ejemplo.cl")
    llenarFormularioValido({
      rut: '76.086.428-5',
      slugLocal: 'libre-demo',
      correoAdministrador: 'ocupado@ejemplo.cl',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));
    await waitFor(() => {
      const correo = screen.getByLabelText('Correo del administrador');
      const idError = correo.getAttribute('aria-describedby')!;
      expect(document.getElementById(idError)?.textContent).toBe(
        'Este correo ya tiene una cuenta.',
      );
      expect(document.activeElement).toBe(correo);
    });
    expect(onCreado).not.toHaveBeenCalled();
  });

  it('borra el error de dirección de la carta cuando se sugiere automáticamente al escribir el local', () => {
    render(
      <FormularioNuevoNegocio
        servicio={crearServicioNegociosSimulado({ demoraMs: 0 })}
        onCreado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));
    const slugInput = screen.getByLabelText('Dirección de la carta') as HTMLInputElement;
    expect(slugInput.getAttribute('aria-invalid')).toBe('true');

    fireEvent.change(screen.getByLabelText('Nombre del local'), {
      target: { value: 'Local Centro' },
    });

    expect(slugInput.value).toBe('local-centro');
    expect(slugInput.getAttribute('aria-invalid')).toBeNull();
  });

  it('muestra rut_invalido del servidor junto al campo RUT', async () => {
    const servicio: ServicioNegocios = {
      listar: vi.fn(),
      crear: vi.fn(async () => {
        throw new ErrorNegocio('rut_invalido');
      }),
    };

    render(
      <FormularioNuevoNegocio
        servicio={servicio}
        onCreado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    llenarFormularioValido();
    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));

    await waitFor(() => {
      const rut = screen.getByLabelText('RUT');
      const idError = rut.getAttribute('aria-describedby')!;
      expect(document.getElementById(idError)?.textContent).toBe(
        'Revisa el RUT: el dígito verificador no calza.',
      );
    });
  });

  it('evita doble envío, normaliza RUT y muestra error sin_conexion sin perder lo escrito', async () => {
    let rechazar!: (err: unknown) => void;
    const crear = vi.fn(
      () =>
        new Promise<never>((_resolve, reject) => {
          rechazar = reject;
        }),
    );

    render(
      <FormularioNuevoNegocio
        servicio={{ listar: vi.fn(), crear }}
        onCreado={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    llenarFormularioValido({ rut: '76.086.428-5' });
    const boton = screen.getByRole('button', { name: 'Crear negocio' });
    fireEvent.click(boton);
    fireEvent.click(boton);

    expect(crear).toHaveBeenCalledTimes(1);
    expect(crear).toHaveBeenCalledWith({
      rut: '76086428-5',
      razonSocial: 'Inversiones Demo SpA',
      nombreFantasia: 'Comedor Demo',
      nombreLocal: 'Local Ñuñoa Norte',
      slugLocal: 'local-nunoa-norte',
      correoAdministrador: 'admin@ejemplo.cl',
    });
    expect(screen.getByRole('button', { name: 'Creando…' }).hasAttribute('disabled')).toBe(
      true,
    );

    rechazar(new ErrorNegocio('sin_conexion'));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/conexión/i);
    });
    expect((screen.getByLabelText('Nombre de fantasía') as HTMLInputElement).value).toBe(
      'Comedor Demo',
    );
  });

  it('envía datos válidos y llama a onCreado con el negocio y el correo', async () => {
    const servicio = crearServicioNegociosSimulado({ demoraMs: 0 });
    const onCreado = vi.fn();

    render(
      <FormularioNuevoNegocio
        servicio={servicio}
        onCreado={onCreado}
        onCancelar={vi.fn()}
      />,
    );

    llenarFormularioValido();
    fireEvent.click(screen.getByRole('button', { name: 'Crear negocio' }));

    await waitFor(() => {
      expect(onCreado).toHaveBeenCalledTimes(1);
    });
    expect(onCreado.mock.calls[0][0].estado).toBe('prueba');
    expect(onCreado.mock.calls[0][1]).toBe('admin@ejemplo.cl');
  });
});
