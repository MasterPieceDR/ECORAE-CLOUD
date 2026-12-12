import { useState } from 'react';
import { api } from '@/shared/api';
import { Icon } from '@/shared/ui/Icon';
import { Modal } from '@/shared/ui/Modal';
import { useToast } from '@/shared/ui/Toast';
import { fmt } from './FlowGraph';

const num = (v) => (v === '' || v == null ? null : Number(v));

// Edita lo seleccionado en un escenario BORRADOR. Cada cambio recalcula el flujo en la API y queda auditado en la base.
export function EditarSeleccion({ escenario, seleccion, resultado, onAplicado }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const k = seleccion.tipo === 'arista' ? `${seleccion.origen}>${seleccion.destino}` : seleccion.codigo;
  const aristaAjustada = seleccion.tipo === 'arista' && escenario.cambios_aristas.find((x) => x.origen === seleccion.origen && x.destino === seleccion.destino);
  const nodoAjustado = seleccion.tipo === 'nodo' && escenario.cambios_nodos.find((x) => x.nodo === seleccion.codigo);

  const enviar = async (fn, mensaje) => {
    setBusy(true); setError('');
    try { const r = await fn(); onAplicado(r); toast(mensaje); } catch (e) { setError(e.message); }
    setBusy(false);
  };

  if (seleccion.tipo === 'arista') {
    const { origen, destino } = seleccion;
    if (origen === 's' || destino === 't') return <div className="det__edit"><p className="hint">La oferta y la demanda se editan en el nodo {origen === 's' ? destino : origen}.</p></div>;
    const e = resultado.aristas.find((x) => x.origen === origen && x.destino === destino);
    return (
      <form key={k} className="det__edit" onSubmit={(ev) => {
        ev.preventDefault();
        const d = new FormData(ev.currentTarget);
        enviar(() => api.ajustarArista(escenario.codigo, { origen, destino, capacidad: num(d.get('capacidad')), activa: d.get('activa') === 'on' ? null : false, motivo: d.get('motivo') }),
          `Arista ${origen} → ${destino} ajustada en ${escenario.codigo}.`);
      }}>
        <p className="det__k"><Icon name="wrench" size={14} /> Ajustar en {escenario.codigo}</p>
        <label className="field">Capacidad por semana<input name="capacidad" type="number" min="0" max="100000" step="1" defaultValue={e ? fmt(e.capacidad) : ''} required /></label>
        <label className="check"><input type="checkbox" name="activa" defaultChecked={aristaAjustada?.activa !== false} /> Ruta activa</label>
        <label className="field">Motivo *<input name="motivo" required minLength={3} maxLength={300} defaultValue={aristaAjustada?.motivo ?? ''} placeholder="Ej.: segundo camión los sábados" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions-row">
          {aristaAjustada && <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => enviar(() => api.ajustarArista(escenario.codigo, { origen, destino, capacidad: null, activa: null }), 'Ajuste quitado: vuelve a heredar del escenario base.')}>Quitar ajuste</button>}
          <button className="btn btn--primary btn--sm" disabled={busy}>{busy ? 'Calculando...' : 'Aplicar y recalcular'}</button>
        </div>
      </form>
    );
  }

  const c = seleccion.codigo;
  if (c === 's' || c === 't') return null;
  const cn = resultado.nodos.find((x) => x.nodo === c);
  const oferta = resultado.virtuales.find((x) => x.origen === 's' && x.destino === c);
  const demanda = resultado.virtuales.find((x) => x.origen === c && x.destino === 't');
  if (!cn && !oferta && (!demanda || demanda.capacidad >= 9000)) return <div className="det__edit"><p>Este centro no tiene capacidad propia en el modelo. Ajusta directamente sus rutas conectadas:</p>{resultado.aristas.filter((e) => e.origen === c || e.destino === c).map((e) => <details key={`${e.origen}-${e.destino}`}><summary>{e.origen} → {e.destino}: {fmt(e.flujo)} / {fmt(e.capacidad)} por semana</summary><EditarSeleccion escenario={escenario} seleccion={{ tipo: 'arista', origen: e.origen, destino: e.destino }} resultado={resultado} onAplicado={onAplicado} /></details>)}</div>;
  return (
    <form key={k} className="det__edit" onSubmit={(ev) => {
      ev.preventDefault();
      const d = new FormData(ev.currentTarget);
      enviar(() => api.ajustarNodo(escenario.codigo, { nodo: c, capacidad: num(d.get('capacidad')), oferta: num(d.get('oferta')), demanda: num(d.get('demanda')) }),
        `Nodo ${c} ajustado en ${escenario.codigo}.`);
    }}>
      <p className="det__k"><Icon name="wrench" size={14} /> Ajustar en {escenario.codigo}</p>
      {cn && <label className="field">Puede procesar por semana<input name="capacidad" type="number" min="0" max="100000" step="1" defaultValue={fmt(cn.capacidad)} /></label>}
      {oferta && <label className="field">Genera por semana (oferta)<input name="oferta" type="number" min="0" max="100000" step="1" defaultValue={fmt(oferta.capacidad)} /></label>}
      {demanda && demanda.capacidad < 9000 && <label className="field">Puede recibir por semana (demanda)<input name="demanda" type="number" min="0" max="100000" step="1" defaultValue={fmt(demanda.capacidad)} /></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions-row">
        {nodoAjustado && <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => enviar(() => api.ajustarNodo(escenario.codigo, { nodo: c, capacidad: null, oferta: null, demanda: null }), 'Ajuste quitado: vuelve a heredar del escenario base.')}>Quitar ajuste</button>}
        <button className="btn btn--primary btn--sm" disabled={busy}>{busy ? 'Calculando...' : 'Aplicar y recalcular'}</button>
      </div>
    </form>
  );
}

