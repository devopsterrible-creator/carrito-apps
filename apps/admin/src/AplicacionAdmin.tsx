import {
  ArrowLeftRight,
  BookOpen,
  ChefHat,
  ClipboardList,
  Clock,
  CreditCard,
  QrCode,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Acordeon, Boton, Tarjeta } from '@carrito/ui';
import {
  FlujoAcceso,
  MENSAJE_SERVICIO_NO_DISPONIBLE,
  PantallaServicioNoDisponible,
  ProveedorSesion,
  obtenerIniciales,
  useRuta,
  useSesion,
  type PerfilUsuario,
  type ServicioSesion,
} from '@carrito/ui/auth';
import { ShellModular, type GrupoNavegacion } from '@carrito/ui/shell';
import {
  FormularioPersona,
  ListaPersonal,
  obtenerMensajeErrorPersonal,
  type Persona,
  type ServicioPersonal,
} from './personal';

const GRUPOS_ADMIN: GrupoNavegacion[] = [
  {
    titulo: 'Operación',
    items: [
      { id: 'pedidos', etiqueta: 'Pedidos', icono: <ClipboardList className="size-4" /> },
      { id: 'cocina', etiqueta: 'Cocina', icono: <ChefHat className="size-4" /> },
      { id: 'caja', etiqueta: 'Caja', icono: <CreditCard className="size-4" /> },
      { id: 'carta', etiqueta: 'Carta', icono: <BookOpen className="size-4" /> },
      { id: 'cierre', etiqueta: 'Cierre de turno', icono: <Clock className="size-4" /> },
    ],
  },
  {
    titulo: 'Negocio',
    items: [
      { id: 'mesas', etiqueta: 'Mesas y QR', icono: <QrCode className="size-4" /> },
      { id: 'personal', etiqueta: 'Personal', icono: <Users className="size-4" /> },
      { id: 'movimientos', etiqueta: 'Movimientos', icono: <ArrowLeftRight className="size-4" /> },
    ],
  },
];

const ETIQUETAS_SECCION: Record<string, string> = {
  pedidos: 'Pedidos',
  cocina: 'Cocina',
  caja: 'Caja',
  carta: 'Carta',
  cierre: 'Cierre de turno',
  mesas: 'Mesas y QR',
  personal: 'Personal',
  movimientos: 'Movimientos',
};

function seccionDesdeRuta(ruta: string): string {
  const segmento = ruta.replace(/^\/+/, '').split('/')[0];
  return segmento && segmento in ETIQUETAS_SECCION ? segmento : 'pedidos';
}

function esAdmin(perfil: PerfilUsuario): boolean {
  return perfil.roles.includes('administracion');
}

function EditorPersonaPorRuta({
  idPersona,
  personaEnCache,
  servicio,
  onGuardado,
  onVolver,
}: {
  idPersona: string;
  personaEnCache?: Persona;
  servicio: ServicioPersonal;
  onGuardado: (persona: Persona) => void;
  onVolver: () => void;
}) {
  const [persona, setPersona] = useState<Persona | null>(personaEnCache ?? null);
  const [buscando, setBuscando] = useState(!personaEnCache);
  const [noEncontrada, setNoEncontrada] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buscar = useCallback(async () => {
    setBuscando(true);
    setNoEncontrada(false);
    setError(null);

    try {
      let cursor: string | undefined;
      for (;;) {
        const pagina = await servicio.listar(cursor);
        const encontrada = pagina.elementos.find((item) => item.id === idPersona);
        if (encontrada) {
          setPersona(encontrada);
          return;
        }
        if (!pagina.siguiente) {
          setNoEncontrada(true);
          return;
        }
        cursor = pagina.siguiente;
      }
    } catch (err: unknown) {
      setError(obtenerMensajeErrorPersonal(err));
    } finally {
      setBuscando(false);
    }
  }, [idPersona, servicio]);

  useEffect(() => {
    if (personaEnCache && personaEnCache.id === idPersona) {
      setPersona(personaEnCache);
      setBuscando(false);
      setNoEncontrada(false);
      setError(null);
      return;
    }
    let activo = true;
    setBuscando(true);
    setNoEncontrada(false);
    setError(null);

    const ejecutar = async () => {
      try {
        let cursor: string | undefined;
        for (;;) {
          const pagina = await servicio.listar(cursor);
          if (!activo) return;
          const encontrada = pagina.elementos.find((item) => item.id === idPersona);
          if (encontrada) {
            setPersona(encontrada);
            return;
          }
          if (!pagina.siguiente) {
            setNoEncontrada(true);
            return;
          }
          cursor = pagina.siguiente;
        }
      } catch (err: unknown) {
        if (!activo) return;
        setError(obtenerMensajeErrorPersonal(err));
      } finally {
        if (activo) {
          setBuscando(false);
        }
      }
    };

    void ejecutar();
    return () => {
      activo = false;
    };
  }, [idPersona, personaEnCache, servicio]);

  if (buscando) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-2 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Personal</h1>
        <p role="status" className="text-sm text-texto-secundario">
          Cargando persona…
        </p>
      </Tarjeta>
    );
  }

  if (error) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">Personal</h1>
        <div
          role="alert"
          className="rounded-control border border-error bg-error-suave px-3 py-3 text-sm text-error"
        >
          {error}
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton variante="secundario" onClick={() => void buscar()}>
            Reintentar
          </Boton>
          <Boton variante="fantasma" onClick={onVolver}>
            Volver a Personal
          </Boton>
        </div>
      </Tarjeta>
    );
  }

  if (noEncontrada || !persona) {
    return (
      <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
        <h1 className="text-xl font-semibold text-texto">No encontramos a esta persona</h1>
        <p className="text-sm text-texto-secundario">
          Puede que el enlace sea antiguo o que el registro ya no esté disponible.
        </p>
        <Boton variante="secundario" onClick={onVolver}>
          Volver a Personal
        </Boton>
      </Tarjeta>
    );
  }

  return (
    <FormularioPersona
      modo="editar"
      personaInicial={persona}
      servicio={servicio}
      onGuardado={(actualizada) => onGuardado(actualizada)}
      onCancelar={onVolver}
    />
  );
}

