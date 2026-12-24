import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos.css';

function App() {
  // APP-H01 deja aquí el enrutador y el proveedor de sesión.
  return <main className="p-4">Backoffice de DAGN: altas, suscripciones, soporte y métricas.</main>;
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
