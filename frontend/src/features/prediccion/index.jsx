import { lazy, Suspense, useMemo, useState } from 'react';
import { useAuth, useCatalogos } from '@/features/auth';
import { api } from '@/shared/api';
import { useAsync } from '@/shared/hooks/useAsync';
import { Skeleton } from '@/shared/ui/Skeleton';
import '../dashboard/dashboard.css';
const Grafico = lazy(() => import('@/shared/ui/Chart').then((m) => ({ default: m.Chart })));
const Chart = (props) => <Suspense fallback={<Skeleton h={320} />}><Grafico {...props} /></Suspense>;
export function PrediccionPage() {
  const { can } = useAuth();
  const permitido = ['RED.GESTIONAR', 'CATALOGO.ADMINISTRAR', 'AUDITORIA.CONSULTAR', 'GOBIERNO.DECIDIR'].some((permiso) => can(permiso));
  if (!permitido) return <section className="card"><h1>Pronóstico</h1><p>No tienes permiso para consultar estos datos.</p></section>;
  return <div className="dash"><header className="card"><h1>Pronóstico de RAEE</h1><p>Estas estimaciones ayudan a planificar la capacidad de recepción y procesamiento de los centros. Son referencias, no cantidades garantizadas.</p></header><PronosticoReferencia /><section className="card"><h2>Cómo se elige el modelo</h2><ol><li>Se ordenan los datos trimestrales y se reserva un periodo para comprobar el pronóstico.</li><li>En cada uno de dos cortes sucesivos (rolling origin) se entrena con los datos anteriores y se compara lo estimado con lo observado.</li><li>Se calcula el error porcentual absoluto medio (MAPE) de cada modelo y se elige el menor. Después se vuelve a entrenar con toda la serie.</li></ol><p>Un MAPE menor indica mejor ajuste en estas pruebas; no garantiza el mismo error en el futuro. La banda aproximada del 80 % se calcula a partir de los errores históricos, no es un límite garantizado.</p><h2>Limitaciones</h2><p>La referencia procede del Reino Unido, no representa directamente la generación de Ecuador ni de sus centros. Cambios de hábitos, políticas y capacidad pueden alterar los resultados. Úsala junto con datos locales y criterio operativo.</p></section><Proyeccion /></div>;
}
function Proyeccion() {
  const { c } = useCatalogos();
  const { can } = useAuth();
  const permitido = can('RED.GESTIONAR') || can('CATALOGO.ADMINISTRAR') || can('AUDITORIA.CONSULTAR') || can('GOBIERNO.DECIDIR');
  const [categoria, setCategoria] = useState(''), [semanas, setSemanas] = useState('8'), [medida, setMedida] = useState('equipos');
  const { data, error, loading } = useAsync(() => permitido ? api.prediccion({ categoria, semanas, medida }) : Promise.resolve(null), [permitido, categoria, semanas, medida]);
  const option = useMemo(() => {
    const h = data?.historia ?? [], p = data?.pronostico ?? [], plataforma = data?.plataforma ?? [];
    const fechas = [...new Set([...h, ...p, ...plataforma].map((x) => x.semana))].sort();
    const valores = (serie) => Object.fromEntries(serie.map((x) => [x.semana, x.valor]));
    const historia = valores(h), pronostico = valores(p), registradas = valores(plataforma);
    const ultimo = h.at(-1);
    const porFecha = Object.fromEntries(p.map((x) => [x.semana, x]));
    return { tooltip: { trigger: 'axis' }, legend: { textStyle: { color: 'var(--muted)' }, data: ['Historia', 'Pronóstico', 'Banda 80 %', ...(plataforma.length ? ['Registradas en la plataforma'] : [])] }, grid: { left: 55, right: 20, bottom: 45 },
      xAxis: { type: 'category', data: fechas }, yAxis: { type: 'value' },
      series: [{ name: 'Historia', type: 'line', showSymbol: false, data: fechas.map((f) => historia[f] ?? null) },
        { name: 'Pronóstico', type: 'line', showSymbol: false, lineStyle: { type: 'dashed' }, data: fechas.map((f) => pronostico[f] ?? (f === ultimo?.semana ? ultimo.valor : null)) },
        { name: 'Límite inferior', type: 'line', stack: 'banda', symbol: 'none', lineStyle: { opacity: 0 }, data: fechas.map((f) => porFecha[f]?.inferior ?? null) },
        { name: 'Banda 80 %', type: 'line', stack: 'banda', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { opacity: .18 }, data: fechas.map((f) => porFecha[f] ? porFecha[f].superior - porFecha[f].inferior : null) },
        ...(plataforma.length ? [{ name: 'Registradas en la plataforma', type: 'bar', barMaxWidth: 12, data: fechas.map((f) => registradas[f] ?? null) }] : [])] };
  }, [data]);
  if (!permitido) return null;
  return <section className="card"><h2 className="dash__h2">Proyección de recolección</h2><div className="proyeccion-filters">
    <label className="field">Categoría<select value={categoria} onChange={(e) => setCategoria(e.target.value)}><option value="">Todas</option>{c.categorias.filter((x) => x.nivel === 2).map((x) => <option key={x.codigo} value={x.codigo}>{x.nombre}</option>)}</select></label>
    <label className="field">Horizonte<select value={semanas} onChange={(e) => setSemanas(e.target.value)}>{[4,8,12].map((x) => <option key={x} value={x}>{x} semanas</option>)}</select></label>
    <label className="field">Medida<select value={medida} onChange={(e) => setMedida(e.target.value)}><option value="equipos">Equipos</option><option value="peso">Kilogramos</option></select></label></div>
    {loading ? <p>Cargando proyección...</p> : error || !data?.disponible ? <p role="status">{error?.message ?? data?.nota}</p> : <><Chart label="Historia y proyección de recolección con banda de confianza del 80 por ciento" option={option} /><p className="hint">{data.nota} {data.mape == null ? 'No se pudo calcular el error porcentual.' : `Al comparar el pronóstico con las últimas cuatro semanas completas, el error porcentual medio fue ${data.mape} %.`}</p></>}
  </section>;
}

