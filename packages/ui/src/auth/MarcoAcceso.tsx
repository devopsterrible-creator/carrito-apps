import type { ReactNode } from 'react';
import { Tarjeta } from '../componentes';

export interface MarcoAccesoProps {
  titulo: string;
  subtitulo?: string;
  etiquetaApp?: string;
  franjaSuperior?: ReactNode;
  vidrio?: boolean;
  children: ReactNode;
}

export function MarcoAcceso({
  titulo,
  subtitulo,
  etiquetaApp,
  franjaSuperior,
  vidrio = true,
  children,
}: MarcoAccesoProps) {
  return (
    <div className="min-h-dvh bg-fondo text-texto flex flex-col">
      {franjaSuperior}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <Tarjeta as="section" vidrio={vidrio} className="w-full max-w-md p-5 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            {etiquetaApp ? (
              <p className="text-xs font-medium uppercase tracking-wide text-texto-secundario">
                {etiquetaApp}
              </p>
            ) : null}
            <h1 className="text-2xl font-semibold text-texto">{titulo}</h1>
            {subtitulo ? (
              <p className="text-sm text-texto-secundario">{subtitulo}</p>
            ) : null}
          </div>
          {children}
        </Tarjeta>
      </main>
    </div>
  );
}
