import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Boton, CampoTexto, Casilla, Dialogo } from '@carrito/ui';
import {
  obtenerMensajeErrorMenu,
  type Categoria,
  type ServicioMenu,
} from './tipos';

export interface DialogoCategoriaProps {
  abierto: boolean;
  categoriaInicial?: Categoria | null;
  servicio: ServicioMenu;
  onGuardada: (categoria: Categoria, esNueva: boolean) => void;
  onCerrar: () => void;
}

export function DialogoCategoria({
  abierto,
  categoriaInicial,
  servicio,
  onGuardada,
  onCerrar,
}: DialogoCategoriaProps) {
  const [nombre, setNombre] = useState('');
  const [visible, setVisible] = useState(true);
  const [errorNombre, setErrorNombre] = useState<string | null>(null);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardandoRef = useRef(false);
  const nombreRef = useRef<HTMLInputElement | null>(null);
  const focoPendienteRef = useRef(false);

  useEffect(() => {
    if (!abierto) return;
    setNombre(categoriaInicial?.nombre ?? '');
    setVisible(categoriaInicial?.visible ?? true);
    setErrorNombre(null);
    setErrorGeneral(null);
    setGuardando(false);
    guardandoRef.current = false;
    focoPendienteRef.current = false;
  }, [abierto, categoriaInicial]);

  useEffect(() => {
    if (!guardando && focoPendienteRef.current) {
      focoPendienteRef.current = false;
      nombreRef.current?.focus();
    }
  }, [guardando]);

  const cerrarLimpio = () => {
    if (guardandoRef.current) return;
    onCerrar();
  };

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (guardandoRef.current) return;

    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) {
      setErrorNombre('Ingresa el nombre de la categoría.');
      nombreRef.current?.focus();
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);
    setErrorNombre(null);
    setErrorGeneral(null);

    try {
      if (categoriaInicial) {
        const editada = await servicio.editarCategoria(categoriaInicial.id, {
          nombre: nombreLimpio,
          visible,
        });
        onGuardada(editada, false);
      } else {
        const creada = await servicio.crearCategoria({
          nombre: nombreLimpio,
          visible,
        });
        onGuardada(creada, true);
      }
    } catch (error: unknown) {
      setErrorGeneral(obtenerMensajeErrorMenu(error));
      focoPendienteRef.current = true;
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      abierto={abierto}
      titulo={categoriaInicial ? 'Editar categoría' : 'Agregar categoría'}
      onCerrar={cerrarLimpio}
      puedeCerrar={!guardando}
      enfocarInicialRef={nombreRef}
    >
      {errorGeneral ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
        >
          {errorGeneral}
        </div>
      ) : null}

      <form onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-4">
        <CampoTexto
          ref={nombreRef}
          etiqueta="Nombre"
          name="nombreCategoria"
          tamano="md"
          value={nombre}
          error={errorNombre ?? undefined}
          onChange={(e) => {
            setNombre(e.target.value);
            if (errorNombre) setErrorNombre(null);
          }}
          disabled={guardando}
          required
        />

        <Casilla
          etiqueta="Mostrar en la carta"
          checked={visible}
          onChange={(e) => setVisible(e.target.checked)}
          disabled={guardando}
        />

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Boton type="submit" disabled={guardando}>
            {guardando
              ? 'Guardando…'
              : categoriaInicial
                ? 'Guardar cambios'
                : 'Crear categoría'}
          </Boton>
          <Boton variante="secundario" onClick={cerrarLimpio} disabled={guardando}>
            Cancelar
          </Boton>
        </div>
      </form>
    </Dialogo>
  );
}
