// Recomendaciones de paseos ("Complete sua viagem" y lo que se ofrece después de reservar).
// La idea: ofrecer lo que COMPLETA el viaje (misma ciudad, otro tipo de paseo), no lo que compite ni lo que está a 1.300 km.
// Cada candidato suma puntos por: ciudad, tipo, cuánto se vende y se mira (30 días), qué compraron juntos otros clientes y precio parecido.
// Lo propio de la agencia (ciudades cercanas, clásicos) está en SITE.reco (lib/site.js). Todo lo demás se aprende solo de los datos.
import { SITE } from "./site.js";
import { memoize } from "./edge.js";
import { parseMeta, priceCents } from "./ficha.js";
import { eventDayOf } from "./vitrine.js";

// Tipo de paseo por el nombre, para los destinos que no tienen subcategorías cargadas.
const TEMAS = [
  ["traslados", /transfer|traslado/i], ["shows-de-tango", /tango/i], ["vinos", /vin[íi]col|vi[ñn]a\b|bodega|wine|vinho|vinhedo|degusta/i],
  ["perito-moreno", /perito moreno|big ice|safari azul/i], ["navegacion-glaciares", /todo glaciares|glaciares gourmet/i],
  ["cataratas-argentinas", /catarat.*argentin|gran aventura/i], ["city-tour", /city ?tour/i], ["estadios", /est[áa]dio|maracan|boca juniors/i],
];
// Ciudad y tipo de un producto. Una categoría vieja ("show-de-tango") o una excursión de un día (Colonia) cuentan como de su ciudad.
export function ubicar(p) {
  const R = SITE.reco || {}, v = (SITE.vistas || {})[p.category], cat = v ? v.category : p.category || "", ex = (R.excursiones || {})[cat];
  const tema = (TEMAS.find(([, re]) => re.test(p.title || "")) || [])[0];
  return { zona: ex ? ex.zona : cat, tipo: ex ? cat : tema === "traslados" ? tema : p.subcategory || (v && v.subs?.[0]) || tema || "", ajuste: ex ? ex.puntos || 0 : 0 };
}

// Ficha mínima de cada producto para comparar (unos 150 bytes en vez de 2 KB). Se arma una sola vez y se guarda: Cloudflare corta la página
// si el cálculo por visita se pasa (error 503), y leer el "meta" de los 98 productos en cada una alcanzaba para eso.
// x.meta puede venir entero, o ya separado por la base en kind / parts / facts (perfiles en datos-sitio.js).
export function perfilar(rows) {
  const js = (v) => { try { return JSON.parse(v || "[]") || []; } catch { return []; } };
  const list = rows.map((x) => {
    const m = x.meta === undefined ? { kind: x.kind, parts: js(x.parts), facts: js(x.facts) } : parseMeta(x.meta), u = ubicar(x);
    return { id: x.id, slug: x.slug, title: x.title, ...u, partes: m.kind === "paquete" && Array.isArray(m.parts) ? m.parts : null, ev: eventDayOf(m.facts), c: priceCents(x.price), bk: Number(x.booking_enabled) === 1 ? 1 : 0, ft: Number(x.featured) === 1 ? 1 : 0 };
  });
  // Un paquete "tiene" los tipos de los servicios que trae: a quien ve el Pacote Clássico no se le ofrece otro city tour.
  const tipo = new Map(list.map((x) => [x.slug, x.tipo]));
  for (const x of list) x.tipos = (x.partes ? x.partes.map((s) => tipo.get(s)) : [x.tipo]).filter(Boolean);
  return list;
}
const livianos = (l) => (l.length && !l[0].tipos ? perfilar(l) : l);

