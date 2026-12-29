// Une el blog con lo que se vende: de qué lugar y tema es una nota, qué paseos mostrar al final y qué notas enlazar desde una ficha.
// Antes todas las notas terminaban con los mismos 3 destacados de Buenos Aires, también las de Mendoza o Bariloche.
import { SITE } from "./site.js";

export const llano = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/-/g, " ");

// Lugar (la clave es la categoría del panel). El orden no importa: una nota puede hablar de dos.
const LUGARES = [
  ["bariloche", /bariloche|sete lagos|siete lagos|circuito chico/], ["mendoza", /mendoza/], ["ushuaia", /ushuaia|fim do mundo|fin del mundo/],
  ["el-calafate", /calafate|perito moreno|torres del paine/], ["el-chalten", /chalten/], ["chile-santiago", /santiago|valparaiso|vina del mar|cajon del maipo/],
  ["rio-de-janeiro", /rio de janeiro/], ["montevideu", /montevide|punta del este/], ["colonia-del-sacramento", /colonia del/],
  ["puerto-iguazu", /iguacu|iguazu|cataratas/], ["foz-do-iguacu", /iguacu|cataratas/],
];
// Tema dentro de Buenos Aires (la clave es la subcategoría del panel, o "traslados").
const VINO = /vinicola|vinho|malbec|bodega|wine|vina concha/;
const TEMAS = [
  ["shows-de-tango", /tango|milonga|piazzolla|gardel/], ["tigre-e-delta", /\btigre\b|\bdelta\b/], ["boca-juniors-river-plate", /futebol|futbol|bombonera|monumental|boca juniors|boca river|river plate|estadio|maradona/],
  ["traslados", /aeroporto|aeropuerto|ezeiza|aeroparque/],
  ["city-tour", /city tour|roteiro|primeira vez|obelisco|casa rosada|plaza de mayo|caminito|la boca|recoleta|palermo|san telmo|o que fazer|bairro/],
];
export function temaDe(texto) {
  const t = llano(texto), z = LUGARES.filter(([, re]) => re.test(t)).map((r) => r[0]);
  return { z, k: VINO.test(t) ? "vinos" : (TEMAS.find(([, re]) => re.test(t)) || [""])[0], ba: /buenos aires/.test(t) };
}

const GEN = new Set("passeio passeios desde saida saindo com sem para dia day tour full regular privativo buenos aires show tango pacote paseo uma dos das del los las por que como city almoco janeiro rio santiago visita calafate bariloche mendoza ushuaia montevideu montevideo iguacu iguazu foz".split(" "));
const palabras = (s) => [...new Set(llano(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !GEN.has(w)).map((w) => w.replace(/s$/, "")))];
// Colonia y Montevidéu se recomiendan como excursiones desde Buenos Aires, pero para una nota son su propio lugar.
const lugarDe = (x) => ((SITE.reco?.excursiones || {})[x.tipo] ? x.tipo : x.zona);

const FIESTA = /\b(reveillon|natal|navidad)\b/;
// Paseos para el final de una nota. list: perfiles (recomendar.js); S: señales. Primero los del lugar y tema de la nota; si compara dos ciudades, de las dos.
export function paraNota(p, list, S = null, hoy = "", n = 3) {
  const R = SITE.reco || {}, m = temaDe(`${p.slug} ${p.title}`), pw = palabras(`${p.slug} ${p.title}`), fiesta = pw.some((w) => FIESTA.test(w));
  const cerca = m.z.flatMap((z) => (R.cerca || {})[z] || []), cand = [];
  for (const x of list) {
    const lugar = lugarDe(x), comun = palabras(x.slug).filter((w) => pw.includes(w)).length;
    if ((x.ev || FIESTA.test(llano(x.slug))) && !(fiesta && comun && (!x.ev || x.ev >= hoy))) continue; // fiestas: solo en su nota y antes de que pasen
    let s = m.z.length ? (m.z.includes(lugar) ? 20 : cerca.includes(lugar) ? 8 : lugar === "buenos-aires" ? 4 : -20) : lugar === "buenos-aires" ? 20 : R.excursiones?.[lugar] ? 12 : -20;
    s += 4 * Math.min(comun, 3) + (x.ev ? 15 : 0);
    if (lugar === "buenos-aires" && m.k && x.tipos.includes(m.k)) s += 8;
    if (m.k === "vinos" && (x.tipos.includes("vinos") || VINO.test(llano(x.slug)))) s += 9;
    if (!x.bk) s -= 5; // sin reserva por la web
    if ((R.primeros || []).includes(x.slug)) s += 3;
    if (x.tipo === "traslados" && m.k !== "traslados") s -= 8;
    s += ((R.clasicos || {})[x.tipo] || 0) + 2.5 * (S?.pop?.[x.id] || 0) + x.ft * 0.5;
    cand.push({ x, lugar, s });
  }
  const out = [], vez = new Map();
  const doble = m.z.length && m.ba && !m.z.every((z) => (R.excursiones || {})[z]); // "Buenos Aires ou Mendoza": dos de allá y uno de acá
  while (cand.length && out.length < n) {
    const pool = doble && out.length === n - 1 && !out.some((x) => lugarDe(x) === "buenos-aires") ? cand.filter((c) => c.lugar === "buenos-aires") : cand;
    const l = pool.length ? pool : cand; let b = l[0], bs = -Infinity;
    for (const c of l) { const v = c.s - 3 * (vez.get(c.lugar + c.x.tipo) || 0); if (v > bs) { bs = v; b = c; } }
    cand.splice(cand.indexOf(b), 1); out.push(b.x); vez.set(b.lugar + b.x.tipo, (vez.get(b.lugar + b.x.tipo) || 0) + 1);
  }
  return out;
}

// Notas para enlazar desde una ficha. x: perfil del producto; index: postIndex (con z = lugares y k = tema de cada nota).
export function notasPara(x, index, n = 3) {
  const lugar = lugarDe(x), pw = palabras(`${x.slug} ${x.title}`), peso = new Map(pw.map((w) => [w, 0]));
  for (const a of index) for (const w of pw) if (a.w.includes(w)) peso.set(w, peso.get(w) + 1);
  return index.map((a) => {
    let s = lugar === "buenos-aires" ? (a.z.length ? -9 : x.tipos.includes(a.k) ? 4 : 0) : a.z.includes(lugar) ? 6 : -9;
    for (const w of pw) if (a.w.includes(w)) s += Math.max(1, 5 - Math.log2(peso.get(w)));
    return [s, a];
  }).filter(([s]) => s >= 4).sort((a, b) => b[0] - a[0] || b[1].id - a[1].id).slice(0, n).map((r) => r[1]);
}
