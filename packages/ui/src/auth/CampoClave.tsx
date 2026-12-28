import { Eye, EyeOff } from 'lucide-react';
import { useState, type InputHTMLAttributes } from 'react';
import { CampoTexto } from '../componentes';

export interface CampoClaveProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  etiqueta: string;
  error?: string;
}

export function CampoClave({ etiqueta, error, ...props }: CampoClaveProps) {
  const [visible, setVisible] = useState(false);

  return (
    <CampoTexto
      {...props}
      type={visible ? 'text' : 'password'}
      etiqueta={etiqueta}
      error={error}
      tamano="md"
      elementoFinal={
        <button
          type="button"
          onClick={() => setVisible((actual) => !actual)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          className="size-12 grid place-items-center rounded-control text-texto-secundario hover:text-texto outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca cursor-pointer"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-5" />
          ) : (
            <Eye aria-hidden="true" className="size-5" />
          )}
        </button>
      }
    />
  );
}
