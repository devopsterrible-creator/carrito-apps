import { Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Boton, Insignia, Tarjeta } from '@carrito/ui';
import { DialogoCambiarPin } from './DialogoCambiarPin';
import { DialogoDesactivar } from './DialogoDesactivar';
import {
  ETIQUETAS_ROL,
  obtenerMensajeErrorPersonal,
  type Persona,
  type ServicioPersonal,
} from './tipos';

export interface ListaPersonalProps {
  servicio: ServicioPersonal;
  aviso?: string | null;
  claveRecarga?: number;
  onPersonasCargadas?: (personas: Persona[]) => void;
  onAgregar: () => void;
  onEditar: (persona: Persona) => void;
}

function combinarSinDuplicados(base: Persona[], nuevos: Persona[]): Persona[] {
  const mapa = new Map<string, Persona>();
  for (const item of base) mapa.set(item.id, item);
  for (const item of nuevos) mapa.set(item.id, item);
  return Array.from(mapa.values());
}

export function ListaPersonal({
  servicio,
  aviso,
  claveRecarga = 0,
  onPersonasCargadas,
  onAgregar,
  onEditar,
}: ListaPersonalProps) {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [siguiente, setSiguiente] = useState<string | null>(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorInicial, setErrorInicial] = useState<string | null>(null);
  const [errorMas, setErrorMas] = useState<string | null>(null);
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [personaPin, setPersonaPin] = useState<Persona | null>(null);
  const [personaDesactivar, setPersonaDesactivar] = useState<Persona | null>(null);
  const [reactivandoId, setReactivandoId] = useState<string | null>(null);

  const solicitudIdRef = useRef(0);
  const onPersonasCargadasRef = useRef(onPersonasCargadas);
  const reactivarFocoPendienteRef = useRef<string | null>(null);
  const botonesReactivarRef = useRef<Map<string, HTMLButtonElement[]>>(new Map());

  useEffect(() => {
    onPersonasCargadasRef.current = onPersonasCargadas;
  }, [onPersonasCargadas]);

  useEffect(() => {
    if (personas.length > 0) {
      onPersonasCargadasRef.current?.(personas);
    }
  }, [personas]);

  useEffect(() => {
    const idPendiente = reactivarFocoPendienteRef.current;
    if (!idPendiente || personaDesactivar !== null) return;
    const candidatos = botonesReactivarRef.current.get(idPendiente) ?? [];
    const visible =
      candidatos.find((btn) => btn.isConnected && btn.getClientRects().length > 0) ??
      candidatos.find((btn) => btn.isConnected);
    if (visible) {
      reactivarFocoPendienteRef.current = null;
      visible.focus();
    }
  }, [personas, personaDesactivar]);

  const registrarBotonReactivar = (personaId: string) => (el: HTMLButtonElement | null) => {
    const actuales = botonesReactivarRef.current.get(personaId) ?? [];
    if (el) {
      if (!actuales.includes(el)) {
        botonesReactivarRef.current.set(personaId, [...actuales, el]);
      }
    } else {
      botonesReactivarRef.current.set(
        personaId,
        actuales.filter((btn) => btn.isConnected),
      );
    }
  };

  const cargarPrimeraPagina = useCallback(async () => {
    const idActual = solicitudIdRef.current + 1;
    solicitudIdRef.current = idActual;
    setCargandoInicial(true);
    setErrorInicial(null);
    setErrorMas(null);
    try {
      const pagina = await servicio.listar(undefined);
      if (solicitudIdRef.current !== idActual) return;
      setPersonas(pagina.elementos);
      setSiguiente(pagina.siguiente);
    } catch (error: unknown) {
      if (solicitudIdRef.current !== idActual) return;
      setErrorInicial(obtenerMensajeErrorPersonal(error));
    } finally {
      if (solicitudIdRef.current === idActual) {
        setCargandoInicial(false);
      }
    }
  }, [servicio]);

  useEffect(() => {
    void cargarPrimeraPagina();
  }, [cargarPrimeraPagina, claveRecarga]);

  const cargarSiguientePagina = async () => {
    if (!siguiente || cargandoMas) return;
    const idActual = solicitudIdRef.current + 1;
    solicitudIdRef.current = idActual;
    setCargandoMas(true);
    setErrorMas(null);
    try {
      const pagina = await servicio.listar(siguiente);
      if (solicitudIdRef.current !== idActual) return;
      setPersonas((previas) => combinarSinDuplicados(previas, pagina.elementos));
      setSiguiente(pagina.siguiente);
    } catch (error: unknown) {
      if (solicitudIdRef.current !== idActual) return;
      setErrorMas(obtenerMensajeErrorPersonal(error));
    } finally {
      if (solicitudIdRef.current === idActual) {
        setCargandoMas(false);
      }
    }
  };

  const reemplazarPersona = (actualizada: Persona) => {
    setPersonas((previas) =>
      previas.map((item) => (item.id === actualizada.id ? actualizada : item)),
    );
  };

  const reactivar = async (persona: Persona) => {
    if (reactivandoId) return;
    setReactivandoId(persona.id);
    setErrorAccion(null);
    setAvisoLocal(null);
    try {
      const actualizada = await servicio.editar(persona.id, {
        nombre: persona.nombre,
        roles: persona.roles,
        activo: true,
        correo: persona.correo,
      });
      reemplazarPersona(actualizada);
      setAvisoLocal(`Reactivamos a ${actualizada.nombre}.`);
    } catch (error: unknown) {
      setErrorAccion(obtenerMensajeErrorPersonal(error));
    } finally {
      setReactivandoId(null);
    }
  };

  const avisoVisible = avisoLocal ?? aviso ?? null;

  const renderInsigniasEstado = (persona: Persona) => (
    <div className="flex flex-wrap gap-1.5">
      <Insignia variante={persona.activo ? 'ok' : 'neutro'}>
        {persona.activo ? 'Activo' : 'Inactivo'}
      </Insignia>
      {persona.invitacionPendiente ? (
        <Insignia variante="alerta">Invitación pendiente</Insignia>
      ) : null}
      {!persona.tienePin ? <Insignia variante="neutro">Sin PIN</Insignia> : null}
    </div>
  );

  const renderAcciones = (persona: Persona) => (
    <div className="flex flex-wrap gap-2">
      <Boton
        variante="secundario"
        tamano="sm"
        aria-label={`Editar a ${persona.nombre}`}
        onClick={() => onEditar(persona)}
      >
        Editar
      </Boton>
      <Boton
        variante="secundario"
        tamano="sm"
        aria-label={`Cambiar PIN de ${persona.nombre}`}
        onClick={() => {
          setAvisoLocal(null);
          setErrorAccion(null);
          setPersonaPin(persona);
        }}
      >
        Cambiar PIN
      </Boton>
      {persona.activo ? (
        <Boton
          variante="peligro"
          tamano="sm"
          aria-label={`Desactivar a ${persona.nombre}`}
          onClick={() => {
            setAvisoLocal(null);
            setErrorAccion(null);
            setPersonaDesactivar(persona);
          }}
        >
          Desactivar
        </Boton>
      ) : (
        <button
          ref={registrarBotonReactivar(persona.id)}
          type="button"
          aria-label={`Reactivar a ${persona.nombre}`}
          disabled={reactivandoId === persona.id}
          onClick={() => void reactivar(persona)}
          className="inline-flex items-center justify-center rounded-control font-medium transition-colors outline-none disabled:opacity-70 disabled:pointer-events-none cursor-pointer bg-superficie text-texto border border-borde-fuerte hover:bg-superficie-sutil focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca min-h-12 px-3 text-xs gap-1.5"
        >
          {reactivandoId === persona.id ? 'Guardando…' : 'Reactivar'}
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-texto">Personal</h1>
        <Boton onClick={onAgregar}>
          <Plus aria-hidden="true" className="size-4 shrink-0" />
          <span>Agregar persona</span>
        </Boton>
      </div>

      {avisoVisible ? (
        <div
          role="status"
          className="rounded-control border border-ok bg-ok-suave px-4 py-3 text-sm text-ok-texto"
        >
          {avisoVisible}
        </div>
      ) : null}

      {errorAccion ? (
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-4 py-3 text-sm text-error"
        >
          {errorAccion}
        </div>
      ) : null}

      <Tarjeta as="section" vidrio className="p-4 sm:p-5 space-y-4">
        {cargandoInicial ? (
          <p role="status" className="text-sm text-texto-secundario py-6 text-center">
            Cargando personal…
          </p>
        ) : errorInicial ? (
          <div className="space-y-3 py-4">
            <div
              role="alert"
              className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
            >
              {errorInicial}
            </div>
            <Boton variante="secundario" onClick={() => void cargarPrimeraPagina()}>
              Reintentar
            </Boton>
          </div>
        ) : personas.length === 0 ? (
          <div className="py-8 text-center space-y-4">
            <p className="text-sm text-texto-secundario">
              Todavía no hay personas. Agrega la primera.
            </p>
            <Boton onClick={onAgregar}>
              <Plus aria-hidden="true" className="size-4 shrink-0" />
              <span>Agregar persona</span>
            </Boton>
          </div>
        ) : (
          <>
            {/* Vista escritorio: tabla */}
            <div className="hidden md:block overflow-x-auto scroll-fino">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-borde text-xs uppercase tracking-wide text-texto-secundario">
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Persona
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Roles
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Estado
                    </th>
                    <th scope="col" className="py-2.5 font-medium">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borde">
                  {personas.map((persona) => (
                    <tr key={persona.id} className="text-texto align-top">
                      <td className="py-3 pr-4">
                        <p className="font-medium">{persona.nombre}</p>
                        <p className="text-xs text-texto-secundario">
                          {persona.correo ?? 'Sin correo'}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-texto-secundario">
                        {persona.roles.map((rol) => ETIQUETAS_ROL[rol]).join(', ')}
                      </td>
                      <td className="py-3 pr-4">{renderInsigniasEstado(persona)}</td>
                      <td className="py-3">{renderAcciones(persona)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Vista móvil (360 px): tarjetas sin scroll horizontal */}
            <ul className="md:hidden space-y-3" aria-label="Lista de personal">
              {personas.map((persona) => (
                <li
                  key={persona.id}
                  className="rounded-panel border border-borde bg-superficie p-4 space-y-3"
                >
                  <div className="space-y-1">
                    <p className="font-medium text-texto break-words">{persona.nombre}</p>
                    <p className="text-xs text-texto-secundario break-all">
                      {persona.correo ?? 'Sin correo'}
                    </p>
                    <p className="text-sm text-texto-secundario">
                      {persona.roles.map((rol) => ETIQUETAS_ROL[rol]).join(', ')}
                    </p>
                  </div>
                  {renderInsigniasEstado(persona)}
                  <div className="pt-2 border-t border-borde">{renderAcciones(persona)}</div>
                </li>
              ))}
            </ul>

            {errorMas ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-error bg-error-suave px-3 py-2.5 text-sm text-error"
              >
                <span>{errorMas}</span>
                <Boton
                  variante="secundario"
                  tamano="sm"
                  onClick={() => void cargarSiguientePagina()}
                >
                  Reintentar
                </Boton>
              </div>
            ) : null}

            {siguiente !== null && !errorMas ? (
              <div className="pt-2 flex justify-center">
                <Boton
                  variante="secundario"
                  disabled={cargandoMas}
                  onClick={() => void cargarSiguientePagina()}
                >
                  {cargandoMas ? 'Cargando…' : 'Cargar más'}
                </Boton>
              </div>
            ) : null}
          </>
        )}
      </Tarjeta>

      <DialogoCambiarPin
        persona={personaPin}
        servicio={servicio}
        onGuardado={(actualizada) => {
          reemplazarPersona(actualizada);
          setPersonaPin(null);
          setAvisoLocal(`Cambiamos el PIN de ${actualizada.nombre}.`);
        }}
        onCerrar={() => setPersonaPin(null)}
      />

      <DialogoDesactivar
        persona={personaDesactivar}
        servicio={servicio}
        onDesactivado={(actualizada) => {
          reactivarFocoPendienteRef.current = actualizada.id;
          reemplazarPersona(actualizada);
          setPersonaDesactivar(null);
          setAvisoLocal(`Desactivamos a ${actualizada.nombre}.`);
        }}
        onCerrar={() => setPersonaDesactivar(null)}
      />
    </div>
  );
}
