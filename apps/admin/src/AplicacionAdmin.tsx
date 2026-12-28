import {
  ArrowLeftRight,
  BookOpen,
  ChefHat,
  ClipboardList,
  Clock,
  CreditCard,
  QrCode,
} from 'lucide-react';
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
  movimientos: 'Movimientos',
};

function seccionDesdeRuta(ruta: string): string {
  const segmento = ruta.replace(/^\/+/, '').split('/')[0];
  return segmento && segmento in ETIQUETAS_SECCION ? segmento : 'pedidos';
}

function esAdmin(perfil: PerfilUsuario): boolean {
  return perfil.roles.includes('administracion');
}

function ContenidoAdmin({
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
  const etiquetaActiva = ETIQUETAS_SECCION[seccionActiva] ?? 'Pedidos';
  const nombreUsuario = sesion?.perfil.nombre ?? '';
  const nombreNegocio = sesion?.perfil.nombreNegocio;

  return (
    <div className="flex flex-col h-dvh">
      {franjaSuperior}
      <div className="flex-1 min-h-0">
        <ShellModular
          tituloApp="Brassa"
          ruta={['Administración', etiquetaActiva]}
          gruposNavegacion={GRUPOS_ADMIN}
          itemActivo={seccionActiva}
          onNavegar={(id) => navegar(`/${id}`)}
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
          <Tarjeta as="section" vidrio className="p-5">
            <h1 className="text-xl font-semibold text-texto">{etiquetaActiva}</h1>
            <p className="mt-1 text-sm text-texto-secundario">
              Administración del negocio.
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

export interface AplicacionAdminProps {
  servicio: ServicioSesion | null;
  franjaSuperior?: ReactNode;
}

export function AplicacionAdmin({ servicio, franjaSuperior }: AplicacionAdminProps) {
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
        <ContenidoAdmin ruta={ruta} navegar={navegar} franjaSuperior={franjaSuperior} />
      </FlujoAcceso>
    </ProveedorSesion>
  );
}
