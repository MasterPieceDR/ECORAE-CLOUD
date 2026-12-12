import { useMemo, useState } from 'react';
import { Background, Controls, MarkerType, ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { nodosDeRed, fmt } from './FlowGraph';
import { simular } from './simulador';

// Simulador "¿Qué pasa si…?": mueve capacidades o apaga rutas y el flujo máximo se recalcula al instante
// en el navegador. No guarda nada; para guardar un cambio se crea un escenario borrador.
const ORDEN = { FUENTE: 0, GENERADOR: 1, ACOPIO: 2, EVALUACION: 3, REACONDICIONAMIENTO: 4, BENEFICIARIO: 5, RECICLAJE: 5, DISPOSICION: 5, SUMIDERO: 6 };
const VACIO = { aristas: {}, nodos: {}, apagadas: {} };
const clave = (o, d) => `${o}>${d}`;
const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function GrafoInteractivo({ red, resultado }) {
  const [ajustes, setAjustes] = useState(VACIO);
  const [sel, setSel] = useState(null);
  const sim = useMemo(() => simular(resultado, ajustes), [resultado, ajustes]);
  const lista = useMemo(() => nodosDeRed(red), [red]);
  const nombre = (c) => lista.find((n) => n.codigo === c)?.nombre ?? c;
  const cambios = Object.keys(ajustes.aristas).length + Object.keys(ajustes.nodos).length + Object.keys(ajustes.apagadas).length;
  const delta = Math.round((sim.total - resultado.flujo_maximo) * 10) / 10;
  const cuellos = [...sim.aristas.filter((e) => e.cuello).map((e) => ({ tipo: 'arista', id: clave(e.origen, e.destino), texto: `${nombre(e.origen)} → ${nombre(e.destino)}`, e })),
    ...sim.nodos.filter((n) => n.cuello).map((n) => ({ tipo: 'nodo', id: n.nodo, texto: `capacidad de ${nombre(n.nodo)}`, n }))];

  const nodes = useMemo(() => {
    const columnas = {};
    return lista.map((n) => {
      const x = ORDEN[n.tipo] ?? 3, y = columnas[x] ?? 0; columnas[x] = y + 1;
      const proc = sim.nodos.find((m) => m.nodo === n.codigo);
      return {
        id: n.codigo, position: { x: x * 230, y: y * 120 },
        data: { label: <div className="sim-nodo"><b>{n.nombre}</b><small>{n.codigo}{proc ? ` · procesa ${fmt(proc.flujo)}/${fmt(proc.capacidad)}` : ''}</small></div> },
        className: `sim-nodo__caja${proc?.cuello ? ' es-cuello' : ''}${sel?.tipo === 'nodo' && sel.id === n.codigo ? ' es-sel' : ''}`,
      };
    });
  }, [lista, sim, sel]);

  const edges = useMemo(() => [...sim.virtuales, ...sim.aristas].map((e) => {
    const id = clave(e.origen, e.destino), virtual = e.origen === 's' || e.destino === 't';
    const color = e.apagada ? 'var(--muted)' : e.cuello ? 'var(--danger)' : e.flujo > 0 ? 'var(--primary-strong)' : 'var(--muted)';
    return {
      id, source: e.origen, target: e.destino, data: e,
      label: e.apagada ? 'apagada' : `${fmt(e.flujo)} / ${e.capacidad > 9000 ? '∞' : fmt(e.capacidad)}`,
      animated: !reducido && e.flujo > 0 && !e.apagada,
      markerEnd: { type: MarkerType.ArrowClosed, color },
      style: { stroke: color, strokeWidth: e.cuello ? 4 : sel?.id === id ? 3.5 : 2, strokeDasharray: e.flujo > 0 && !e.apagada ? undefined : '5 5', opacity: virtual ? 0.55 : 1 },
      labelStyle: { fontSize: 12, fontWeight: 600 }, labelBgPadding: [6, 3], labelBgBorderRadius: 6,
      selectable: !virtual,
    };
  }), [sim, sel]);

  const ajustar = (tipo, id, valor) => setAjustes((a) => ({ ...a, [tipo]: { ...a[tipo], [id]: valor } }));
  const quitar = (tipo, id) => setAjustes((a) => { const c = { ...a[tipo] }; delete c[id]; return { ...a, [tipo]: c }; });
  const duplicarCuello = () => setAjustes((a) => {
    const n = { ...a, aristas: { ...a.aristas }, nodos: { ...a.nodos } };
    cuellos.forEach((c) => { if (c.tipo === 'arista') n.aristas[c.id] = Math.max(10, c.e.capacidad * 2); else n.nodos[c.id] = Math.max(10, c.n.capacidad * 2); });
    return n;
  });

  const arista = sel?.tipo === 'arista' && sim.aristas.find((e) => clave(e.origen, e.destino) === sel.id);
  const original = arista && resultado.aristas.find((e) => clave(e.origen, e.destino) === sel.id);
  const nodo = sel?.tipo === 'nodo' && sim.nodos.find((n) => n.nodo === sel.id);
  const nodoOriginal = nodo && resultado.nodos.find((n) => n.nodo === sel.id);

  return (
    <div className="sim">
      <div className="sim__kpis" aria-live="polite">
        <article><span>Flujo simulado</span><b>{fmt(sim.total)}</b><small>equipos por semana</small></article>
        <article data-tono={delta > 0 ? 'mas' : delta < 0 ? 'menos' : ''}><span>Frente al escenario</span><b>{delta > 0 ? `+${fmt(delta)}` : fmt(delta)}</b><small>real: {fmt(resultado.flujo_maximo)}</small></article>
        <article><span>Cobertura</span><b>{sim.cobertura} %</b><small>de {fmt(sim.generacion)} generados</small></article>
        <article className="sim__cuello"><span>Cuello de botella</span><small>{cuellos.length ? cuellos.map((c) => c.texto).join(' · ') : 'ninguno: llega todo lo generado'}</small></article>
      </div>

      <div className="sim__layout">
        <div className="sim__lienzo">
          <ReactFlow nodes={nodes} edges={edges} fitView minZoom={0.3} nodesConnectable={false} proOptions={{ hideAttribution: true }}
            onNodeClick={(_, n) => n.id !== 's' && n.id !== 't' && setSel({ tipo: 'nodo', id: n.id })}
            onEdgeClick={(_, e) => !['s', 't'].includes(e.source) && e.target !== 't' && setSel({ tipo: 'arista', id: e.id })}
            onPaneClick={() => setSel(null)}>
            <Background gap={18} />
            <Controls showInteractive={false} />
          </ReactFlow>
          <ul className="sim__leyenda">
            <li><i style={{ background: 'var(--primary-strong)' }} /> lleva equipos</li>
            <li><i style={{ background: 'var(--danger)' }} /> cuello de botella (llena)</li>
            <li><i className="punteada" /> sin uso o apagada</li>
          </ul>
        </div>

        <aside className="sim__panel">
          {!sel && (
            <>
              <h3>Cómo usar el simulador</h3>
              <ol>
                <li>Toca una <b>ruta</b> (flecha) o un <b>centro</b> (caja).</li>
                <li>Mueve la barra para cambiar su capacidad o apaga la ruta.</li>
                <li>Mira cómo cambian el flujo y el cuello de botella arriba.</li>
              </ol>
              <p className="hint">Nada se guarda: es para probar ideas. Si una te convence, crea un escenario borrador y aplícala allí.</p>
              {cuellos.length > 0 && <button className="btn btn--primary btn--sm" onClick={duplicarCuello}>Probar: duplicar el cuello de botella</button>}
            </>
          )}
          {arista && (
            <>
              <h3>{nombre(arista.origen)} → {nombre(arista.destino)}</h3>
              <p>{arista.apagada ? 'Esta ruta está apagada en la simulación.' : `Lleva ${fmt(arista.flujo)} de ${fmt(arista.capacidad)} equipos por semana${arista.cuello ? ': está llena y limita toda la red.' : arista.flujo === 0 ? ': hoy no se usa.' : '.'}`}</p>
              <label className="field">Capacidad: <b>{fmt(ajustes.aristas[sel.id] ?? original.capacidad)}</b> equipos/semana
                <input type="range" min="0" max={Math.max(50, original.capacidad * 3)} step="5" value={ajustes.aristas[sel.id] ?? original.capacidad} onChange={(e) => ajustar('aristas', sel.id, Number(e.target.value))} />
              </label>
              <label className="check"><input type="checkbox" checked={!ajustes.apagadas[sel.id]} onChange={(e) => (e.target.checked ? quitar('apagadas', sel.id) : ajustar('apagadas', sel.id, true))} /> Ruta activa</label>
              <button className="btn btn--ghost btn--sm" onClick={() => { quitar('aristas', sel.id); quitar('apagadas', sel.id); }}>Volver al valor real ({fmt(original.capacidad)})</button>
            </>
          )}
          {nodo && (
            <>
              <h3>{nombre(nodo.nodo)}</h3>
              <p>Procesa {fmt(nodo.flujo)} de {fmt(nodo.capacidad)} equipos por semana{nodo.cuello ? ': está al límite y frena la red.' : '.'}</p>
              <label className="field">Capacidad de proceso: <b>{fmt(ajustes.nodos[sel.id] ?? nodoOriginal.capacidad)}</b>
                <input type="range" min="0" max={Math.max(50, nodoOriginal.capacidad * 3)} step="5" value={ajustes.nodos[sel.id] ?? nodoOriginal.capacidad} onChange={(e) => ajustar('nodos', sel.id, Number(e.target.value))} />
              </label>
              <button className="btn btn--ghost btn--sm" onClick={() => quitar('nodos', sel.id)}>Volver al valor real ({fmt(nodoOriginal.capacidad)})</button>
            </>
          )}
          {sel?.tipo === 'nodo' && !nodo && <p className="hint">Este centro no tiene un límite de proceso: solo lo limitan sus rutas.</p>}
          {cambios > 0 && <button className="btn btn--ghost btn--sm sim__reset" onClick={() => { setAjustes(VACIO); setSel(null); }}>Deshacer los {cambios} cambio(s)</button>}
        </aside>
      </div>
    </div>
  );
}
