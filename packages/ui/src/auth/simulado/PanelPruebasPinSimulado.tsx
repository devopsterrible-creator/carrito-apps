import { useState } from 'react';
import { Boton } from '../../componentes';
import {
  ETIQUETAS_ACCION_SENSIBLE,
  ORDEN_ACCIONES_SENSIBLES,
  type AccionSensible,
} from '../dispositivo';
import { MARCA_SIMULADO } from './servicioSimulado';

export interface PanelPruebasPinSimuladoProps {
  pedirPin: (accion: AccionSensible) => Promise<string | null>;
}

/**
 * Bloque exclusivo de desarrollo para probar el diálogo de PIN
 * en las cinco acciones sensibles sin mostrar nunca el token.
 */
export function PanelPruebasPinSimulado({ pedirPin }: PanelPruebasPinSimuladoProps) {
  const [ultimoEstado, setUltimoEstado] = useState<string | null>(null);

  const probar = async (accion: AccionSensible) => {
    setUltimoEstado(null);
    const token = await pedirPin(accion);
    if (token) {
      setUltimoEstado(`PIN aceptado para ${ETIQUETAS_ACCION_SENSIBLE[accion]}.`);
    }
  };

  return (
    <section
      data-marca-simulado={MARCA_SIMULADO}
      aria-label="Pruebas de PIN en desarrollo"
      className="rounded-panel border border-alerta bg-alerta-suave p-4 space-y-3"
    >
      <p className="text-sm font-medium text-alerta">
        Pruebas de PIN (solo desarrollo)
      </p>
      <div className="flex flex-wrap gap-2">
        {ORDEN_ACCIONES_SENSIBLES.map((accion) => (
          <Boton
            key={accion}
            variante="secundario"
            onClick={() => void probar(accion)}
          >
            Probar {ETIQUETAS_ACCION_SENSIBLE[accion]}
          </Boton>
        ))}
      </div>
      {ultimoEstado ? (
        <p role="status" className="text-sm font-medium text-ok">
          {ultimoEstado}
        </p>
      ) : null}
    </section>
  );
}
