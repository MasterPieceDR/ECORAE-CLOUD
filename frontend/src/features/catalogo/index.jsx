import { useEffect, useState } from 'react';
import { api } from '@/shared/api';
import { useAuth, useCatalogos } from '@/features/auth';
import { useAsync } from '@/shared/hooks/useAsync';
import { Modal } from '@/shared/ui/Modal';
import { PageHeader } from '@/shared/ui/PageHeader';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { EmptyState } from '@/shared/ui/EmptyState';
import { EquipoIlustracion } from '@/shared/ui/EquipoIlustracion';
import { Icon } from '@/shared/ui/Icon';
import './catalogo.css';

export function CatalogoPage() {
  const { can } = useAuth(), { c } = useCatalogos();
  const puede = can('CATALOGO.ADMINISTRAR') || can('RED.GESTIONAR'), admin = can('CATALOGO.ADMINISTRAR');
  const [marca, setMarca] = useState('');
  const [pulgadas, setPulgadas] = useState(''), [capacidad, setCapacidad] = useState(''), [unidad, setUnidad] = useState('');
  const [categoria, setCategoria] = useState(''), [dialogo, setDialogo] = useState(null), [error, setError] = useState(''), [progreso, setProgreso] = useState(null), [ahora, setAhora] = useState(Date.now());
  const { data, reload, error: errorCarga } = useAsync(() => api.modelos({ categoria, incluir_inactivos: true }), [categoria]);
  useEffect(() => { const t = setInterval(() => setAhora(Date.now()), 30000); return () => clearInterval(t); }, []);
  const operacion = async (fn) => { setError(''); try { await fn(); setDialogo(null); reload(); } catch (e) { setError(e.message); } };
  const imagen = async (m, e) => { const file = e.target.files?.[0]; if (!file) return; setProgreso(0); await operacion(() => api.subirImagenModelo(m.uid, file, setProgreso)); setProgreso(null); e.target.value = ''; };
  const modelos = (data ?? []).filter((m) => (!marca || m.marca_nombre === marca) && (!pulgadas || Number(m.pulgadas) === Number(pulgadas)) && (!capacidad || Number(m.capacidad) === Number(capacidad)) && (!unidad || m.unidad_capacidad === unidad));
  return <><PageHeader title="Catálogo" description="Modelos de equipos por categoría" action={puede && <button className="btn btn--primary" onClick={() => setDialogo({})}>Nuevo producto</button>} />
    <div className="catalogo-filters"><label className="field">Categoría<select value={categoria} onChange={(e) => setCategoria(e.target.value)}><option value="">Todas</option>{c.categorias.filter((x) => x.nivel >= 3).map((x) => <option key={x.codigo} value={x.codigo}>{x.nombre}</option>)}</select></label><label className="field">Marca<select value={marca} onChange={(e) => setMarca(e.target.value)}><option value="">Todas</option>{c.marcas.map((x) => <option key={x.codigo} value={x.nombre}>{x.nombre}</option>)}</select></label><label className="field">Pulgadas<input type="number" min="0.01" step="any" value={pulgadas} onChange={e=>setPulgadas(e.target.value)} /></label><label className="field">Capacidad<input type="number" min="0.01" step="any" value={capacidad} onChange={e=>setCapacidad(e.target.value)} /></label><label className="field">Unidad<select value={unidad} onChange={e=>setUnidad(e.target.value)}><option value="">Todas</option><option>GB</option><option>W</option><option>L</option></select></label></div>
    {(error || errorCarga) && <p role="alert" className="error">{error || errorCarga.message}</p>}{progreso !== null && <progress value={progreso} max="100" aria-label="Subida de imagen" />}
    <div className="catalogo-grid">{modelos.map((m) => {
      const restante = Math.max(0, new Date(m.editable_hasta).getTime() - ahora), editable = restante > 0;
      return <article className="card catalogo-card" key={m.uid}><Miniatura modelo={m} /><div><h2>{m.nombre}{!m.activo && ' · inactivo'}</h2><p>{m.marca_nombre}</p><p className="hint">{m.categoria_nombre}</p><p className="hint">{m.pulgadas ? `${m.pulgadas}″` : ''} {m.capacidad ? ` · ${m.capacidad} ${m.unidad_capacidad}` : ''}</p></div><div><StatusBadge tone={editable ? 'warning' : 'neutral'} icon={editable ? 'clock' : 'lock'} label={editable ? `Editable · quedan ${Math.floor(restante/3600000)} h ${Math.floor(restante/60000)%60} min` : `Bloqueado desde ${new Intl.DateTimeFormat('es-EC', { timeZone:'America/Guayaquil', dateStyle:'short', timeStyle:'short' }).format(new Date(m.editable_hasta))}`} /></div><div className="catalogo-actions">
      {m.tiene_imagen && <button className="btn btn--ghost btn--sm" onClick={() => operacion(async () => { const r = await api.imagenModelo(m.uid); window.open(r.url, '_blank', 'noopener'); })}>Ver foto</button>}
      {puede && <><button className="btn btn--ghost btn--sm" disabled={!editable} onClick={() => setDialogo(m)}>Editar</button><label className="btn btn--ghost btn--sm file-button">Subir foto<input className="sr" aria-label={`Subir foto de ${m.nombre}`} type="file" accept="image/jpeg,image/png,image/webp" disabled={!editable || progreso !== null} onChange={(e) => imagen(m,e)} /></label></>}
      {admin && !editable && <button className="btn btn--ghost btn--sm" onClick={() => setDialogo({ reapertura: m })}>Reabrir 24 h</button>}</div></article>;
    })}</div>
    {data && modelos.length === 0 && <EmptyState title="No hay modelos" description="Prueba otra categoría o marca." />}
    {dialogo && <Modal title={dialogo.reapertura ? 'Reabrir modelo' : dialogo.uid ? 'Editar modelo' : 'Crear modelo'} onClose={() => { setDialogo(null); setError(''); }}><form className="accion-form" onSubmit={(e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.currentTarget));
      if (dialogo.reapertura) operacion(() => api.reabrirModelo(dialogo.reapertura.uid, d.motivo));
      else { const base = { nombre:d.nombre, anio:d.anio ? Number(d.anio) : null, peso:d.peso ? Number(d.peso) : null, pulgadas:d.pulgadas ? Number(d.pulgadas) : null, capacidad:d.capacidad ? Number(d.capacidad) : null, unidad_capacidad:d.capacidad ? d.unidad_capacidad : null }; operacion(() => dialogo.uid ? api.actualizarModelo(dialogo.uid, { ...base, activo:d.activo === 'on' }) : api.crearModelo({ ...base, categoria:d.categoria, marca:d.marca })); } }}>
      {dialogo.reapertura ? <label className="field">Motivo<input name="motivo" minLength={5} maxLength={300} required /></label> : <>
      {!dialogo.uid && <><label className="field">Categoría<select name="categoria" required>{c.categorias.filter((x) => x.nivel >= 3).map((x) => <option key={x.codigo} value={x.codigo}>{x.nombre}</option>)}</select></label><label className="field">Marca<select name="marca" required>{c.marcas.map((x) => <option key={x.codigo} value={x.codigo}>{x.nombre}</option>)}</select></label></>}
      <label className="field">Nombre<input name="nombre" defaultValue={dialogo.nombre} maxLength={120} required /></label><label className="field">Año<input name="anio" type="number" min="1970" max="2100" defaultValue={dialogo.anio_lanzamiento ?? ''} /></label><label className="field">Peso (kg)<input name="peso" type="number" min="0.01" max="2000" step="0.01" defaultValue={dialogo.peso_kg ?? ''} /></label><label className="field">Tamaño de pantalla (pulgadas)<input name="pulgadas" type="number" min="0.01" max="1000" step="0.01" defaultValue={dialogo.pulgadas ?? ''}/></label><label className="field">Capacidad<input name="capacidad" type="number" min="0.01" step="0.01" defaultValue={dialogo.capacidad ?? ''}/></label><label className="field">Unidad de capacidad<select name="unidad_capacidad" defaultValue={dialogo.unidad_capacidad || 'GB'}><option>GB</option><option>W</option><option>L</option></select></label>{dialogo.uid && <label className="check"><input type="checkbox" name="activo" defaultChecked={dialogo.activo} /> Activo</label>}</>}
      {error && <p className="error" role="alert">{error}</p>}<div className="actions-row"><button type="button" className="btn btn--ghost" onClick={() => setDialogo(null)}>Cancelar</button><button className="btn btn--primary">Guardar</button></div></form></Modal>}
  </>;
}

function Miniatura({ modelo }) {
  const [url, setUrl] = useState('');
  useEffect(() => { let vigente = true; setUrl(''); if (modelo.tiene_imagen) api.imagenModelo(modelo.uid).then((r) => { if (vigente) setUrl(r.url); }).catch(() => {}); return () => { vigente = false; }; }, [modelo.uid, modelo.tiene_imagen]);
  return url ? <img className="catalogo-thumb" src={url} alt={`Modelo ${modelo.nombre}`} /> : <span className="catalogo-thumb catalogo-placeholder"><EquipoIlustracion categoria={modelo.categoria_nombre} /></span>;
}
