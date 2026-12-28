// Recomendaciones de paseos ("Complete sua viagem" y lo que se ofrece después de reservar).
// La idea: ofrecer lo que COMPLETA el viaje (misma ciudad, otro tipo de paseo), no lo que compite ni lo que está a 1.300 km.
// Cada candidato suma puntos por: ciudad, tipo, cuánto se vende y se mira (30 días), qué compraron juntos otros clientes y precio parecido.
// Lo propio de la agencia (ciudades cercanas, clásicos) está en SITE.reco (lib/site.js). Todo lo demás se aprende solo de los datos.
import { SITE } from "./site.js";
import { memoize } from "./edge.js";
import { kindOf, partsOf, priceCents } from "./ficha.js";
import { eventDay } from "./vitrine.js";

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

// Señales de los datos, sin nada personal guardado: { pop: {id: 0..1}, par: {"a-b": veces} }. Se recalculan cada 6 horas.
export function calcular(reservas, vistas) {
  const pts = {}, porTel = new Map(), par = {};
  const best = new Map(); // una persona que reservó tres veces lo mismo cuenta una sola vez
  for (const r of reservas) {
    const tel = String(r.phone || "").replace(/\D/g, "").slice(-9), k = tel + "|" + r.package_id;
    best.set(k, Math.max(best.get(k) || 0, r.status === "pagada" ? 10 : 3));
    if (tel.length >= 8) { if (!porTel.has(tel)) porTel.set(tel, new Set()); porTel.get(tel).add(r.package_id); }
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
  return { pop, par };
}
export const senales = (env, cards) => memoize("reco", 6 * 3600e3, async () => {
  const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results || []);
  const [res, vis] = await Promise.all([
    q("SELECT package_id, phone, status FROM bookings WHERE COALESCE(parent_id,0)=0 AND created_at >= date('now','-365 day') ORDER BY id DESC LIMIT 3000"),
    // Por rango de dirección: usa la clave de la tabla y no recorre las visitas del blog.
    q("SELECT path, SUM(n) n FROM page_views WHERE path >= '/paquetes/' AND path < '/paquetes0' AND day >= date('now','-30 day') GROUP BY path"),
  ]);
  const id = new Map(cards.map((x) => [`/paquetes/${x.slug}/`, x.id]));
  return calcular(res, vis.filter((v) => id.has(v.path)).map((v) => ({ id: id.get(v.path), n: v.n })));
}, (v) => v != null, true).catch(() => null);

// Ordena los candidatos para acompañar a p. S: señales (opcional). Devuelve hasta n, variados.
export function recomendar(p, list, S = null, n = 12) {
  const R = SITE.reco || {}, bySlug = new Map(list.map((x) => [x.slug, x]));
  // Un paquete "tiene" los tipos de los servicios que trae: a quien ve el Pacote Clássico no se le ofrece otro city tour.
  const tipos = (x) => { const own = kindOf(x) === "paquete" ? partsOf(x).map((s) => bySlug.get(s)).filter(Boolean).map((y) => ubicar(y).tipo) : [ubicar(x).tipo]; return own.filter(Boolean); };
  const mio = ubicar(p), ya = new Set(tipos(p)), base = priceCents(p.price);
  const cerca = (R.cerca || {})[mio.zona] || [];
  const cand = list.filter((x) => x.id !== p.id && !eventDay(x)).map((x) => {
    const u = ubicar(x), t = tipos(x), precio = priceCents(x.price), par = (S?.par || {})[x.id < p.id ? `${x.id}-${p.id}` : `${p.id}-${x.id}`] || 0;
    let s = u.zona === mio.zona ? 10 : cerca.includes(u.zona) ? 4 : -20;
    s += u.ajuste + ((R.clasicos || {})[u.tipo] || 0);
    if (t.some((k) => ya.has(k))) s -= 8;                 // compite con lo que ya eligió
    if (u.tipo === "traslados") s -= 5;                   // útil, pero no es un paseo
    s += 2.5 * ((S?.pop || {})[x.id] || 0);               // lo que más se vende y se mira
    s += (5 * par) / (par + 2);                           // lo que otros clientes compraron junto con esto
    s += (Number(x.booking_enabled) === 1 ? 1 : 0) + (Number(x.featured) === 1 ? 0.5 : 0);
    if (base > 0 && precio > 0) s -= Math.min(1.5, Math.abs(Math.log2(precio / base)) * 0.25);
    return { x, t, s };
  });
  // Uno por vez: después de elegir un tango, los otros tangos bajan, así salen tres ideas distintas.
  const out = [], usados = new Map();
  while (cand.length && out.length < n) {
    let bi = 0, bs = -Infinity;
    cand.forEach((c, i) => { const v = c.s - c.t.reduce((a, k) => a + 6 * (usados.get(k) || 0), 0); if (v > bs || (v === bs && c.x.id < cand[bi].x.id)) { bs = v; bi = i; } });
    const [c] = cand.splice(bi, 1); out.push(c.x); c.t.forEach((k) => usados.set(k, (usados.get(k) || 0) + 1));
  }
  return out;
}
