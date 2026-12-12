import { EmptyState } from '@/shared/ui/EmptyState';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { api, token } from '@/shared/api';
import { Mascota } from '@/features/auth/Mascota';
import { useAsync } from '@/shared/hooks/useAsync';
import { Icon } from '@/shared/ui/Icon';
import './asistente.css';
import { nombreVisible } from '@/shared/core/formato';
import { useCatalogos } from '@/features/auth';
import { GUIA, DIMENSIONES } from './guia';

const TONO = { LECTURA: 'sky', ANALISIS: 'sun', ESCRITURA: 'coral' };
const sesion = `web-${Math.random().toString(36).slice(2, 10)}`;

// Asistente MCP (ADR-006): las herramientas salen del registro en la base y se filtran por tu rol.
// Las que escriben piden tu confirmación; evaluar, transferir y cerrar se hacen en la ficha del equipo.
export function AsistentePanel({ onClose, user, ruta }) {
  const { data, loading, error } = useAsync(() => api.herramientas());
  const [modo, setModo] = useState('chat');
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="asis" onClose={onClose} aria-labelledby="asis-t">
      <motion.div className="asis__in" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: .25 }}>
        <header className="asis__head">
          <span className="asis__logo"><Mascota estado="saludo" /></span>
          <div><h2 id="asis-t">Bot EcoRAEE · Chispa</h2><small>Tu asistente para la economía circular</small></div>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
        </header>
        {data && (
          <div className="auth__tabs asis__tabs" role="tablist">
            {[['herramientas', 'Herramientas'], ['chat', 'Conversar']].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={modo === k} onClick={() => setModo(k)}>{modo === k && <motion.i layoutId="asis-pill" />}<span>{l}</span></button>
            ))}
          </div>
        )}
        {error && <p className="error">{error.message}</p>}
        {loading && <p className="hint">Cargando herramientas de tu rol...</p>}
        {data && (modo === 'chat' ? <Chat user={user} ruta={ruta} lista={data.herramientas} disponible={data.chat_disponible} abrirHerramientas={() => setModo('herramientas')} /> : <Herramientas lista={data.herramientas} />)}
      </motion.div>
    </dialog>
  );
}

function Herramientas({ lista }) {
  const [sel, setSel] = useState(null);
  if (sel) return <Ejecutar h={sel} volver={() => setSel(null)} />;
  return (
    <div className="asis__body">
      <p className="hint">Tienes {lista.length} herramienta(s) según tu rol. Las de <b>lectura</b> solo consultan, las de <b>análisis</b> hacen cálculos y las de <b>escritura</b> cambian datos, por eso te piden confirmación antes de guardar.</p>
      <p className="hint"><b>Cómo se usan:</b> toca una herramienta, lee para qué sirve, llena los datos que pida y pulsa <b>Ejecutar</b>. El resultado aparece debajo, en palabras y en tablas.</p>
      {lista.length === 0 && <EmptyState title="Sin herramientas disponibles" description="Tu rol no tiene herramientas disponibles en este momento." />}
      <ul className="tools">
        {lista.map((h) => (
          <li key={h.nombre}><button onClick={() => setSel(h)}>
            <b>{h.titulo}</b><span className="badge" data-tone={TONO[h.tipo]}>{h.tipo.toLowerCase()}</span>
            <small>{GUIA[h.nombre]?.que ?? h.descripcion}</small>
          </button></li>
        ))}
      </ul>
    </div>
  );
}