// Señales de los datos, sin nada personal guardado: { pop: {id: 0..1}, par: {"a-b": veces} }. Se recalculan cada 6 horas.
// Toques: de cada sugerencia, cuántas veces se vio y se tocó. Con pocos datos casi no mueve nada; pesa más a medida que se junta.
// Primero se estima cada producto contra el promedio general y después cada pareja (de tal ficha a tal paseo) contra su producto.
// Devuelve puntos entre -3 y +3: { "id": general, "desde>id": en esa ficha }. Sin al menos 5 toques en total no opina.
export function aprender(filas) {
  let V = 0, T = 0; const prod = new Map();
  for (const f of filas) { V += f.vistas; T += Math.min(f.toques, f.vistas); const p = prod.get(f.hacia) || [0, 0]; p[0] += f.vistas; p[1] += Math.min(f.toques, f.vistas); prod.set(f.hacia, p); }
  if (T < 5 || !V) return {};
  const base = T / V, out = {}, pts = (r) => Math.round(Math.max(-3, Math.min(3, 2 * Math.log2(r / base))) * 100) / 100, est = {};
  for (const [id, [v, t]] of prod) { est[id] = (t + 100 * base) / (v + 100); out[id] = pts(est[id]); }
  for (const f of filas) out[f.desde + ">" + f.hacia] = pts((Math.min(f.toques, f.vistas) + 60 * est[f.hacia]) / (f.vistas + 60));
  return out;
}
export function calcular(reservas, vistas, toques = []) {
  const pts = {}, porTel = new Map(), par = {};
  const best = new Map(); // una persona que reservó tres veces lo mismo cuenta una sola vez
  for (const r of reservas) {
    const tel = String(r.phone || "").replace(/\D/g, "").slice(-9), k = tel + "|" + r.package_id;
    best.set(k, Math.max(best.get(k) || 0, r.status === "pagada" ? 10 : 3));
    if (tel.length >= 8 && r.status === "pagada") { if (!porTel.has(tel)) porTel.set(tel, new Set()); porTel.get(tel).add(r.package_id); }
  }
  for (const [k, n] of best) { const id = k.split("|")[1]; pts[id] = (pts[id] || 0) + n; }
  for (const v of vistas) pts[v.id] = (pts[v.id] || 0) + v.n * 0.05;
  const max = Math.max(1, ...Object.values(pts)), pop = {};
  for (const id of Object.keys(pts)) pop[id] = Math.round((Math.log1p(pts[id]) / Math.log1p(max)) * 100) / 100;
  for (const s of porTel.values()) {
    const l = [...s].sort((a, b) => a - b);
    if (l.length > 6) continue; // un número con tantos productos es del equipo o de prueba
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const k = l[i] + "-" + l[j]; par[k] = (par[k] || 0) + 1; }
  }
  return { pop, par, toque: aprender(toques) };
}
export const senales = (env, cards) => memoize("reco", 6 * 3600e3, async () => {
  const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results || []);
  const [res, vis, toq] = await Promise.all([
    q("SELECT package_id, phone, status FROM bookings WHERE COALESCE(parent_id,0)=0 AND status != 'cancelada' AND created_at >= date('now','-365 day') ORDER BY id DESC LIMIT 3000"),
    // Por rango de dirección: usa la clave de la tabla y no recorre las visitas del blog.
    q("SELECT path, SUM(n) n FROM page_views WHERE path >= '/paquetes/' AND path < '/paquetes0' AND day >= date('now','-30 day') GROUP BY path"),
    // Este mes y el anterior; solo la ficha y después de reservar (en la portada se toca más lo que ya se había mirado y confundiría).
    q("SELECT desde, hacia, SUM(vistas) vistas, SUM(toques) toques FROM reco_toques WHERE mes >= strftime('%Y-%m','now','start of month','-1 month') AND lugar IN ('f','d') GROUP BY desde, hacia").catch(() => []),
  ]);
  const id = new Map(cards.map((x) => [`/paquetes/${x.slug}/`, x.id]));
  return calcular(res, vis.filter((v) => id.has(v.path)).map((v) => ({ id: id.get(v.path), n: v.n })), toq);
}, (v) => v != null, true).catch(() => null);

// Ordena los candidatos para acompañar a p. list: perfiles (perfilar). S: señales (opcional). Devuelve hasta n perfiles, variados.
// turno: número que cambia cada 6 horas; una de cada tres veces el tercer lugar prueba otro paseo de la ciudad, para enterarse si gusta (null = no probar).
export function recomendar(p, list0, S = null, n = 8, turno = null) {
  const R = SITE.reco || {}, list = livianos(list0), mio = list.find((x) => x.id === p.id) || livianos([p])[0];
  const ya = new Set(mio.tipos), cerca = (R.cerca || {})[mio.zona] || [], pop = S?.pop || {}, pares = S?.par || {}, toque = S?.toque || {};
  const cand = [];
  for (const x of list) {
    if (x.id === mio.id || x.ev) continue;
    const par = pares[x.id < mio.id ? `${x.id}-${mio.id}` : `${mio.id}-${x.id}`] || 0;
    let s = x.zona === mio.zona ? 10 : cerca.includes(x.zona) ? 4 : -20;
    s += x.ajuste + ((R.clasicos || {})[x.tipo] || 0);
    if (x.tipos.some((k) => ya.has(k))) s -= 8;           // compite con lo que ya eligió
    if (x.tipo === "traslados") s -= 5;                   // útil, pero no es un paseo
    s += 2.5 * (pop[x.id] || 0);                          // lo que más se vende y se mira
    s += (5 * par) / (par + 2);                           // lo que otros clientes compraron junto con esto
    s += toque[mio.id + ">" + x.id] ?? toque[x.id] ?? 0;   // lo que más se toca cuando se sugiere acá (o en general)
    s += x.bk + x.ft * 0.5;
    if (mio.c > 0 && x.c > 0) s -= Math.min(1.5, Math.abs(Math.log2(x.c / mio.c)) * 0.25);
    cand.push({ x, t: x.tipos, s });
  }
  // Uno por vez: después de elegir un tango, los otros tangos bajan, así salen tres ideas distintas.
  const out = [], usados = new Map();
  while (cand.length && out.length < n) {
    let bi = 0, bs = -Infinity;
    cand.forEach((c, i) => { const v = c.s - c.t.reduce((a, k) => a + 6 * (usados.get(k) || 0), 0); if (v > bs || (v === bs && c.x.id < cand[bi].x.id)) { bs = v; bi = i; } });
    const [c] = cand.splice(bi, 1); out.push(c.x); c.t.forEach((k) => usados.set(k, (usados.get(k) || 0) + 1));
  }
  if (turno !== null && (turno + mio.id) % 3 === 0 && out.length > 3) {
    const otros = out.slice(3).filter((x) => x.zona === mio.zona && x.tipo !== "traslados" && !x.tipos.some((k) => ya.has(k)));
    if (otros.length) { const x = otros[Math.floor((turno + mio.id) / 3) % otros.length], i = out.indexOf(x); [out[2], out[i]] = [x, out[2]]; }
  }
  return out;
}

