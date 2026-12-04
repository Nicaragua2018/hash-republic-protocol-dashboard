import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppRoutes } from './App.jsx';

// Solo lo usa scripts/prerender.mjs al construir el sitio: devuelve el HTML de una ruta
// para escribirlo dentro de <div id="root">, así buscadores y asistentes de IA leen el
// texto sin ejecutar JavaScript. En el navegador, React vuelve a montar la página igual.
export function render(url) {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </StrictMode>
  );
}