const PLANTILLAS = [
  { nombre: 'Tercer turno en laboratorio', descripcion: 'Evaluar un turno adicional para procesar más equipos.', sugerencia: 'Aumenta la capacidad de procesamiento del laboratorio y comprueba las rutas que lo alimentan.' },
  { nombre: 'Cierre temporal de acopio', descripcion: 'Simular el cierre temporal de un centro de acopio.', sugerencia: 'Desactiva las rutas del centro cerrado y revisa posibles desvíos.' },
  { nombre: 'Feria de recolección', descripcion: 'Evaluar una campaña puntual de recepción de equipos.', sugerencia: 'Aumenta la oferta del generador y la capacidad de las rutas de recolección.' },
  { nombre: 'Aumento de demanda escolar', descripcion: 'Evaluar una mayor necesidad de equipos reacondicionados.', sugerencia: 'Aumenta la demanda del beneficiario escolar y revisa la capacidad del taller.' },
  { nombre: 'Escenario personalizado', descripcion: '', sugerencia: 'Elige los cambios que quieras probar después de crear el borrador.' },
];
export function NuevoEscenario({ escenarios, base, onClose, onCreado }) {
  const [error, setError] = useState('');
  const [paso, setPaso] = useState(1);
  const [plantilla, setPlantilla] = useState(0);
  const [nombre, setNombre] = useState(PLANTILLAS[0].nombre);
  const [descripcion, setDescripcion] = useState(PLANTILLAS[0].descripcion);
  const [hereda, setHereda] = useState(base);
  const [busy, setBusy] = useState(false);
  const libre = (() => { for (let i = 5; i < 10000; i += 1) if (!escenarios.some((e) => e.codigo === `E${i}`)) return `E${i}`; return ''; })();
  const submit = async () => {
    if (paso === 1) { if (nombre.trim().length < 3) { setError('Escribe un nombre de al menos tres caracteres.'); return; } setError(''); setPaso(2); return; }
    setBusy(true); setError('');
    try { const r = await api.crearEscenario({ codigo: libre, base: hereda, nombre: nombre.trim(), descripcion }); onCreado(r.codigo); } catch (e) { setError(e.message); setBusy(false); }
  };
  return <Modal title="Nuevo escenario" onClose={onClose} onSubmit={submit}>
    {paso === 1 ? <><p>Paso 1 de 2 · Elige una idea y adapta sus datos.</p>
      <label className="field">Plantilla<select value={plantilla} onChange={(e) => { const i = Number(e.target.value); setPlantilla(i); setNombre(PLANTILLAS[i].nombre); setDescripcion(PLANTILLAS[i].descripcion); }}>{PLANTILLAS.map((p, i) => <option key={p.nombre} value={i}>{p.nombre}</option>)}</select></label>
      <label className="field">Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength={3} maxLength={120} /></label>
      <label className="field">Descripción<input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={500} /></label>
      <label className="field">Partir del escenario<select value={hereda} onChange={(e) => setHereda(e.target.value)}>{escenarios.map((e) => <option key={e.codigo} value={e.codigo}>{e.codigo} · {e.nombre}</option>)}</select></label></> : <><p>Paso 2 de 2 · Vista previa</p><p><b>{nombre}</b> · Código automático: {libre}</p><p>{descripcion}</p><p>Parte de {hereda}. {PLANTILLAS[plantilla].sugerencia}</p><p>Al crear el borrador se heredan las capacidades; los ajustes sugeridos se aplican manualmente en el editor y se recalculan al guardarlos.</p></>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="actions-row"><button type="button" className="btn btn--ghost" onClick={paso === 1 ? onClose : () => setPaso(1)}>{paso === 1 ? 'Cancelar' : 'Volver'}</button><button className="btn btn--primary" disabled={busy || !libre}>{paso === 1 ? 'Ver vista previa' : busy ? 'Creando...' : 'Crear borrador'}</button></div>
  </Modal>;
}