function Campo({ nombre, esquema, requerido, guia = {}, opciones }) {
  const label = `${guia.label ?? nombre.replace(/_/g, ' ')}${requerido ? ' *' : ''}`;
  const ayuda = (guia.ayuda || guia.ejemplo) && <small>{guia.ayuda}{guia.ejemplo && <> Ejemplo: <code>{guia.ejemplo}</code></>}</small>;
  if (opciones && guia.multiple) return (
    <fieldset className="field asis__multi"><legend>{label}</legend>
      {opciones.length === 0 && <small>No hay opciones disponibles.</small>}
      {opciones.map(([v, t]) => <label key={v} className="check"><input type="checkbox" name={nombre} value={v} /> {t}</label>)}{ayuda}
    </fieldset>
  );
  if (opciones) return (
    <label className="field">{label}<select name={nombre} required={requerido} defaultValue="">
      <option value="">{requerido ? 'Elige una opción' : 'Todos'}</option>{opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>{ayuda}</label>
  );
  if (esquema.type === 'boolean') return <label className="check"><input type="checkbox" name={nombre} /> {label}</label>;
  if (esquema.type === 'object' || (esquema.type === 'array' && !esquema.items)) return <label className="field">{label}<textarea name={nombre} rows="3" placeholder={esquema.type === 'object' ? '{"pulgadas": 22}' : '[]'} />{ayuda}</label>;
  if (esquema.type === 'array') return <label className="field">{label}<input name={nombre} required={requerido} placeholder="Separados por coma" />{ayuda}</label>;
  return <label className="field">{label}<input name={nombre} type={esquema.type === 'number' || esquema.type === 'integer' ? 'number' : 'text'} step="any" required={requerido} max={esquema.maximum} placeholder={guia.ejemplo} />{ayuda}</label>;
}

// Listas desplegables a partir de los catálogos y de los escenarios de la red.
function useOpciones(h) {
  const { c } = useCatalogos();
  const necesita = Object.values(GUIA[h.nombre]?.campos ?? {}).some((x) => x.opciones === 'escenarios');
  const [escenarios, setEscenarios] = useState([]), [nodos, setNodos] = useState({});
  useEffect(() => {
    if (!necesita) return undefined;
    let activo = true;
    api.red().then((r) => { if (activo) { setEscenarios((r.escenarios ?? []).map((e) => [e.codigo, `${e.nombre} (${e.codigo})`])); setNodos(Object.fromEntries((r.nodos ?? []).map((x) => [x.codigo, x.nombre]))); } }).catch(() => {});
    return () => { activo = false; };
  }, [necesita]);
  const hojas = (c.categorias ?? []).filter((x) => !(c.categorias ?? []).some((y) => y.ruta?.startsWith(`${x.ruta}.`)));
  return {
    nombreNodo: (x) => nodos[x] ?? x,
    escenarios,
    estados: (c.estados ?? []).map((x) => [x.codigo, x.nombre]),
    clasificaciones: (c.clasificaciones ?? []).map((x) => [x.codigo, x.nombre]),
    categorias: (c.categorias ?? []).map((x) => [x.codigo, x.nombre]),
    categorias_hoja: hojas.map((x) => [x.codigo, x.nombre]),
    centros: (c.centros ?? []).map((x) => [x.codigo, x.nombre]),
    centros_acopio: (c.centros ?? []).filter((x) => (x.funciones ?? []).includes('ACOPIO')).map((x) => [x.codigo, x.nombre]),
    dimensiones: DIMENSIONES,
  };
}

function leer(form, esquema) {
  const d = new FormData(form);
  const out = {};
  Object.entries(esquema.properties ?? {}).forEach(([k, e]) => {
    const v = d.get(k);
    if (e.type === 'boolean') { out[k] = v === 'on'; return; }
    if (e.type === 'array' && d.getAll(k).length > 1) { out[k] = d.getAll(k).map(String); return; }
    if (v === null || v === '') return;
    if (e.type === 'number' || e.type === 'integer') out[k] = Number(v);
    else if (e.type === 'array' && !e.items) out[k] = JSON.parse(v);
    else if (e.type === 'array') out[k] = String(v).split(',').map((x) => x.trim()).filter(Boolean);
    else if (e.type === 'object') out[k] = JSON.parse(v);
    else out[k] = v;
  });
  return out;
}

function Ejecutar({ h, volver }) {
  const [res, setRes] = useState(null);
  const [args, setArgs] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const correr = async (a, confirmado = false) => {
    setBusy(true); setError('');
    try { setRes(await api.ejecutarHerramienta({ herramienta: h.nombre, argumentos: a, confirmado, sesion })); setArgs(a); }
    catch (e) { setError(e.message); }
    setBusy(false);
  };
  const props = h.esquema_entrada.properties ?? {};
  const guia = GUIA[h.nombre] ?? {};
  const opciones = useOpciones(h);
  return (
    <div className="asis__body">
      <button className="link" onClick={volver}><Icon name="back" size={14} /> Herramientas</button>
      <h3>{h.titulo}</h3>
      {guia.que ? (
        <dl className="asis__guia">
          <dt>¿Qué hace?</dt><dd>{guia.que}</dd>
          <dt>¿Cuándo usarla?</dt><dd>{guia.cuando}</dd>
          {guia.como && <><dt>¿Cómo usarla?</dt><dd>{guia.como}</dd></>}
          <dt>¿Qué obtienes?</dt><dd>{guia.obtienes}</dd>
        </dl>
      ) : <p className="hint">{h.descripcion}</p>}
      <form className="accion-form" onSubmit={(e) => { e.preventDefault(); try { correr(leer(e.currentTarget, h.esquema_entrada)); } catch { setError('El JSON no es válido.'); } }}>
        {Object.entries(props).map(([k, e]) => { const g = guia.campos?.[k] ?? {}; return <Campo key={k} nombre={k} esquema={e} guia={g} opciones={g.opciones ? opciones[g.opciones] : null} requerido={(h.esquema_entrada.required ?? []).includes(k)} />; })}
        {Object.keys(props).length === 0 && <p className="hint">No necesitas llenar nada: pulsa Ejecutar.</p>}
        <button className="btn btn--primary btn--sm" disabled={busy}>{busy ? 'Consultando...' : 'Ejecutar'}</button>
      </form>
      {error && <p className="error">{error}</p>}
      {res?.estado === 'PENDIENTE_CONFIRMACION' && (
        <div className="confirm">
          <b><Icon name="alert" size={16} /> Esta acción escribe en la plataforma</b>
          <code className="mono">{JSON.stringify(args)}</code>
          <div className="actions-row"><button className="btn btn--ghost btn--sm" onClick={() => setRes(null)}>Cancelar</button><button className="btn btn--primary btn--sm" onClick={() => correr(args, true)} disabled={busy}>Confirmar</button></div>
        </div>
      )}
      {res && res.estado !== 'PENDIENTE_CONFIRMACION' && <Resultado r={res} presentar={guia.presentar} nombreNodo={opciones.nombreNodo} />}
    </div>
  );
}

const celda = (x) => (typeof x === 'object' && x !== null ? JSON.stringify(x) : String(x ?? '—'));
const esTabla = (x) => Array.isArray(x) && x.length > 0 && typeof x[0] === 'object' && x[0] !== null;

function Tabla({ filas }) {
  const cols = Object.keys(filas[0]);
  return (
    <div className="tbl-wrap"><table className="tbl"><thead><tr>{cols.map((k) => <th key={k}>{k.replace(/_/g, ' ')}</th>)}</tr></thead>
      <tbody>{filas.slice(0, 100).map((f, i) => <tr key={i}>{cols.map((k) => <td key={k}>{celda(f[k])}</td>)}</tr>)}</tbody></table></div>
  );
}

// Presenta el resultado de forma legible: tablas para listas y fichas para objetos (sin JSON crudo).
function Resultado({ r, presentar, nombreNodo }) {
  const [crudo, setCrudo] = useState(false);
  if (r.estado !== 'OK') return <p className={r.estado === 'ERROR' ? 'error' : 'note'} data-tone="aviso"><b>{r.estado.toLowerCase().replace('_', ' ')}:</b> {r.mensaje}</p>;
  const v = r.resultado;
  const objeto = v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  const vista = presentar && objeto ? presentar(objeto, nombreNodo) : null;
  if (vista && !crudo) return (
    <div className="res">
      <div className="res__resumen">{vista.resumen.map((t) => <p key={t}>{t}</p>)}</div>
      {vista.tablas.filter((t) => t.filas.length).map((t) => <div key={t.titulo}><b className="res__t">{t.titulo}</b><Tabla filas={t.filas} /></div>)}
      <small className="hint">{r.duracion_ms} ms · registrado en la bitácora · <button className="link" onClick={() => setCrudo(true)}>ver datos técnicos (JSON)</button></small>
    </div>
  );
  return (
    <div className="res">
      <small className="hint">{r.filas} fila(s) · {r.duracion_ms} ms · registrado en la bitácora · <button className="link" onClick={() => setCrudo((x) => !x)}>{crudo ? 'ver tabla' : 'ver JSON'}</button></small>
      {crudo ? <pre className="mono res__json">{JSON.stringify(v, null, 2)}</pre> : esTabla(v) ? <Tabla filas={v} /> : objeto ? (
        <>
          <dl className="facts res__facts">
            {Object.entries(objeto).filter(([, x]) => !esTabla(x)).map(([k, x]) => (
              <div key={k}><dt>{k.replace(/_/g, ' ')}</dt><dd>{x && typeof x === 'object' ? Object.entries(x).filter(([, y]) => typeof y !== 'object' || y === null).map(([a, b]) => `${a.replace(/_/g, ' ')}: ${b ?? '—'}`).join(' · ') : celda(x)}</dd></div>
            ))}
          </dl>
          {Object.entries(objeto).filter(([, x]) => esTabla(x)).map(([k, x]) => <div key={k}><b className="res__t">{k.replace(/_/g, ' ')}</b><Tabla filas={x} /></div>)}
        </>
      ) : <p>{celda(v)}</p>}
    </div>
  );
}

function Chat({ user, ruta, lista, disponible, abrirHerramientas }) {
  const [historial, setHistorial] = useState([]);
  const [msgs, setMsgs] = useState([{ de: 'asis', texto: `¡Hola, ${nombreVisible(user)}! Soy Chispa. ¿En qué puedo ayudarte?` }]);
  const [pendiente, setPendiente] = useState(null);
  const [busy, setBusy] = useState(false);
  const fin = useRef(null);
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, pendiente]);
  const enviar = async (cuerpo, propio) => {
    setBusy(true);
    if (propio) setMsgs((m) => [...m, { de: 'yo', texto: propio }]);
    try {
      if (import.meta.env.VITE_N8N_WEBHOOK_URL) {
        let id = sessionStorage.getItem('eco-chat-sesion');
        if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('eco-chat-sesion', id); }
        const response = await fetch(import.meta.env.VITE_N8N_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mensaje: cuerpo.mensaje || '', sesion_id: id, usuario_rol: user.roles[0]?.codigo || 'USUARIO_BASE', usuario_nombre: nombreVisible(user), ruta, token: token.get(), ...(cuerpo.confirmar ? { confirmar: true, accion: cuerpo.accion } : {}) }) });
        if (!response.ok) throw new Error('No pude conectar. Inténtalo nuevamente.');
        const r = await response.json();
        setMsgs((m) => [...m, { de: 'asis', texto: r.respuesta || 'Mensaje recibido.' }]);
        setPendiente(r.requiere_confirmacion ? { webhook: true, accion: r.accion } : null);
        setBusy(false); return;
      }
      const r = await api.chat({ historial, sesion, ...cuerpo });
      setHistorial(r.historial);
      setMsgs((m) => [...m, ...r.eventos.map((e) => ({ de: 'tool', texto: `${e.herramienta} · ${e.estado.toLowerCase()}` })), ...(r.respuesta ? [{ de: 'asis', texto: r.respuesta }] : [])]);
      setPendiente(r.pendiente);
    } catch (e) { setMsgs((m) => [...m, { de: 'error', texto: e.message }]); }
    setBusy(false);
  };
  return (
    <div className="asis__body chat">
      <div className="chat__msgs" aria-live="polite">
        <div className="chat__bienvenida"><Mascota estado={busy ? 'pensando' : 'feliz'} /><span>Chispa está aquí para ayudarte</span></div>
        <p className="hint">Sugerencias para tu rol</p><ul className="tools">{lista.map((h) => <li key={h.nombre}><button type="button" onClick={() => { if (import.meta.env.VITE_N8N_WEBHOOK_URL || disponible) enviar({mensaje: h.titulo}, h.titulo); else abrirHerramientas(); }} disabled={busy || !!pendiente}><b>{h.titulo}</b><span className="badge" data-tone={TONO[h.tipo]}>{h.tipo.toLowerCase()}</span><small>{GUIA[h.nombre]?.que ?? h.descripcion}</small></button></li>)}</ul>
        {!import.meta.env.VITE_N8N_WEBHOOK_URL && !disponible && <p className="hint">Elige una herramienta para consultar o realizar una acción.</p>}
        {msgs.map((m, i) => <p key={i} className={`msg msg--${m.de}`}>{m.texto}</p>)}
        {pendiente && (
          <div className="confirm">
            <b><Icon name="alert" size={16} /> El asistente quiere usar «{pendiente.webhook ? "una acción" : pendiente.herramienta}»</b>
            <code className="mono">{JSON.stringify(pendiente.webhook ? pendiente.accion : pendiente.argumentos)}</code>
            <div className="actions-row">
              <button className="btn btn--ghost btn--sm" disabled={busy} onClick={() => pendiente.webhook ? setPendiente(null) : enviar({ confirmacion: { tool_use_id: pendiente.tool_use_id, aprobado: false } })}>Rechazar</button>
              <button className="btn btn--primary btn--sm" disabled={busy} onClick={() => pendiente.webhook ? enviar({ confirmar: true, accion: pendiente.accion }) : enviar({ confirmacion: { tool_use_id: pendiente.tool_use_id, aprobado: true } })}>Aprobar</button>
            </div>
          </div>
        )}
        {busy && <p className="msg msg--tool">Pensando...</p>}
        <span ref={fin} />
      </div>
      <form className="comments__form" onSubmit={(e) => { e.preventDefault(); const t = new FormData(e.currentTarget).get('t').trim(); if (t && !pendiente) { e.currentTarget.reset(); enviar({ mensaje: t }, t); } }}>
        <input name="t" placeholder={pendiente ? 'Responde a la confirmación primero' : '¿Dónde está LAP-1013?'} aria-label="Mensaje" disabled={busy || !!pendiente || (!import.meta.env.VITE_N8N_WEBHOOK_URL && !disponible)} maxLength={2000} />
        <button className="btn btn--primary btn--sm" aria-label="Enviar" disabled={busy || !!pendiente}><Icon name="send" size={16} /></button>
      </form>
    </div>
  );
}
