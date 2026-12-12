import { useEffect, useMemo, useState } from 'react';
import { api } from '@/shared/api';
import { useAuth, useCatalogos } from '@/features/auth';
import { EquipoIlustracion } from '@/shared/ui/EquipoIlustracion';
import { Modal } from '@/shared/ui/Modal';
import { useToast } from '@/shared/ui/Toast';

const rangos = { PORTATIL: [0.5, 6, 2.2], ESCRITORIO: [2, 30, 8], MONITOR: [1, 30, 4.5], CELULAR: [0.05, 1, 0.2], TABLET: [0.1, 2, 0.6], IMPRESORA: [1, 50, 8] };
const SIN_MARCA = '__SIN_MARCA__', MODELO_LIBRE = '__MODELO_LIBRE__', SIN_MODELO = '__SIN_MODELO__';
const serieGenerica = () => 'SN' + crypto.randomUUID().replaceAll('-', '').toUpperCase().slice(0, 10);
const procesadores = ['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'AMD Ryzen 3', 'AMD Ryzen 5', 'AMD Ryzen 7', 'Apple Silicon', 'ARM', 'Otro'];

export function RegistrarDialog({ onClose, onCreated }) {
  const { c } = useCatalogos();
  const { can, user } = useAuth();
  const toast = useToast();
  const hojas = useMemo(() => c.categorias.filter(x => !c.categorias.some(y => y.ruta?.startsWith(`${x.ruta}.`))).sort((a, b) => (a.codigo === 'OTRO') - (b.codigo === 'OTRO')), [c.categorias]);
  const [cat, setCat] = useState(hojas.find(x => x.codigo === 'PORTATIL')?.codigo ?? hojas[0]?.codigo ?? '');
  const [modelos, setModelos] = useState([]), [marca, setMarca] = useState(''), [modelo, setModelo] = useState(''), [modeloTexto, setModeloTexto] = useState('');
  const [peso, setPeso] = useState(2.2), [anio, setAnio] = useState(''), [serie, setSerie] = useState('');
  const [ram, setRam] = useState('8'), [disco, setDisco] = useState('256'), [tipo, setTipo] = useState('SSD'), [cpu, setCpu] = useState('Intel Core i5');
  const [paso, setPaso] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const categoria = hojas.find(x => x.codigo === cat), rango = rangos[cat] ?? [0.01, 2000, 1];
  const elegido = modelos.find(x => x.uid === modelo);
  const marcaReal = marca && marca !== SIN_MARCA ? marca : null;
  const marcaNombre = marcaReal ? c.marcas.find(m => m.codigo === marcaReal)?.nombre ?? marcaReal : 'Sin marca';
  const modeloNombre = elegido?.nombre ?? (modelo === MODELO_LIBRE ? modeloTexto.trim() : 'Modelo desconocido');
  const marcas = modelos.length ? c.marcas.filter(m => modelos.some(x => x.marca === m.codigo)) : c.marcas;
  useEffect(() => { let activo = true; api.modelos({ categoria: cat }).then(r => { if (activo) setModelos(r); }).catch(() => { if (activo) setModelos([]); }); return () => { activo = false; }; }, [cat]);
  const seleccionar = (id) => { const m = modelos.find(x => x.uid === id); setModelo(id); if (!m && serie.startsWith(elegido?.serie_prefijo || '\u0000')) setSerie(''); if (m) { setPeso(m.peso_kg && m.peso_kg >= rango[0] && m.peso_kg <= rango[1] ? m.peso_kg : rango[2]); setAnio(m.anio_lanzamiento >= 2000 && m.anio_lanzamiento <= 2026 ? String(m.anio_lanzamiento) : ''); if (m.ram_gb) setRam(String(m.ram_gb)); if (m.almacenamiento_gb) setDisco(String(m.almacenamiento_gb)); if (m.procesador) setCpu(m.procesador); if (m.serie_prefijo && m.serie_longitud) setSerie(m.serie_prefijo + crypto.randomUUID().replaceAll('-', '').toUpperCase().slice(0, m.serie_longitud - m.serie_prefijo.length)); } };
  const submit = async (e) => {
    e.preventDefault();
    const formulario = e.currentTarget;
    if (serie) { try { const verificacion = await api.serieDisponible(serie); if (!verificacion.valida || !verificacion.disponible) { setError(verificacion.mensaje); return; } } catch (err) { setError(err.message); return; } }
    setError(''); if (!paso) { setPaso(true); return; }
    setBusy(true); setError('');
    const d = Object.fromEntries(new FormData(formulario));
    const atributos = {};
    for (const k of new Set([...(categoria?.requeridos ?? []), ...Object.keys(categoria?.propiedades ?? {})])) {
      const v = k === 'ram_gb' ? ram : k === 'almacenamiento_gb' ? disco : k === 'procesador' ? cpu : d[`a_${k}`];
      if (v !== undefined && v !== '') atributos[k] = /(_gb|pulgadas)$/.test(k) ? Number(v) : v;
    }
    if (atributos.almacenamiento_gb) atributos.tipo_almacenamiento = tipo;
    try { const r = await api.registrarDispositivo({ categoria: cat, peso_kg: Number(peso), contiene_almacenamiento: !!categoria?.contiene_almacenamiento, marca: marcaReal, modelo_uid: elegido?.uid ?? null, modelo: modelo === MODELO_LIBRE ? modeloTexto.trim() || null : null, numero_serie: serie || null, anio: anio ? Number(anio) : null, atributos, organizacion_origen: d.organizacion || null }); toast(`Equipo ${r.codigo} registrado.`); onCreated(r.codigo); }
    catch (err) { setError(err.message); setBusy(false); }
  };
  const req = new Set([...(categoria?.requeridos ?? []), ...Object.keys(categoria?.propiedades ?? {})]);
  return <Modal title="Registrar equipo" onClose={onClose} wide><form className="accion-form" onSubmit={submit}>
    <h3>1. Identificación del equipo</h3><div className="three">
      <label className="field">Categoría *<select value={cat} onChange={e => { const v = e.target.value; setCat(v); setMarca(''); setModelo(''); setModeloTexto(''); setPeso((rangos[v] ?? [0, 0, 1])[2]); setAnio(''); setPaso(false); }}>{hojas.map(x => <option key={x.codigo} value={x.codigo}>{x.nombre}</option>)}</select></label>
      <label className="field">Marca *<select required value={marca} onChange={e => { const v = e.target.value; setMarca(v); setModelo(v === SIN_MARCA ? SIN_MODELO : ''); setModeloTexto(''); setPaso(false); }}><option value="">Selecciona una marca</option>{marcas.map(m => <option key={m.codigo} value={m.codigo}>{m.nombre}</option>)}<option value={SIN_MARCA}>Sin marca / no la conozco</option></select></label>
      <label className="field">Modelo *<select required value={modelo} onChange={e => { seleccionar(e.target.value); setPaso(false); }}><option value="">Selecciona un modelo</option>{modelos.filter(m => m.marca === marca).map(m => <option key={m.uid} value={m.uid}>{m.nombre}</option>)}<option value={MODELO_LIBRE}>Otro modelo (lo escribo)</option><option value={SIN_MODELO}>No sé el modelo</option></select></label>
    </div>{modelo === MODELO_LIBRE && <label className="field">Nombre del modelo *<input required maxLength={120} value={modeloTexto} onChange={e => { setModeloTexto(e.target.value); setPaso(false); }} placeholder="Como aparece en la etiqueta del equipo" /></label>}{(cat === 'OTRO' || marca === SIN_MARCA || modelo === SIN_MODELO) && <p className="hint">Puedes registrarlo así: el equipo de evaluación completará los datos que falten.</p>}<div style={{maxWidth: 220}}><EquipoIlustracion categoria={categoria?.nombre} /></div><p className="hint">El código de trazabilidad se asigna automáticamente al registrar.</p>
    <h3>2. Características</h3><div className="three"><label className="field">Peso (kg), entre {rango[0]} y {rango[1]}<input required type="number" min={rango[0]} max={rango[1]} step="0.01" value={peso} onChange={e => setPeso(e.target.value)} /></label><label className="field">Año de lanzamiento<select value={anio} onChange={e => setAnio(e.target.value)}><option value="">Desconocido</option>{Array.from({length: 27}, (_, i) => 2026 - i).map(a => <option key={a}>{a}</option>)}</select></label></div>
    <div className="three">{req.has('ram_gb') && <label className="field">RAM<select value={ram} onChange={e => setRam(e.target.value)}>{[2,4,8,16,32,64].map(x => <option key={x} value={x}>{x} GB</option>)}</select></label>}{req.has('almacenamiento_gb') && <><label className="field">Almacenamiento<select value={disco} onChange={e => setDisco(e.target.value)}>{[64,128,256,512,1024,2048].map(x => <option key={x} value={x}>{x >= 1024 ? `${x/1024} TB` : `${x} GB`}</option>)}</select></label><label className="field">Tipo de almacenamiento<select value={tipo} onChange={e => setTipo(e.target.value)}><option>SSD</option><option>HDD</option></select></label></>}{req.has('procesador') && <label className="field">Procesador<select value={cpu} onChange={e => setCpu(e.target.value)}>{procesadores.map(x => <option key={x}>{x}</option>)}</select></label>}{[...req].filter(k => !['ram_gb','almacenamiento_gb','procesador'].includes(k)).map(k => <label className="field" key={k}>{k}<input name={`a_${k}`} type={k === 'pulgadas' ? 'number' : 'text'} min="0.1" step="any" key={`${k}-${modelo}`} defaultValue={k === 'pulgadas' ? elegido?.pulgadas ?? 24 : ''} required={categoria?.requeridos?.includes(k)} /></label>)}</div>
    <h3>3. Serie</h3><label className="field">Número de serie {categoria?.contiene_almacenamiento ? '*' : ''}<input value={serie} onChange={e => setSerie(e.target.value.toUpperCase())} required={!!categoria?.contiene_almacenamiento} pattern={elegido?.serie_prefijo ? `${elegido.serie_prefijo}[A-Z0-9]{${elegido.serie_longitud - elegido.serie_prefijo.length}}` : '[A-Z0-9][A-Z0-9.\\/\\-]{3,39}'} maxLength={elegido?.serie_longitud ?? 40} placeholder={elegido ? 'Serie del equipo' : 'Escribe la serie o genera una'} /><small>{elegido?.serie_prefijo ? `Prefijo ${elegido.serie_prefijo}, ${elegido.serie_longitud} caracteres.` : 'Sin modelo del catálogo: escribe la serie de la etiqueta (4 a 40 letras, números, punto, guion o barra).'}</small></label><button type="button" className="btn btn--ghost" onClick={() => setSerie(elegido?.serie_prefijo ? elegido.serie_prefijo + crypto.randomUUID().replaceAll('-', '').toUpperCase().slice(0, elegido.serie_longitud - elegido.serie_prefijo.length) : serieGenerica())}>Generar serie sintética</button>
    {can('RECEPCION.REGISTRAR') && <label className="field">Organización de origen<select name="organizacion"><option value="">{user.organizacion?.nombre} (mi organización)</option>{c.organizaciones.filter(o => o.nodo?.startsWith('G')).map(o => <option key={o.uid} value={o.uid}>{o.nombre}</option>)}</select></label>}
    {paso && <section className="card" aria-live="polite"><h3>4. Resumen antes de registrar</h3><p>{categoria?.nombre} · {marcaNombre} · {modeloNombre}</p><p>{peso} kg · {anio || 'Año desconocido'} · Serie: {serie || 'Sin serie'}</p>{req.has('ram_gb') && <p>{ram} GB RAM · {disco} GB {tipo} · {cpu}</p>}</section>}
    {error && <p className="error" role="alert">{error}</p>}<div className="actions-row"><button type="button" className="btn btn--ghost" onClick={paso ? () => setPaso(false) : onClose}>{paso ? 'Volver' : 'Cancelar'}</button><button className="btn btn--primary" disabled={busy}>{busy ? 'Guardando...' : paso ? 'Confirmar registro' : 'Revisar resumen'}</button></div>
  </form></Modal>;
}