// "Para você": lista = lo último que miró el visitante, del más nuevo al más viejo: "p:slug" ficha, "c:categoria/sub" página de categoría,
// "q:texto" buscador, "b:slug" ya comprado. Devuelve hasta n productos: el último visto y otros del mismo tipo o ciudad. [] si no alcanza.
export function interes(lista, list0, S = null, n = 3) {
  const list = livianos(list0), R = SITE.reco || {}, find = (s) => list.find((x) => x.slug === s), plain = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const comprado = lista.filter((k) => k.startsWith("b:")).map((k) => find(k.slice(2))).filter(Boolean), yaTipos = new Set(comprado.map((x) => x.tipo).filter(Boolean));
  const puntos = new Map(), vistos = [], suma = (zona, tipo, w) => { const k = zona + "|" + tipo; puntos.set(k, (puntos.get(k) || 0) + w); };
  let w = 1;
  for (const k of lista) {
    const v = k.slice(2);
    if (k.startsWith("p:")) { const x = find(v); if (!x || x.ev || comprado.includes(x)) continue; const u = x; if (u.tipo && yaTipos.has(u.tipo)) continue; vistos.push(x); suma(u.zona, u.tipo, w); }
    else if (k.startsWith("c:")) { const [category, subcategory = ""] = v.split("/"), u = ubicar({ category, subcategory, title: "" }); if (u.tipo && yaTipos.has(u.tipo)) continue; if (!list.some((x) => x.zona === u.zona)) continue; suma(u.zona, u.tipo, w); }
    else if (k.startsWith("q:")) { const t = plain(v); for (const x of list) if (t.length > 2 && plain(x.title).includes(t)) { const u = x; if (!yaTipos.has(u.tipo)) { suma(u.zona, u.tipo, w); break; } } }
    else continue;
    w *= 0.75; // lo más reciente pesa más
  }
  if (!puntos.size) return comprado.length ? recomendar(comprado[0], list.filter((x) => !yaTipos.has(x.tipo) && !comprado.includes(x)), S, n) : [];
  const [zona, tipo] = [...puntos].sort((a, b) => b[1] - a[1])[0][0].split("|");
  const val = (x) => { const u = x, wv = puntos.get(u.zona + "|" + u.tipo) || 0; return (u.zona === zona ? 6 : -10) + (tipo && u.tipo === tipo ? 8 : 0) + 2 * wv + ((R.clasicos || {})[u.tipo] || 0) * 0.5 + 2.5 * ((S?.pop || {})[x.id] || 0) - (u.tipo === "traslados" && tipo !== "traslados" ? 5 : 0) + u.ajuste; };
  const ultimo = vistos.find((x) => { const u = x; return u.zona === zona && u.tipo === tipo; });
  const otros = list.filter((x) => x !== ultimo && !comprado.includes(x) && !x.ev && !yaTipos.has(x.tipo || "-")).map((x) => [val(x), x]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0] || a[1].id - b[1].id).map((r) => r[1]);
  // El último lugar es para algo que lo completa: quien mira tango también necesita un city tour.
  const out = [ultimo, ...otros].filter(Boolean).slice(0, n - 1);
  if (out.length) out.push(...recomendar(out[0], list.filter((x) => !out.includes(x) && !comprado.includes(x) && !yaTipos.has(x.tipo || "-")), S, 1).filter((x) => x.id !== out[0].id));
  return out.length === n ? out : [];
}
