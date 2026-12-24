import { Activity, Building2, CreditCard, LifeBuoy } from 'lucide-react';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Acordeon, Tarjeta } from '@carrito/ui';
import { ShellModular, type GrupoNavegacion } from '@carrito/ui/shell';
import './estilos.css';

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

function App() {
  const [seccionActiva, setSeccionActiva] = useState('altas');
  const [busqueda, setBusqueda] = useState('');
  const etiquetaActiva = ETIQUETAS_SECCION[seccionActiva] ?? 'Altas';

  return (
    <ShellModular
      tituloApp="Brassa"
      ruta={['Plataforma', etiquetaActiva]}
      gruposNavegacion={GRUPOS_PLATAFORMA}
      itemActivo={seccionActiva}
      onNavegar={setSeccionActiva}
      placeholderBuscador="Buscar negocio o suscripción…"
      valorBusqueda={busqueda}
      onBuscar={setBusqueda}
      contenidoPaneles={{
        ayuda: (
          <div className="space-y-2">
            <Acordeon titulo="¿Qué incluye Plataforma?">
              Altas, suscripciones, soporte y métricas de la operación.
            </Acordeon>
          </div>
        ),
        acerca: (
          <p>
            Backoffice de DAGN GROUP. Versión BETA.
          </p>
        ),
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
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
