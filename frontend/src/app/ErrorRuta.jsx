import { useRouteError } from 'react-router-dom';

// Cuando se publica una versión nueva, los archivos de la anterior desaparecen. Si una pestaña abierta
// pide uno de esos archivos, se recarga una sola vez para tomar la versión nueva.
const CHUNK = /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload/i;

export function recargarUnaVez() {
  try {
    const antes = Number(sessionStorage.getItem('eco-recarga') || 0);
    if (Date.now() - antes < 15000) return false;
    sessionStorage.setItem('eco-recarga', String(Date.now()));
  } catch { /* sin almacenamiento: recargar igual */ }
  window.location.reload();
  return true;
}

export function ErrorRuta() {
  const error = useRouteError();
  const esVersion = CHUNK.test(String(error?.message ?? error));
  if (esVersion && recargarUnaVez()) return null;
  return (
    <main className="error-ruta" role="alert">
      <h1>{esVersion ? 'Hay una versión nueva de EcoRAEE' : 'Algo salió mal'}</h1>
      <p>{esVersion ? 'Actualizamos la plataforma mientras la tenías abierta. Vuelve a cargar la página para continuar.' : 'No pudimos mostrar esta página. Vuelve a cargarla; si el problema sigue, avísanos.'}</p>
      <div className="actions-row">
        <button className="btn btn--primary" onClick={() => window.location.reload()}>Volver a cargar</button>
        <a className="btn btn--ghost" href="#/app">Ir al inicio</a>
      </div>
    </main>
  );
}
