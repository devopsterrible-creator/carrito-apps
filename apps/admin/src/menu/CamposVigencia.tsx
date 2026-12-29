import { useId, type Ref } from 'react';
import { Casilla } from '@carrito/ui';
import {
  DIAS_SEMANA_ORDENADOS,
  FECHA_VIGENCIA_MAX,
  FECHA_VIGENCIA_MIN,
  construirVigencia,
  describirVigencia,
} from './vigencia';

export type ModoVigencia = 'siempre' | 'restringida';

export interface CamposVigenciaProps {
  modo: ModoVigencia;
  desde: string;
  hasta: string;
  diasSemana: number[];
  error?: string;
  errorDesde?: string;
  errorHasta?: string;
  disabled?: boolean;
  onCambiarModo: (modo: ModoVigencia) => void;
  onCambiarDesde: (valor: string) => void;
  onCambiarHasta: (valor: string) => void;
  onBlurDesde?: () => void;
  onBlurHasta?: () => void;
  onAlternarDia: (dia: number, marcado: boolean) => void;
  desdeRef?: Ref<HTMLInputElement>;
  hastaRef?: Ref<HTMLInputElement>;
}

/**
 * Grupo "¿Cuándo se ofrece?" para configurar la vigencia opcional de un combo.
 * Mantiene los valores de fechas y días al alternar a "Siempre" y volver.
 */
export function CamposVigencia({
  modo,
  desde,
  hasta,
  diasSemana,
  error,
  errorDesde,
  errorHasta,
  disabled,
  onCambiarModo,
  onCambiarDesde,
  onCambiarHasta,
  onBlurDesde,
  onBlurHasta,
  onAlternarDia,
  desdeRef,
  hastaRef,
}: CamposVigenciaProps) {
  const idRadioSiempre = useId();
  const idRadioRestringida = useId();
  const idDesde = useId();
  const idHasta = useId();
  const idErrorDesde = useId();
  const idErrorHasta = useId();
  const idError = useId();
  const nombreRadio = useId();

  const textoVigencia =
    modo === 'siempre'
      ? 'Siempre'
      : describirVigencia(construirVigencia({ desde, hasta, diasSemana }));

  const invalidoDesde = Boolean(errorDesde || error);
  const invalidoHasta = Boolean(errorHasta);

  return (
    <fieldset className="border-0 p-0">
      <legend className="text-base font-semibold text-texto mb-4">
        ¿Cuándo se ofrece?
      </legend>

      <div className="space-y-4">
        <div className="flex flex-col gap-2">
          <label
            htmlFor={idRadioSiempre}
            className={`min-h-12 flex items-center gap-3 rounded-control border px-3 py-2 cursor-pointer transition-colors hover:bg-superficie-sutil has-[:checked]:border-marca has-[:checked]:bg-marca-suave has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-marca ${
              disabled ? 'opacity-60 pointer-events-none' : 'border-borde bg-superficie'
            }`}
          >
            <input
              id={idRadioSiempre}
              type="radio"
              name={nombreRadio}
              value="siempre"
              checked={modo === 'siempre'}
              onChange={() => onCambiarModo('siempre')}
              disabled={disabled}
              className="size-5 shrink-0 accent-marca cursor-pointer outline-none"
            />
            <span className="text-sm font-medium text-texto">Siempre</span>
          </label>

          <label
            htmlFor={idRadioRestringida}
            className={`min-h-12 flex items-center gap-3 rounded-control border px-3 py-2 cursor-pointer transition-colors hover:bg-superficie-sutil has-[:checked]:border-marca has-[:checked]:bg-marca-suave has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-marca ${
              disabled ? 'opacity-60 pointer-events-none' : 'border-borde bg-superficie'
            }`}
          >
            <input
              id={idRadioRestringida}
              type="radio"
              name={nombreRadio}
              value="restringida"
              checked={modo === 'restringida'}
              onChange={() => onCambiarModo('restringida')}
              disabled={disabled}
              className="size-5 shrink-0 accent-marca cursor-pointer outline-none"
            />
            <span className="text-sm font-medium text-texto">
              Solo en ciertas fechas o días
            </span>
          </label>
        </div>

        {modo === 'restringida' ? (
          <div className="space-y-4 rounded-panel border border-borde bg-superficie-sutil p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="block space-y-1">
                <label htmlFor={idDesde} className="block text-sm font-medium text-texto">
                  Desde
                </label>
                <input
                  ref={desdeRef}
                  id={idDesde}
                  type="date"
                  min={FECHA_VIGENCIA_MIN}
                  max={FECHA_VIGENCIA_MAX}
                  value={desde}
                  onChange={(e) => onCambiarDesde(e.target.value)}
                  onBlur={onBlurDesde}
                  disabled={disabled}
                  aria-invalid={invalidoDesde ? true : undefined}
                  aria-describedby={
                    errorDesde ? idErrorDesde : error ? idError : undefined
                  }
                  className={`w-full min-h-12 h-12 rounded-control border bg-superficie px-3 text-sm text-texto outline-none focus:ring-2 disabled:opacity-50 ${
                    invalidoDesde
                      ? 'border-error focus:ring-error'
                      : 'border-borde-fuerte focus:ring-marca'
                  }`}
                />
                {errorDesde ? (
                  <p id={idErrorDesde} role="alert" className="text-xs text-error">
                    {errorDesde}
                  </p>
                ) : null}
              </div>

              <div className="block space-y-1">
                <label htmlFor={idHasta} className="block text-sm font-medium text-texto">
                  Hasta (último día incluido)
                </label>
                <input
                  ref={hastaRef}
                  id={idHasta}
                  type="date"
                  min={FECHA_VIGENCIA_MIN}
                  max={FECHA_VIGENCIA_MAX}
                  value={hasta}
                  onChange={(e) => onCambiarHasta(e.target.value)}
                  onBlur={onBlurHasta}
                  disabled={disabled}
                  aria-invalid={invalidoHasta ? true : undefined}
                  aria-describedby={errorHasta ? idErrorHasta : undefined}
                  className={`w-full min-h-12 h-12 rounded-control border bg-superficie px-3 text-sm text-texto outline-none focus:ring-2 disabled:opacity-50 ${
                    invalidoHasta
                      ? 'border-error focus:ring-error'
                      : 'border-borde-fuerte focus:ring-marca'
                  }`}
                />
                {errorHasta ? (
                  <p id={idErrorHasta} role="alert" className="text-xs text-error">
                    {errorHasta}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-texto-secundario">
                Si no marcas días, vale para todos.
              </p>
              <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
                {DIAS_SEMANA_ORDENADOS.map((dia) => (
                  <Casilla
                    key={dia.valor}
                    etiqueta={dia.nombre}
                    checked={diasSemana.includes(dia.valor)}
                    disabled={disabled}
                    onChange={(e) => onAlternarDia(dia.valor, e.target.checked)}
                  />
                ))}
              </div>
            </div>

            {error ? (
              <p id={idError} role="alert" className="text-xs text-error">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="text-sm text-texto-secundario">
          <span className="font-medium text-texto">Vigencia: </span>
          <span>{textoVigencia}</span>
        </p>
      </div>
    </fieldset>
  );
}
