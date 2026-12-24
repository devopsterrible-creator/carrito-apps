import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export interface AcordeonProps {
  titulo: string;
  children: ReactNode;
  abiertoInicial?: boolean;
  className?: string;
}

export function Acordeon({
  titulo,
  children,
  abiertoInicial = false,
  className = '',
}: AcordeonProps) {
  return (
    <details
      open={abiertoInicial}
      className={`group rounded-panel border border-borde bg-superficie p-3 ${className}`.trim()}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-texto [&::-webkit-details-marker]:hidden">
        <span>{titulo}</span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-texto-tenue transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="mt-2 text-sm text-texto-secundario">{children}</div>
    </details>
  );
}
