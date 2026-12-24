import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos.css';

function App() {
  // APP-H01 deja aquí el enrutador y el proveedor de sesión.
  return <main className="p-4">Caja con despacho y pantalla de cocina, en el PC del local.</main>;
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
