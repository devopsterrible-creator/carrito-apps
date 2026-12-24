import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos.css';

function App() {
  // APP-H01 deja aquí el enrutador y el proveedor de sesión.
  return <main className="p-4">Menú QR del cliente final (público, móvil).</main>;
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
