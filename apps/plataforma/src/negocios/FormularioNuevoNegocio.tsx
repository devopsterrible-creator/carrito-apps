import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Boton, CampoTexto, Tarjeta } from '@carrito/ui';
import {
  ErrorNegocio,
  MENSAJES_ERROR_NEGOCIO,
  obtenerMensajeErrorNegocio,
  type NegocioResumen,
  type ServicioNegocios,
} from './tipos';
import {
  normalizarRut,
  sugerirSlugLocal,
  validarCorreo,
  validarRut,
} from './validaciones';

type CampoFormulario =
  | 'rut'
  | 'razonSocial'
  | 'nombreFantasia'
  | 'nombreLocal'
  | 'slugLocal'
  | 'correoAdministrador';

const ORDEN_CAMPOS: readonly CampoFormulario[] = [
  'rut',
  'razonSocial',
  'nombreFantasia',
  'nombreLocal',
  'slugLocal',
  'correoAdministrador',
];

type ValoresFormulario = Record<CampoFormulario, string>;
type ErroresFormulario = Partial<Record<CampoFormulario, string>>;

export interface FormularioNuevoNegocioProps {
  servicio: ServicioNegocios;
  onCreado: (negocio: NegocioResumen, correoAdministrador: string) => void;
  onCancelar: () => void;
}

function validarCampo(campo: CampoFormulario, valor: string): string | undefined {
  const limpio = valor.trim();
  if (!limpio) {
    return 'Este campo es obligatorio.';
  }
  if (campo === 'rut' && !validarRut(limpio)) {
    return MENSAJES_ERROR_NEGOCIO.rut_invalido;
  }
  if (campo === 'correoAdministrador' && !validarCorreo(limpio)) {
    return 'Ingresa un correo válido.';
  }
  return undefined;
}

