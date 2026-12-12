import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/instrument-serif/400-italic.css';
import '@/shared/cinema/cinema.css';
import '@/shared/styles/tokens.css';
import '@/shared/styles/base.css';
import { App } from '@/app/App';
import { recargarUnaVez } from '@/app/ErrorRuta';
import { startSmoothScroll } from '@/shared/cinema/index.js';

import '@/shared/styles/theme';
startSmoothScroll();
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);

// Archivo de una versión anterior que ya no existe: recargar una vez para tomar la versión nueva.
window.addEventListener('vite:preloadError', (e) => { if (recargarUnaVez()) e.preventDefault(); });
