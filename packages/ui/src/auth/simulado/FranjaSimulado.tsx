import { MARCA_SIMULADO } from './servicioSimulado';

export function FranjaSimulado() {
  return (
    <div
      data-marca-simulado={MARCA_SIMULADO}
      className="shrink-0 border-b border-alerta bg-alerta-suave px-4 py-1.5 text-center text-xs font-medium text-alerta"
    >
      Datos de prueba — servicio simulado solo para desarrollo
    </div>
  );
}