export function FormularioNuevoNegocio({
  servicio,
  onCreado,
  onCancelar,
}: FormularioNuevoNegocioProps) {
  const [valores, setValores] = useState<ValoresFormulario>({
    rut: '',
    razonSocial: '',
    nombreFantasia: '',
    nombreLocal: '',
    slugLocal: '',
    correoAdministrador: '',
  });
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviandoRef = useRef(false);
  const slugEditadoManualRef = useRef(false);
  const campoPorEnfocarRef = useRef<CampoFormulario | null>(null);
  const refsCampos = useRef<Record<CampoFormulario, HTMLInputElement | null>>({
    rut: null,
    razonSocial: null,
    nombreFantasia: null,
    nombreLocal: null,
    slugLocal: null,
    correoAdministrador: null,
  });

  useEffect(() => {
    if (!enviando && campoPorEnfocarRef.current) {
      const campo = campoPorEnfocarRef.current;
      campoPorEnfocarRef.current = null;
      refsCampos.current[campo]?.focus();
    }
  }, [enviando]);

  const asignarRef = (campo: CampoFormulario) => (el: HTMLInputElement | null) => {
    refsCampos.current[campo] = el;
  };

  const enfocarCampo = (campo: CampoFormulario) => {
    refsCampos.current[campo]?.focus();
  };

  const actualizarValor = (campo: CampoFormulario, valor: string) => {
    const slugSugerido =
      campo === 'nombreLocal' && !slugEditadoManualRef.current
        ? sugerirSlugLocal(valor)
        : null;

    setValores((prev) => {
      const siguiente = { ...prev, [campo]: valor };
      if (slugSugerido !== null) {
        siguiente.slugLocal = slugSugerido;
      }
      return siguiente;
    });

    if (campo === 'slugLocal') {
      slugEditadoManualRef.current = true;
    }

    setErrores((prev) => {
      const limpiarSlug = Boolean(slugSugerido) && Boolean(prev.slugLocal);
      if (!prev[campo] && !limpiarSlug) return prev;
      const copia = { ...prev };
      delete copia[campo];
      if (limpiarSlug) {
        delete copia.slugLocal;
      }
      return copia;
    });
  };

  const validarAlSalir = (campo: CampoFormulario) => {
    const error = validarCampo(campo, valores[campo]);
    setErrores((prev) => {
      if (!error && !prev[campo]) return prev;
      const copia = { ...prev };
      if (error) {
        copia[campo] = error;
      } else {
        delete copia[campo];
      }
      return copia;
    });
  };

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviandoRef.current) return;

    const nuevosErrores: ErroresFormulario = {};
    for (const campo of ORDEN_CAMPOS) {
      const mensaje = validarCampo(campo, valores[campo]);
      if (mensaje) {
        nuevosErrores[campo] = mensaje;
      }
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      setErrorGeneral(null);
      const primero = ORDEN_CAMPOS.find((campo) => Boolean(nuevosErrores[campo]));
      if (primero) {
        enfocarCampo(primero);
      }
      return;
    }

    const rutNormalizado = normalizarRut(valores.rut);
    if (!rutNormalizado) {
      setErrores({ rut: MENSAJES_ERROR_NEGOCIO.rut_invalido });
      enfocarCampo('rut');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setErrores({});
    setErrorGeneral(null);

    const correoLimpio = valores.correoAdministrador.trim();

    try {
      const creado = await servicio.crear({
        rut: rutNormalizado,
        razonSocial: valores.razonSocial.trim(),
        nombreFantasia: valores.nombreFantasia.trim(),
        nombreLocal: valores.nombreLocal.trim(),
        slugLocal: valores.slugLocal.trim(),
        correoAdministrador: correoLimpio,
      });
      onCreado(creado, correoLimpio);
    } catch (error: unknown) {
      if (error instanceof ErrorNegocio) {
        if (error.codigo === 'rut_invalido' || error.codigo === 'rut_duplicado') {
          setErrores({ rut: MENSAJES_ERROR_NEGOCIO[error.codigo] });
          campoPorEnfocarRef.current = 'rut';
          return;
        }
        if (error.codigo === 'slug_duplicado') {
          setErrores({ slugLocal: MENSAJES_ERROR_NEGOCIO.slug_duplicado });
          campoPorEnfocarRef.current = 'slugLocal';
          return;
        }
        if (error.codigo === 'correo_en_uso') {
          setErrores({ correoAdministrador: MENSAJES_ERROR_NEGOCIO.correo_en_uso });
          campoPorEnfocarRef.current = 'correoAdministrador';
          return;
        }
      }
      setErrorGeneral(obtenerMensajeErrorNegocio(error));
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-texto">Nuevo negocio</h1>
        <p className="text-sm text-texto-secundario">
          Se creará el negocio, su primer local con Caja 1 y la invitación al administrador.
        </p>
      </div>

      <Tarjeta as="section" vidrio className="p-4 sm:p-6">
        {errorGeneral ? (
          <div
            role="alert"
            className="mb-5 rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
          >
            {errorGeneral}
          </div>
        ) : null}

        <form onSubmit={(e) => void manejarEnvio(e)} noValidate className="space-y-6">
          <fieldset className="border-0 p-0 m-0">
            <legend className="text-base font-semibold text-texto mb-4">Negocio</legend>
            <div className="space-y-4">
              <CampoTexto
                ref={asignarRef('rut')}
                etiqueta="RUT"
                name="rut"
                placeholder="11.111.111-1"
                tamano="md"
                value={valores.rut}
                error={errores.rut}
                onChange={(e) => actualizarValor('rut', e.target.value)}
                onBlur={() => validarAlSalir('rut')}
                disabled={enviando}
                required
              />

              <CampoTexto
                ref={asignarRef('razonSocial')}
                etiqueta="Razón social"
                name="razonSocial"
                tamano="md"
                value={valores.razonSocial}
                error={errores.razonSocial}
                onChange={(e) => actualizarValor('razonSocial', e.target.value)}
                onBlur={() => validarAlSalir('razonSocial')}
                disabled={enviando}
                required
              />

              <CampoTexto
                ref={asignarRef('nombreFantasia')}
                etiqueta="Nombre de fantasía"
                name="nombreFantasia"
                tamano="md"
                value={valores.nombreFantasia}
                error={errores.nombreFantasia}
                onChange={(e) => actualizarValor('nombreFantasia', e.target.value)}
                onBlur={() => validarAlSalir('nombreFantasia')}
                disabled={enviando}
                required
              />
            </div>
          </fieldset>

          <div className="border-t border-borde pt-6">
            <fieldset className="border-0 p-0 m-0">
              <legend className="text-base font-semibold text-texto mb-4">
                Primer local
              </legend>
              <div className="space-y-4">
                <CampoTexto
                  ref={asignarRef('nombreLocal')}
                  etiqueta="Nombre del local"
                  name="nombreLocal"
                  tamano="md"
                  value={valores.nombreLocal}
                  error={errores.nombreLocal}
                  onChange={(e) => actualizarValor('nombreLocal', e.target.value)}
                  onBlur={() => validarAlSalir('nombreLocal')}
                  disabled={enviando}
                  required
                />

                <CampoTexto
                  ref={asignarRef('slugLocal')}
                  etiqueta="Dirección de la carta"
                  name="slugLocal"
                  tamano="md"
                  value={valores.slugLocal}
                  error={errores.slugLocal}
                  onChange={(e) => actualizarValor('slugLocal', e.target.value)}
                  onBlur={() => validarAlSalir('slugLocal')}
                  disabled={enviando}
                  required
                />
              </div>
            </fieldset>
          </div>

          <div className="border-t border-borde pt-6">
            <fieldset className="border-0 p-0 m-0">
              <legend className="text-base font-semibold text-texto mb-4">
                Administrador
              </legend>
              <div className="space-y-4">
                <CampoTexto
                  ref={asignarRef('correoAdministrador')}
                  etiqueta="Correo del administrador"
                  name="correoAdministrador"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  tamano="md"
                  value={valores.correoAdministrador}
                  error={errores.correoAdministrador}
                  onChange={(e) => actualizarValor('correoAdministrador', e.target.value)}
                  onBlur={() => validarAlSalir('correoAdministrador')}
                  disabled={enviando}
                  required
                />
              </div>
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Boton type="submit" disabled={enviando}>
              {enviando ? 'Creando…' : 'Crear negocio'}
            </Boton>
            <Boton variante="secundario" onClick={onCancelar} disabled={enviando}>
              Cancelar
            </Boton>
          </div>
        </form>
      </Tarjeta>
    </div>
  );
}
