import { useEffect, useId, useRef } from 'react';
import './mascota.css';

export function Mascota({ protege = false, estado = 'saludo', fondo = true }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const svg = useRef(null), mirada = useRef(null);
  // Los ojos siguen el cursor (o el campo en el que escribes). Se mueven como máximo 7 unidades.
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let cuadro = 0;
    const mirar = (x, y) => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        const r = svg.current?.getBoundingClientRect();
        if (!r || !mirada.current || r.width === 0) return;
        const cx = r.left + r.width * (120 / 240), cy = r.top + r.height * (112 / 240);
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / (r.width * 0.55));
        mirada.current.style.transform = `translate(${(dx / d) * 7 * k}px, ${(dy / d) * 5 * k}px)`;
      });
    };
    const puntero = (e) => mirar(e.clientX, e.clientY);
    const foco = (e) => { if (!e.target.matches?.('input, textarea, select')) return; const r = e.target.getBoundingClientRect(); mirar(r.left + Math.min(r.width, 40 + (e.target.value?.length ?? 0) * 8), r.top + r.height / 2); };
    const escribir = (e) => foco(e);
    const centrar = () => { if (mirada.current) mirada.current.style.transform = ''; };
    window.addEventListener('pointermove', puntero, { passive: true });
    window.addEventListener('focusin', foco);
    window.addEventListener('input', escribir);
    document.documentElement.addEventListener('pointerleave', centrar);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('pointermove', puntero);
      window.removeEventListener('focusin', foco);
      window.removeEventListener('input', escribir);
      document.documentElement.removeEventListener('pointerleave', centrar);
    };
  }, []);
  return (
    <svg ref={svg} className={`mascota mascota--${protege ? 'protege' : estado}`} viewBox="0 0 240 240" aria-hidden="true">
      {fondo ? (
        <g className="mascota__fondo">
          <defs>
            <linearGradient id={`cielo-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFF8DF" />
              <stop offset="1" stopColor="#F2DF97" />
            </linearGradient>
            <clipPath id={`disco-${id}`}><circle cx="120" cy="120" r="112" /></clipPath>
          </defs>
          <g clipPath={`url(#disco-${id})`}>
            <rect width="240" height="240" fill={`url(#cielo-${id})`} />
            <circle className="mascota__sol" cx="184" cy="58" r="24" fill="#EBA200" opacity=".55" />
            <circle cx="184" cy="58" r="36" fill="#EBA200" opacity=".14" />
            <path d="M34 52q10-7 20 0q8-5 15 1" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity=".85" />
            <path d="M0 204Q60 178 128 198T240 188V240H0Z" fill="#A9B04A" opacity=".75" />
            <path d="M0 228Q76 208 150 224T240 216V240H0Z" fill="#7C8520" />
            <g className="mascota__hojas" fill="#5C6300" opacity=".7">
              <path d="M30 118q12-14 26-4q-12 14-26 4Z" />
              <path d="M200 120q10-13 24-5q-11 13-24 5Z" />
              <path d="M188 168q8-10 19-4q-9 10-19 4Z" />
            </g>
            <g fill="#FFFFFF" opacity=".9">
              <circle cx="44" cy="150" r="2.5" /><circle cx="210" cy="92" r="2" /><circle cx="60" cy="86" r="1.8" />
            </g>
          </g>
          <circle cx="120" cy="120" r="111" fill="none" stroke="#5C6300" strokeWidth="3" opacity=".3" />
        </g>
      ) : (
        <circle cx="120" cy="120" r="105" fill="#E5C300" opacity=".35" />
      )}
      <path d="M80 69V48m80 21V48" stroke="#5C6300" strokeWidth="8" strokeLinecap="round" />
      <circle cx="80" cy="44" r="7" fill="#E5C300" />
      <circle cx="160" cy="44" r="7" fill="#E5C300" />
      <rect x="51" y="65" width="138" height="119" rx="35" fill="#5C6300" />
      <rect x="64" y="78" width="112" height="75" rx="22" fill="#F6EEDC" />
      <g ref={mirada} className="mascota__mirada"><g className="mascota__ojos"><circle cx="96" cy="112" r="7" fill="#252808" /><circle cx="144" cy="112" r="7" fill="#252808" /><circle cx="98.5" cy="109.5" r="2" fill="#F6EEDC" /><circle cx="146.5" cy="109.5" r="2" fill="#F6EEDC" /></g></g>
      <path className="mascota__boca" d="M105 137q15 12 30 0" fill="none" stroke="#252808" strokeWidth="5" strokeLinecap="round" />
      <path d="M91 170h58" stroke="#E5C300" strokeWidth="6" strokeLinecap="round" />
      {protege && <g fill="#EBA200"><ellipse cx="94" cy="109" rx="23" ry="17" /><ellipse cx="146" cy="109" rx="23" ry="17" /></g>}
      <path className="mascota__brazo" d="M52 140 Q30 133 25 112" fill="none" stroke="#5C6300" strokeWidth="10" strokeLinecap="round" />
      <path d="M96 198l12 12 8-12m28 0-12 12-8-12" fill="none" stroke="#5C6300" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}
