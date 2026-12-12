// Flujo máximo en el navegador (Edmonds-Karp), con el mismo modelo que math/ecoraee_flujo.py:
// superfuente s, supersumidero t y cada centro con capacidad partido en nodo__in → nodo__out.
// Sirve para el simulador "¿Qué pasa si…?": no guarda nada en la base.

const INF = 1e9;
const k = (u, v) => `${u}>${v}`;

export function construir(resultado, ajustes) {
  const cap = new Map();
  const partido = new Map((resultado.nodos ?? []).map((n) => [n.nodo, ajustes.nodos[n.nodo] ?? n.capacidad]));
  const sale = (n) => (partido.has(n) ? `${n}__out` : n);
  const entra = (n) => (partido.has(n) ? `${n}__in` : n);
  partido.forEach((c, n) => cap.set(k(`${n}__in`, `${n}__out`), Number(c)));
  (resultado.virtuales ?? []).forEach((e) => {
    const c = e.capacidad > 9000 ? INF : e.capacidad;
    cap.set(k(e.origen === 's' ? 's' : sale(e.origen), e.destino === 't' ? 't' : entra(e.destino)), c);
  });
  (resultado.aristas ?? []).forEach((e) => {
    const clave = k(e.origen, e.destino);
    const c = ajustes.apagadas[clave] ? 0 : (ajustes.aristas[clave] ?? e.capacidad);
    cap.set(k(sale(e.origen), entra(e.destino)), Number(c));
  });
  return { cap, sale, entra };
}

export function flujoMaximo(cap) {
  const ady = new Map(), res = new Map();
  const add = (u, v) => { if (!ady.has(u)) ady.set(u, new Set()); ady.get(u).add(v); };
  cap.forEach((c, clave) => {
    const [u, v] = clave.split('>');
    add(u, v); add(v, u);
    res.set(clave, (res.get(clave) ?? 0) + c);
    if (!res.has(k(v, u))) res.set(k(v, u), 0);
  });
  let total = 0;
  for (;;) {
    const previo = new Map([['s', null]]), cola = ['s'];
    while (cola.length && !previo.has('t')) {
      const u = cola.shift();
      (ady.get(u) ?? []).forEach((v) => { if (!previo.has(v) && res.get(k(u, v)) > 1e-9) { previo.set(v, u); cola.push(v); } });
    }
    if (!previo.has('t')) break;
    let f = Infinity;
    for (let v = 't'; previo.get(v) !== null; v = previo.get(v)) f = Math.min(f, res.get(k(previo.get(v), v)));
    for (let v = 't'; previo.get(v) !== null; v = previo.get(v)) {
      const u = previo.get(v);
      res.set(k(u, v), res.get(k(u, v)) - f);
      res.set(k(v, u), res.get(k(v, u)) + f);
    }
    total += f;
  }
  // Lado fuente del corte mínimo: lo alcanzable desde s en la red residual.
  const alcanzable = new Set(['s']), cola = ['s'];
  while (cola.length) {
    const u = cola.shift();
    (ady.get(u) ?? []).forEach((v) => { if (!alcanzable.has(v) && res.get(k(u, v)) > 1e-9) { alcanzable.add(v); cola.push(v); } });
  }
  const flujo = new Map();
  cap.forEach((c, clave) => flujo.set(clave, Math.max(0, c - res.get(clave))));
  return { total, flujo, alcanzable };
}

// Resultado legible: flujo por ruta y por centro, y qué rutas o centros forman el cuello de botella.
export function simular(resultado, ajustes) {
  const { cap, sale, entra } = construir(resultado, ajustes);
  const { total, flujo, alcanzable } = flujoMaximo(cap);
  const cruza = (u, v) => alcanzable.has(u) && !alcanzable.has(v);
  const aristas = (resultado.aristas ?? []).map((e) => {
    const c = cap.get(k(sale(e.origen), entra(e.destino)));
    const f = flujo.get(k(sale(e.origen), entra(e.destino))) ?? 0;
    return { ...e, capacidad: c, flujo: Math.round(f * 10) / 10, cuello: c > 0 && cruza(sale(e.origen), entra(e.destino)), apagada: !!ajustes.apagadas[k(e.origen, e.destino)] };
  });
  const nodos = (resultado.nodos ?? []).map((n) => {
    const c = cap.get(k(`${n.nodo}__in`, `${n.nodo}__out`));
    const f = flujo.get(k(`${n.nodo}__in`, `${n.nodo}__out`)) ?? 0;
    return { ...n, capacidad: c, flujo: Math.round(f * 10) / 10, cuello: cruza(`${n.nodo}__in`, `${n.nodo}__out`) };
  });
  const virtuales = (resultado.virtuales ?? []).map((e) => {
    const clave = k(e.origen === 's' ? 's' : sale(e.origen), e.destino === 't' ? 't' : entra(e.destino));
    return { ...e, flujo: Math.round((flujo.get(clave) ?? 0) * 10) / 10 };
  });
  const generacion = (resultado.virtuales ?? []).filter((e) => e.origen === 's').reduce((a, e) => a + e.capacidad, 0);
  return { total: Math.round(total * 10) / 10, generacion, cobertura: generacion ? Math.round((100 * total) / generacion) : 0, aristas, nodos, virtuales };
}
