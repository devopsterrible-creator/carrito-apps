import {
  ArrowLeftRight,
  BookOpen,
  ChefHat,
  ClipboardList,
  Clock,
  CreditCard,
  QrCode,
} from 'lucide-react';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Acordeon, Tarjeta } from '@carrito/ui';
import { ShellModular, type GrupoNavegacion } from '@carrito/ui/shell';
import './estilos.css';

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

function App() {
  const [seccionActiva, setSeccionActiva] = useState('pedidos');
  const [busqueda, setBusqueda] = useState('');
  const etiquetaActiva = ETIQUETAS_SECCION[seccionActiva] ?? 'Pedidos';

  return (
    <ShellModular
      tituloApp="Brassa"
      ruta={['Administración', etiquetaActiva]}
      gruposNavegacion={GRUPOS_ADMIN}
      itemActivo={seccionActiva}
      onNavegar={setSeccionActiva}
      placeholderBuscador="Buscar pedido, producto o mesa…"
      valorBusqueda={busqueda}
      onBuscar={setBusqueda}
      contenidoPaneles={{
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
        acerca: (
          <p>
            Administración del negocio. Versión BETA.
          </p>
        ),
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
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
