import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Boton, CampoTexto, Casilla, Tarjeta, validarCorreo } from '@carrito/ui';
import {
  ETIQUETAS_ROL,
  ErrorPersonal,
  MENSAJES_ERROR_PERSONAL,
  ORDEN_ROLES,
  obtenerMensajeErrorPersonal,
  validarPinCuatroDigitos,
  type Persona,
  type RolNegocio,
  type ServicioPersonal,
} from './tipos';

type CampoFoco = 'nombre' | 'roles' | 'correo' | 'pin';

interface ErroresFormulario {
  nombre?: string;
  roles?: string;
  correo?: string;
  pin?: string;
}

export interface FormularioPersonaProps {
  modo: 'crear' | 'editar';
  personaInicial?: Persona;
  servicio: ServicioPersonal;
  onGuardado: (persona: Persona, correoEnviado: string | null) => void;
  onCancelar: () => void;
}

export function FormularioPersona({
  modo,
  personaInicial,
  servicio,
  onGuardado,
  onCancelar,
}: FormularioPersonaProps) {
  const idErrorRoles = useId();
  const [nombre, setNombre] = useState(personaInicial?.nombre ?? '');
  const [roles, setRoles] = useState<RolNegocio[]>(personaInicial?.roles ?? []);
  const [correo, setCorreo] = useState(personaInicial?.correo ?? '');
  const [pin, setPin] = useState('');
  const [errores, setErrores] = useState<ErroresFormulario>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviandoRef = useRef(false);
  const campoPorEnfocarRef = useRef<CampoFoco | null>(null);
  const nombreRef = useRef<HTMLInputElement | null>(null);
  const primeraCasillaRef = useRef<HTMLDivElement | null>(null);
  const correoRef = useRef<HTMLInputElement | null>(null);
  const pinRef = useRef<HTMLInputElement | null>(null);

  const requiereCorreo = roles.includes('administracion');
  const mostrarAvisoSinAcceso = modo === 'crear' && !correo.trim() && !pin.trim();

  const enfocar = (campo: CampoFoco) => {
    if (campo === 'nombre') {
      nombreRef.current?.focus();
    } else if (campo === 'roles') {
      primeraCasillaRef.current?.querySelector('input')?.focus();
    } else if (campo === 'correo') {
      correoRef.current?.focus();
    } else if (campo === 'pin') {
      pinRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!enviando && campoPorEnfocarRef.current) {
      const campo = campoPorEnfocarRef.current;
      campoPorEnfocarRef.current = null;
      enfocar(campo);
    }
  }, [enviando]);

  useEffect(() => {
    return () => {
      setPin('');
    };
  }, []);

  const validarCampo = (
    campo: CampoFoco,
    estado = { nombre, roles, correo, pin },
  ): string | undefined => {
    if (campo === 'nombre') {
      return estado.nombre.trim() ? undefined : 'Ingresa el nombre.';
    }
    if (campo === 'roles') {
      return estado.roles.length > 0 ? undefined : 'Elige al menos un rol.';
    }
    if (campo === 'correo') {
      const limpio = estado.correo.trim();
      if (estado.roles.includes('administracion') && !limpio) {
        return MENSAJES_ERROR_PERSONAL.correo_obligatorio;
      }
      if (limpio && !validarCorreo(limpio)) {
        return 'Ingresa un correo válido.';
      }
      return undefined;
    }
    if (campo === 'pin' && modo === 'crear') {
      const limpio = estado.pin.trim();
      if (limpio && !validarPinCuatroDigitos(limpio)) {
        return 'El PIN debe tener exactamente 4 dígitos.';
      }
    }
    return undefined;
  };

  const validarAlSalir = (campo: CampoFoco) => {
    const mensaje = validarCampo(campo);
    setErrores((prev) => {
      if (!mensaje && !prev[campo]) return prev;
      const copia = { ...prev };
      if (mensaje) copia[campo] = mensaje;
      else delete copia[campo];
      return copia;
    });
  };

  const alternarRol = (rol: RolNegocio) => {
    const siguientes = roles.includes(rol)
      ? roles.filter((item) => item !== rol)
      : [...roles, rol];
    setRoles(siguientes);

    setErrores((prev) => {
      if (!prev.roles && !prev.correo) return prev;
      const copia = { ...prev };
      if (siguientes.length > 0) {
        delete copia.roles;
      }
      if (!siguientes.includes('administracion') && !correo.trim()) {
        delete copia.correo;
      }
      return copia;
    });
  };

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviandoRef.current) return;

    const nuevosErrores: ErroresFormulario = {};
    const orden: CampoFoco[] =
      modo === 'crear' ? ['nombre', 'roles', 'correo', 'pin'] : ['nombre', 'roles', 'correo'];

    for (const campo of orden) {
      const mensaje = validarCampo(campo);
      if (mensaje) {
        nuevosErrores[campo] = mensaje;
      }
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      setErrorGeneral(null);
      const primero = orden.find((campo) => Boolean(nuevosErrores[campo]));
      if (primero) enfocar(primero);
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setErrores({});
    setErrorGeneral(null);

    const nombreLimpio = nombre.trim();
    const correoLimpio = correo.trim() ? correo.trim() : null;
    const pinLimpio = modo === 'crear' && pin.trim() ? pin.trim() : null;

    try {
      if (modo === 'crear') {
        const creada = await servicio.crear({
          nombre: nombreLimpio,
          roles,
          correo: correoLimpio,
          pin: pinLimpio,
        });
        setPin('');
        onGuardado(creada, correoLimpio);
      } else if (personaInicial) {
        const actualizada = await servicio.editar(personaInicial.id, {
          nombre: nombreLimpio,
          roles,
          activo: personaInicial.activo,
          correo: correoLimpio,
        });
        onGuardado(actualizada, correoLimpio);
      }
    } catch (error: unknown) {
      if (error instanceof ErrorPersonal) {
        if (error.codigo === 'correo_obligatorio' || error.codigo === 'correo_en_uso') {
          setErrores({ correo: MENSAJES_ERROR_PERSONAL[error.codigo] });
          campoPorEnfocarRef.current = 'correo';
          return;
        }
        if (error.codigo === 'ultimo_administrador') {
          setErrores({ roles: MENSAJES_ERROR_PERSONAL.ultimo_administrador });
          campoPorEnfocarRef.current = 'roles';
          return;
        }
      }
      setErrorGeneral(obtenerMensajeErrorPersonal(error));
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-texto">
          {modo === 'crear' ? 'Agregar persona' : `Editar a ${personaInicial?.nombre ?? 'persona'}`}
        </h1>
        <p className="text-sm text-texto-secundario">
          {modo === 'crear'
            ? 'Define el nombre, los roles y cómo podrá ingresar al sistema.'
            : 'Actualiza el nombre, los roles o el correo de esta persona.'}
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
          <fieldset className="border-0 p-0">
            <legend className="text-base font-semibold text-texto mb-4">Datos</legend>
            <div className="space-y-4">
              <CampoTexto
                ref={nombreRef}
                etiqueta="Nombre"
                name="nombre"
                tamano="md"
                value={nombre}
                error={errores.nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  if (errores.nombre) {
                    setErrores((prev) => {
                      const copia = { ...prev };
                      delete copia.nombre;
                      return copia;
                    });
                  }
                }}
                onBlur={() => validarAlSalir('nombre')}
                disabled={enviando}
                required
              />
            </div>
          </fieldset>

          <div className="border-t border-borde pt-6">
            <fieldset className="border-0 p-0">
              <legend className="text-base font-semibold text-texto mb-4">Roles</legend>
              <div
                ref={primeraCasillaRef}
                className="grid gap-2.5 sm:grid-cols-2"
                aria-describedby={errores.roles ? idErrorRoles : undefined}
              >
                {ORDEN_ROLES.map((rol) => (
                  <Casilla
                    key={rol}
                    name="roles"
                    value={rol}
                    etiqueta={ETIQUETAS_ROL[rol]}
                    checked={roles.includes(rol)}
                    onChange={() => alternarRol(rol)}
                    disabled={enviando}
                    aria-invalid={errores.roles ? true : undefined}
                  />
                ))}
              </div>
              {errores.roles ? (
                <p id={idErrorRoles} role="alert" className="mt-2 text-xs text-error">
                  {errores.roles}
                </p>
              ) : null}
            </fieldset>
          </div>

          <div className="border-t border-borde pt-6">
            <fieldset className="border-0 p-0">
              <legend className="text-base font-semibold text-texto mb-4">Acceso</legend>
              <div className="space-y-4">
                <div className="space-y-1">
                  <CampoTexto
                    ref={correoRef}
                    etiqueta={requiereCorreo ? 'Correo' : 'Correo (opcional)'}
                    name="correo"
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    tamano="md"
                    value={correo}
                    error={errores.correo}
                    onChange={(e) => {
                      setCorreo(e.target.value);
                      if (errores.correo) {
                        setErrores((prev) => {
                          const copia = { ...prev };
                          delete copia.correo;
                          return copia;
                        });
                      }
                    }}
                    onBlur={() => validarAlSalir('correo')}
                    disabled={enviando}
                    required={requiereCorreo}
                  />
                  <p className="text-xs text-texto-secundario">
                    Si agregas un correo, le enviamos una invitación para crear su contraseña.
                  </p>
                </div>

                {modo === 'crear' ? (
                  <div className="space-y-1">
                    <CampoTexto
                      ref={pinRef}
                      etiqueta="PIN (opcional)"
                      name="pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={4}
                      tamano="md"
                      value={pin}
                      error={errores.pin}
                      onChange={(e) => {
                        setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                        if (errores.pin) {
                          setErrores((prev) => {
                            const copia = { ...prev };
                            delete copia.pin;
                            return copia;
                          });
                        }
                      }}
                      onBlur={() => validarAlSalir('pin')}
                      disabled={enviando}
                    />
                    <p className="text-xs text-texto-secundario">
                      Lo usará en los equipos del local.
                    </p>
                  </div>
                ) : null}

                {mostrarAvisoSinAcceso ? (
                  <p
                    role="status"
                    className="rounded-control border border-alerta bg-alerta-suave px-3 py-2.5 text-sm text-alerta-texto"
                  >
                    Sin correo ni PIN, esta persona todavía no podrá entrar.
                  </p>
                ) : null}
              </div>
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Boton type="submit" disabled={enviando}>
              {enviando
                ? 'Guardando…'
                : modo === 'crear'
                  ? 'Agregar persona'
                  : 'Guardar cambios'}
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
