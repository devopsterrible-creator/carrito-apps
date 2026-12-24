import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  COLOR_SOBRE_MARCA_CLARO,
  COLOR_SOBRE_MARCA_OSCURO,
  aplicarColorNegocio,
  restaurarColorNegocio,
} from '@carrito/ui-tokens';
import { Boton } from './Boton';

describe('Boton', () => {
  afterEach(() => {
    cleanup();
    restaurarColorNegocio();
  });

  it('usa los tokens de marca en la variante primaria y responde a cambios en tiempo de ejecución', () => {
    render(<Boton>Guardar cambios</Boton>);
    const boton = screen.getByRole('button', { name: 'Guardar cambios' }) as HTMLButtonElement;

    expect(boton.type).toBe('button');
    expect(boton.className).toContain('boton-resalte');
    expect(boton.className).toContain('bg-marca');
    expect(boton.className).toContain('text-sobre-marca');
    expect(boton.className).toContain('min-h-12');

    aplicarColorNegocio('#0f172a');
    expect(document.documentElement.style.getPropertyValue('--color-marca')).toBe('#0f172a');
    expect(document.documentElement.style.getPropertyValue('--color-sobre-marca')).toBe(
      COLOR_SOBRE_MARCA_CLARO,
    );

    aplicarColorNegocio('#fef08a');
    expect(document.documentElement.style.getPropertyValue('--color-marca')).toBe('#fef08a');
    expect(document.documentElement.style.getPropertyValue('--color-sobre-marca')).toBe(
      COLOR_SOBRE_MARCA_OSCURO,
    );
  });

  it('aplica tokens semánticos según la variante', () => {
    const { rerender } = render(<Boton variante="secundario">Secundario</Boton>);
    expect(screen.getByRole('button', { name: 'Secundario' }).className).toContain('border-borde-fuerte');

    rerender(<Boton variante="fantasma">Fantasma</Boton>);
    expect(screen.getByRole('button', { name: 'Fantasma' }).className).toContain('bg-transparent');

    rerender(<Boton variante="peligro">Eliminar</Boton>);
    expect(screen.getByRole('button', { name: 'Eliminar' }).className).toContain('text-error');
  });

  it('soporta tamaños y estado deshabilitado', () => {
    const alHacerClic = vi.fn();
    render(
      <Boton tamano="lg" disabled onClick={alHacerClic}>
        Confirmar
      </Boton>,
    );
    const boton = screen.getByRole('button', { name: 'Confirmar' }) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
    expect(boton.className).toContain('min-h-14');
    fireEvent.click(boton);
    expect(alHacerClic).not.toHaveBeenCalled();
  });

  it('dispara onClick cuando está habilitado', () => {
    const alHacerClic = vi.fn();
    render(<Boton onClick={alHacerClic}>Continuar</Boton>);

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(alHacerClic).toHaveBeenCalledTimes(1);
  });
});
