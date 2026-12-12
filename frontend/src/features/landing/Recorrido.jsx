import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const RecorridoEscena = lazy(() => import('./RecorridoEscena'));
const etapas = [['Cajón', 'Un equipo olvidado aún tiene valor.'], ['Recolección', 'La red recoge y recibe el equipo.'], ['Evaluación', 'Un técnico determina su condición.'], ['Tratamiento', 'Se repara, reutiliza o recicla.'], ['Segunda vida', 'Su destino queda registrado con evidencia.']];

// Respaldo sin WebGL o con movimiento reducido: el dibujo plano original.
function Plano({ equipoRef }) {
  return <svg viewBox="0 0 1000 240" role="img" aria-label="Un equipo recorre el camino desde un cajón hasta su segunda vida"><path d="M70 160 C230 55 300 205 480 125 S760 60 930 150" fill="none" stroke="var(--primary)" strokeWidth="5" strokeDasharray="9 10"/><g className="recorrido__equipo" ref={equipoRef}><rect x="30" y="72" width="115" height="80" rx="12" fill="var(--primary)"/><rect x="40" y="82" width="95" height="57" rx="5" fill="var(--surface)"/><path d="M20 155h135l-12 12H32z" fill="var(--yellow)"/></g>{[70,285,500,715,930].map((x,i)=><circle key={x} cx={x} cy={i===1?135:i===2?120:i===3?100:150} r="10" fill="var(--yellow)" stroke="var(--primary)" strokeWidth="3"/>)}</svg>;
}
class Limite extends Component { constructor(p) { super(p); this.state = { error: false }; } static getDerivedStateFromError() { return { error: true }; } render() { return this.state.error ? this.props.respaldo : this.props.children; } }

function soporta3D() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  let gl = null;
  try { gl = document.createElement('canvas').getContext('webgl'); } catch { gl = null; }
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}

export default function Recorrido() {
  const root = useRef(null);
  const equipo = useRef(null);
  const progreso = useRef(0);
  const invalidar = useRef(null);
  const [activa, setActiva] = useState(0);
  const [tres, setTres] = useState(false);
  const [cerca, setCerca] = useState(false);

  useEffect(() => {
    setTres(soporta3D());
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) setCerca(true); }, { rootMargin: '400px' });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const estado = { p: 0 };
      gsap.to(estado, {
        p: 1, ease: 'none',
        scrollTrigger: { trigger: root.current.querySelector('.recorrido__pin'), start: 'top top', end: '+=240%', pin: true, scrub: 0.6, anticipatePin: 1 },
        onUpdate: () => {
          progreso.current = estado.p;
          invalidar.current?.();
          if (equipo.current) gsap.set(equipo.current, { xPercent: estado.p * 560 });
          setActiva(Math.min(4, Math.round(estado.p * 4)));
        },
      });
    });
    return () => mm.revert();
  }, []);

  const plano = <Plano equipoRef={equipo} />;
  return (
    <section id="recorrido" className="recorrido" ref={root}>
      <div className="recorrido__pin">
        <p className="eyebrow">Cada paso cuenta</p>
        <h2>Del cajón a su <em>segunda vida</em></h2>
        <p>Un recorrido compartido que transforma equipos olvidados en nuevas oportunidades. Baja para acompañarlo.</p>
        <div className={`recorrido__escena${tres ? ' recorrido__escena--3d' : ''}`}>
          {tres ? (cerca && <Limite respaldo={plano}><Suspense fallback={null}><RecorridoEscena progreso={progreso} invalidarRef={invalidar} /></Suspense></Limite>) : plano}
        </div>
        <div className="recorrido__puntos" aria-hidden="true">{etapas.map(([t], i) => <span key={t} className={i <= activa ? 'on' : ''} />)}<small>{activa + 1} de {etapas.length}</small></div>
        <ol className="recorrido__etapas">
          {etapas.map(([titulo, texto], i) => (
            <li key={titulo} className={i === activa ? 'activa' : i < activa ? 'hecha' : ''} aria-current={i === activa ? 'step' : undefined}>
              <span className="recorrido__num">{i + 1}</span><h3>{titulo}</h3><p>{texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
