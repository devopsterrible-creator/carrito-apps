import { Activity, Building2, CreditCard, LifeBuoy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Acordeon, Boton, Tarjeta } from '@carrito/ui';
import {
  FlujoAcceso,
  PantallaServicioNoDisponible,
  ProveedorSesion,
  obtenerIniciales,
  useRuta,
  useSesion,
  type PerfilUsuario,
  type ServicioSesion,
} from '@carrito/ui/auth';
import { ShellModular, type GrupoNavegacion } from '@carrito/ui/shell';

const GRUPOS_PLATAFORMA: GrupoNavegacion[] = [
  {
    titulo: 'Plataforma',
    items: [
      { id: 'altas', etiqueta: 'Altas', icono: <Building2 className="size-4" /> },
      { id: 'suscripciones', etiqueta: 'Suscripciones', icono: <CreditCard className="size-4" /> },
      { id: 'metricas', etiqueta: 'Métricas', icono: <Activity className="size-4" /> },
    ],
  },
  {
    titulo: 'Operación',
    items: [
      { id: 'soporte', etiqueta: 'Soporte', icono: <LifeBuoy className="size-4" /> },
    ],
  },
];

const ETIQUETAS_SECCION: Record<string, string> = {
  altas: 'Altas',
  suscripciones: 'Suscripciones',
  metricas: 'Métricas',
  soporte: 'Soporte',
};

function seccionDesdeRuta(ruta: string): string {
  const segmento = ruta.replace(/^\/+/, '').split('/')[0];
  return segmento && segmento in ETIQUETAS_SECCION ? segmento : 'altas';
}

function esUsuarioPlataforma(perfil: PerfilUsuario): boolean {
  return perfil.esPlataforma;
}

function ContenidoPlataforma({
  ruta,
  navegar,
  franjaSuperior,
}: {
  ruta: string;
  navegar: (nuevaRuta: string) => void;
  franjaSuperior?: ReactNode;
}) {
  const { sesion, salir } = useSesion();
  const [busqueda, setBusqueda] = useState('');

  const seccionActiva = seccionDesdeRuta(ruta);
  const etiquetaActiva = ETIQUETAS_SECCION[seccionActiva] ?? 'Altas';
  const nombreUsuario = sesion?.perfil.nombre ?? '';

  return (
    <div className="flex flex-col h-dvh">
      {franjaSuperior}
      <div className="flex-1 min-h-0">
        <ShellModular
          tituloApp="Brassa"
          ruta={['Plataforma', etiquetaActiva]}
          gruposNavegacion={GRUPOS_PLATAFORMA}
          itemActivo={seccionActiva}
          onNavegar={(id) => navegar(`/${id}`)}
          placeholderBuscador="Buscar negocio o suscripción…"
          valorBusqueda={busqueda}
          onBuscar={setBusqueda}
          inicialesCuenta={obtenerIniciales(nombreUsuario)}
          contenidoPaneles={{
            perfil: (
              <div className="space-y-1">
                <p className="font-medium text-texto">{nombreUsuario}</p>
                <p className="text-xs text-texto-secundario">Plataforma DAGN GROUP</p>
              </div>
            ),
            cuenta: (
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="font-medium text-texto">{nombreUsuario}</p>
                  <p className="text-xs text-texto-secundario">Plataforma DAGN GROUP</p>
                </div>
                <Boton variante="secundario" onClick={() => void salir()} className="w-full">
                  Cerrar sesión
                </Boton>
              </div>
            ),
            ayuda: (
              <div className="space-y-2">
                <Acordeon titulo="¿Qué incluye Plataforma?">
                  Altas, suscripciones, soporte y métricas de la operación.
                </Acordeon>
              </div>
            ),
            acerca: <p>Backoffice de DAGN GROUP. Versión BETA.</p>,
          }}
        >
          <Tarjeta as="section" vidrio className="p-5">
            <h1 className="text-xl font-semibold text-texto">{etiquetaActiva}</h1>
            <p className="mt-1 text-sm text-texto-secundario">
              Backoffice de DAGN: altas, suscripciones, soporte y métricas.
            </p>
            {busqueda.trim() ? (
              <p className="mt-3 text-sm text-texto-tenue">Búsqueda actual: {busqueda}</p>
            ) : null}
          </Tarjeta>
        </ShellModular>
      </div>
    </div>
  );
}

export interface AplicacionPlataformaProps {
  servicio: ServicioSesion | null;
  franjaSuperior?: ReactNode;
}

export function AplicacionPlataforma({
  servicio,
  franjaSuperior,
}: AplicacionPlataformaProps) {
  const { ruta, navegar } = useRuta();

  if (!servicio) {
    return (
      <PantallaServicioNoDisponible
        tituloApp="Plataforma"
        franjaSuperior={franjaSuperior}
      />
    );
  }

  return (
    <ProveedorSesion servicio={servicio}>
      <FlujoAcceso
        tituloApp="Plataforma"
        ruta={ruta}
        navegar={navegar}
        permitirInvitacion={false}
        tieneAcceso={esUsuarioPlataforma}
        franjaSuperior={franjaSuperior}
      >
        <ContenidoPlataforma
          ruta={ruta}
          navegar={navegar}
          franjaSuperior={franjaSuperior}
        />
      </FlujoAcceso>
    </ProveedorSesion>
  );
}