function PronosticoReferencia() {
  const { can } = useAuth();
  const permitido = can('RED.GESTIONAR') || can('CATALOGO.ADMINISTRAR') || can('AUDITORIA.CONSULTAR') || can('GOBIERNO.DECIDIR');
  const [categoria, setCategoria] = useState('TODAS'), [trimestres, setTrimestres] = useState('4');
  const { data, error, loading } = useAsync(() => permitido ? api.prediccionReferencia({ categoria, trimestres }) : Promise.resolve(null), [permitido, categoria, trimestres]);
  const option = useMemo(() => {
    const h = data?.historia ?? [], p = data?.pronostico ?? [], ultimo = h.at(-1);
    const fechas = [...h, ...p].map((x) => x.periodo);
    const historia = Object.fromEntries(h.map((x) => [x.periodo, x.valor]));
    const previsto = Object.fromEntries(p.map((x) => [x.periodo, x]));
    return { tooltip: { trigger: 'axis' }, legend: { data: ['Historia', 'Pronóstico', 'Banda 80 %'] }, grid: { left: 65, right: 20, bottom: 45 },
      xAxis: { type: 'category', data: fechas }, yAxis: { type: 'value', name: 't/trimestre' },
      series: [ { name: 'Historia', type: 'line', showSymbol: false, data: fechas.map((f) => historia[f] ?? null) },
        { name: 'Pronóstico', type: 'line', showSymbol: false, lineStyle: { type: 'dashed' }, data: fechas.map((f) => previsto[f]?.valor ?? (f === ultimo?.periodo ? ultimo.valor : null)) },
        { name: 'Límite inferior', type: 'line', stack: 'banda', symbol: 'none', lineStyle: { opacity: 0 }, data: fechas.map((f) => previsto[f]?.inferior ?? null) },
        { name: 'Banda 80 %', type: 'line', stack: 'banda', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { opacity: .18 }, data: fechas.map((f) => previsto[f] ? previsto[f].superior - previsto[f].inferior : null) } ] };
  }, [data]);
  if (!permitido) return null;
  return <section className="card"><h2 className="dash__h2">Referencia trimestral con datos reales</h2><p>Toneladas de RAEE doméstico recogidas por separado en Reino Unido. Se mapean las categorías TIC, monitores y pequeños electrodomésticos; «Todas» suma solo estas tres.</p>
    <div className="proyeccion-filters"><label className="field">Categoría<select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
      <option value="TODAS">Todas las categorías mapeadas</option><option value="TIC">TIC</option><option value="MONITOR">Monitores</option><option value="PEQ_ELECTRO">Pequeños electrodomésticos</option>
    </select></label><label className="field">Horizonte<select value={trimestres} onChange={(e) => setTrimestres(e.target.value)}>{[4,5,6,7,8].map((x) => <option key={x} value={x}>{x} trimestres</option>)}</select></label></div>
    {loading ? <p>Cargando pronóstico...</p> : error || !data?.disponible ? <p role="status">{error?.message ?? data?.nota}</p> : <>
      <p>Periodo observado: {data.historia[0]?.periodo} a {data.historia.at(-1)?.periodo}. La línea continua representa el histórico y la discontinua la estimación.</p><Chart label="Historia trimestral y pronóstico con banda aproximada del 80 por ciento" option={option} />
      <p>Comparamos tres métodos: ingenuo estacional repite el patrón anual, Holt añade tendencia y Holt-Winters combina tendencia y estacionalidad.</p><table><caption>Comparación de modelos: MAPE en dos cortes de validación (menor es mejor)</caption><thead><tr><th>Modelo</th><th>MAPE</th></tr></thead><tbody>{data.comparacion.map((x) => <tr key={x.modelo}><td>{x.modelo === data.modelo_elegido ? <strong>{x.modelo} (elegido)</strong> : x.modelo}</td><td>{x.mape} %</td></tr>)}</tbody></table>
      <details><summary>Ver datos históricos y estimados</summary><table><thead><tr><th>Periodo</th><th>Tipo</th><th>Toneladas</th><th>Intervalo aproximado</th></tr></thead><tbody>{data.historia.map(x => <tr key={x.periodo}><td>{x.periodo}</td><td>Histórico</td><td>{x.valor}</td><td>—</td></tr>)}{data.pronostico.map(x => <tr key={x.periodo}><td>{x.periodo}</td><td>Pronóstico</td><td>{x.valor}</td><td>{x.inferior} a {x.superior}</td></tr>)}</tbody></table></details><p className="hint">{data.nota} Fuente: <a href={data.fuente.url} target="_blank" rel="noreferrer">{data.fuente.texto}</a>, {data.fuente.licencia}.</p>
    </>}
  </section>;
}