function ContenidoAdmin({
  ruta,
  navegar,
  franjaSuperior,
  servicioPersonal,
}: {
  ruta: string;
  navegar: (nuevaRuta: string) => void;
  franjaSuperior?: ReactNode;
  servicioPersonal?: ServicioPersonal | null;
}) {
  const { sesion, salir } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [avisoPersonal, setAvisoPersonal] = useState<string | null>(null);
  const [claveRecargaPersonal, setClaveRecargaPersonal] = useState(0);
  const [personasCache, setPersonasCache] = useState<Map<string, Persona>>(() => new Map());

  const seccionActiva = seccionDesdeRuta(ruta);
  const etiquetaActiva = ETIQUETAS_SECCION[seccionActiva] ?? 'Pedidos';
  const nombreUsuario = sesion?.perfil.nombre ?? '';
  const nombreNegocio = sesion?.perfil.nombreNegocio;

  const esNuevoPersonal = ruta === '/personal/nuevo';
  const coincidenciaEditar = /^\/personal\/([^/]+)$/.exec(ruta);
  let idEditarPersonal: string | null = null;
  let rutaPersonaMalFormada = false;
  if (coincidenciaEditar && coincidenciaEditar[1] !== 'nuevo') {
    try {
      idEditarPersonal = decodeURIComponent(coincidenciaEditar[1]);
    } catch {
      rutaPersonaMalFormada = true;
    }
  }

  const rutaShell = esNuevoPersonal
    ? ['Administración', 'Personal', 'Agregar persona']
    : idEditarPersonal || rutaPersonaMalFormada
      ? ['Administración', 'Personal', 'Editar']
      : ['Administración', etiquetaActiva];

  const registrarPersonasCargadas = useCallback((lista: Persona[]) => {
    setPersonasCache((prev) => {
      const mapa = new Map(prev);
      for (const persona of lista) {
        mapa.set(persona.id, persona);
      }
      return mapa;
    });
  }, []);

  const manejarNavegar = (id: string) => {
    if (id !== 'personal') {
      setAvisoPersonal(null);
    }
    navegar(`/${id}`);
  };

  const renderContenidoPrincipal = () => {
    if (seccionActiva === 'personal') {
      if (!servicioPersonal) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-3">
            <h1 className="text-xl font-semibold text-texto">Personal</h1>
            <div
              role="alert"
              className="rounded-control border border-alerta bg-alerta-suave px-3 py-3 text-sm text-alerta-texto"
            >
              {MENSAJE_SERVICIO_NO_DISPONIBLE}
            </div>
          </Tarjeta>
        );
      }

      if (esNuevoPersonal) {
        return (
          <FormularioPersona
            modo="crear"
            servicio={servicioPersonal}
            onGuardado={(creada, correoEnviado) => {
              setPersonasCache((prev) => new Map(prev).set(creada.id, creada));
              const mensajeBase = `Agregamos a ${creada.nombre}.`;
              setAvisoPersonal(
                correoEnviado
                  ? `${mensajeBase} Enviamos la invitación a ${correoEnviado}.`
                  : mensajeBase,
              );
              setClaveRecargaPersonal((n) => n + 1);
              navegar('/personal');
            }}
            onCancelar={() => navegar('/personal')}
          />
        );
      }

      if (rutaPersonaMalFormada) {
        return (
          <Tarjeta as="section" vidrio className="p-5 space-y-4 max-w-2xl">
            <h1 className="text-xl font-semibold text-texto">No encontramos a esta persona</h1>
            <p className="text-sm text-texto-secundario">
              Puede que el enlace sea antiguo o que el registro ya no esté disponible.
            </p>
            <Boton variante="secundario" onClick={() => navegar('/personal')}>
              Volver a Personal
            </Boton>
          </Tarjeta>
        );
      }

      if (idEditarPersonal) {
        return (
          <EditorPersonaPorRuta
            idPersona={idEditarPersonal}
            personaEnCache={personasCache.get(idEditarPersonal)}
            servicio={servicioPersonal}
            onGuardado={(actualizada) => {
              setPersonasCache((prev) => new Map(prev).set(actualizada.id, actualizada));
              setAvisoPersonal(`Guardamos los cambios de ${actualizada.nombre}.`);
              setClaveRecargaPersonal((n) => n + 1);
              navegar('/personal');
            }}
            onVolver={() => navegar('/personal')}
          />
        );
      }

      return (
        <ListaPersonal
          servicio={servicioPersonal}
          aviso={avisoPersonal}
          claveRecarga={claveRecargaPersonal}
          onPersonasCargadas={registrarPersonasCargadas}
          onAgregar={() => {
            setAvisoPersonal(null);
            navegar('/personal/nuevo');
          }}
          onEditar={(persona) => {
            setAvisoPersonal(null);
            setPersonasCache((prev) => new Map(prev).set(persona.id, persona));
            navegar(`/personal/${encodeURIComponent(persona.id)}`);
          }}
        />
      );
    }

    return (
      <Tarjeta as="section" vidrio className="p-5">
        <h1 className="text-xl font-semibold text-texto">{etiquetaActiva}</h1>
        <p className="mt-1 text-sm text-texto-secundario">
          Administración del negocio.
        </p>
        {busqueda.trim() ? (
          <p className="mt-3 text-sm text-texto-tenue">Búsqueda actual: {busqueda}</p>
        ) : null}
      </Tarjeta>
    );
  };

  return (
    <div className="flex flex-col h-dvh">
      {franjaSuperior}
      <div className="flex-1 min-h-0">
        <ShellModular
          tituloApp="Brassa"
          ruta={rutaShell}
          gruposNavegacion={GRUPOS_ADMIN}
          itemActivo={seccionActiva}
          onNavegar={manejarNavegar}
          placeholderBuscador="Buscar pedido, producto o mesa…"
          valorBusqueda={busqueda}
          onBuscar={setBusqueda}
          inicialesCuenta={obtenerIniciales(nombreUsuario)}
          contenidoPaneles={{
            perfil: (
              <div className="space-y-1">
                <p className="font-medium text-texto">{nombreUsuario}</p>
                {nombreNegocio ? (
                  <p className="text-xs text-texto-secundario">{nombreNegocio}</p>
                ) : null}
              </div>
            ),
            cuenta: (
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="font-medium text-texto">{nombreUsuario}</p>
                  {nombreNegocio ? (
                    <p className="text-xs text-texto-secundario">{nombreNegocio}</p>
                  ) : null}
                </div>
                <Boton variante="secundario" onClick={() => void salir()} className="w-full">
                  Cerrar sesión
                </Boton>
              </div>
            ),
            ayuda: (
              <div className="space-y-2">
                <Acordeon titulo="¿Cómo se abre una sección?">
                  Usa el menú izquierdo para cambiar entre vistas de operación y negocio.
                </Acordeon>
                <Acordeon titulo="¿Cómo se cierra este panel?">
                  Pulsa el botón cerrar en la esquina superior derecha o la tecla Escape.
                </Acordeon>
              </div>
            ),
            acerca: <p>Administración del negocio. Versión BETA.</p>,
          }}
        >
          {renderContenidoPrincipal()}
        </ShellModular>
      </div>
    </div>
  );
}

export interface AplicacionAdminProps {
  servicio: ServicioSesion | null;
  servicioPersonal?: ServicioPersonal | null;
  franjaSuperior?: ReactNode;
}

export function AplicacionAdmin({
  servicio,
  servicioPersonal = null,
  franjaSuperior,
}: AplicacionAdminProps) {
  const { ruta, navegar } = useRuta();

  if (!servicio) {
    return (
      <PantallaServicioNoDisponible
        tituloApp="Administración"
        franjaSuperior={franjaSuperior}
      />
    );
  }

  return (
    <ProveedorSesion servicio={servicio}>
      <FlujoAcceso
        tituloApp="Administración"
        ruta={ruta}
        navegar={navegar}
        permitirInvitacion
        tieneAcceso={esAdmin}
        franjaSuperior={franjaSuperior}
      >
        <ContenidoAdmin
          ruta={ruta}
          navegar={navegar}
          franjaSuperior={franjaSuperior}
          servicioPersonal={servicioPersonal}
        />
      </FlujoAcceso>
    </ProveedorSesion>
  );
}
