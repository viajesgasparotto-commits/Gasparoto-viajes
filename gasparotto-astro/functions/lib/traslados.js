// Traslados: tienen su propia página (/traslados/, en el menú) y no se mezclan con los paseos en los listados.
// Cada producto sigue siendo uno más del panel, con su dirección y su reserva. Acá se decide cuáles son y cómo se muestran.
import { esc } from "./html.js";
import { optionsOf, parseMeta, qtyTable } from "./ficha.js";
import { pick } from "./i18n.js";

// Subcategoría o categoría "traslados", o un nombre que empieza con "Transfer" / "Traslado". Un paquete que incluye traslados no cuenta.
const NOMBRE = /^\s*(transfer|trasla)/i;
export const esTraslado = (p) => parseMeta(p.meta).kind !== "paquete" && (NOMBRE.test(p.title || "") || p.subcategory === "traslados" || p.category === "traslados");
// Listados de paseos: sin los traslados. Si no queda nada (una categoría solo de traslados), se muestran.
export const sinTraslados = (list) => { const r = list.filter((x) => !esTraslado(x)); return r.length ? r : list; };
export const TRASLADOS_SQL = "SELECT * FROM packages WHERE published=1 AND (subcategory='traslados' OR category='traslados' OR title LIKE 'Transfer%' OR title LIKE 'Trasla%') ORDER BY featured DESC, id";

const T = (lang) => pick(lang,
  { res: "Reservar", per: "por pessoa", tot: "preço total", shared: "Compartilhado", priv: "Privativo", ppl: (a, b) => (a === b ? (a === 1 ? "1 pessoa" : `${a} pessoas`) : `${a} a ${b} pessoas`), ask: "Consultar preço", need: "Vai precisar de transfer do aeroporto?", see: "Ver transfers", to: "Ir para" },
  { res: "Reservar", per: "por persona", tot: "precio total", shared: "Compartido", priv: "Privado", ppl: (a, b) => (a === b ? (a === 1 ? "1 persona" : `${a} personas`) : `${a} a ${b} personas`), ask: "Consultar precio", need: "¿Vas a necesitar traslado del aeropuerto?", see: "Ver traslados", to: "Ir a" },
  { res: "Book", per: "per person", tot: "total price", shared: "Shared", priv: "Private", ppl: (a, b) => (a === b ? (a === 1 ? "1 person" : `${a} people`) : `${a} to ${b} people`), ask: "Ask for the price", need: "Need an airport transfer?", see: "See transfers", to: "Go to" });

// Renglones de precio: [texto, precio, aclaración]. Con tabla por cantidad se juntan los tramos iguales ("1 a 4 pessoas: R$ 145, preço total").
export function tramos(p, lang) {
  const t = T(lang), opts = optionsOf(p);
  const deTabla = (tab, pre = "") => {
    const out = [];
    for (const [n, v] of [...tab].sort((a, b) => a[0] - b[0])) { const u = out[out.length - 1]; if (u && u.c === v.cents && u.b === n - 1) u.b = n; else out.push({ a: n, b: n, c: v.cents, txt: v.txt }); }
    return out.map((u) => [`${pre}${pre ? ", " : ""}${t.ppl(u.a, u.b)}`, u.txt, t.tot]);
  };
  if (!opts.length) { const tab = qtyTable(p); return tab ? deTabla(tab) : p.price ? [["", p.price, t.per]] : [["", t.ask, ""]]; }
  return opts.flatMap((o) => {
    // El nombre de la opción está en portugués en el panel: las dos de siempre se dicen en el idioma de la página.
    const name = /regular|compart/i.test(o.name) ? t.shared : /privativ|privad/i.test(o.name) ? t.priv : o.name, own = (parseMeta(p.meta).qty || []).some((r) => r && r[2] === o.name);
    return own ? deTabla(qtyTable(p, o.name), name) : [[name, o.price, /total d[eo]|privativ|privad/i.test(o.name) ? t.tot : t.per]];
  });
}

// Bloque de /traslados/: por ciudad (Buenos Aires primero), una fila por trayecto con sus precios y el botón de reserva.
export function trasladosBody(list, cats, lang) {
  const t = T(lang), ciudades = new Map();
  for (const p of list) { if (!ciudades.has(p.category)) ciudades.set(p.category, []); ciudades.get(p.category).push(p); }
  const orden = [...ciudades].sort((a, b) => (b[0] === "buenos-aires") - (a[0] === "buenos-aires"));
  if (!orden.length) return "";
  const nombre = (slug) => (cats.find((c) => c.kind === "packages" && c.slug === slug) || {}).label || slug;
  const fila = (p, i) => `<li class="grid items-center gap-x-8 gap-y-5 border-t border-ink/15 py-8 sm:grid-cols-[9rem_1fr] lg:grid-cols-[13rem_1fr_19rem]">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.image_alt || p.title)}" ${i ? 'loading="lazy" ' : ""}decoding="async" width="416" height="312" class="block aspect-[4/3] w-full rounded-lg object-cover">` : "<span></span>"}
<div><h3 class="m-0 font-display text-[1.375rem] font-semibold leading-tight text-ink"><a href="/paquetes/${esc(p.slug)}/" class="no-underline hover:underline">${esc(p.title)}</a></h3>${p.excerpt ? `<p class="m-0 mt-2.5 max-w-xl leading-relaxed text-mute">${esc(p.excerpt)}</p>` : ""}</div>
<div class="sm:col-start-2 lg:col-start-auto"><ul class="m-0 grid list-none gap-2.5 p-0">${tramos(p, lang).map(([k, v, u]) => `<li class="flex items-baseline justify-between gap-4"><span class="text-[0.95rem] text-ink">${esc(k)}</span><span class="text-right"><b class="whitespace-nowrap font-display text-xl font-semibold text-primary">${esc(v)}</b>${u ? `<small class="block text-xs text-mute">${esc(u)}</small>` : ""}</span></li>`).join("")}</ul><a href="/paquetes/${esc(p.slug)}/#pedir" data-track="traslado-reservar" aria-label="${esc(`${t.res}: ${p.title}`)}" class="tw-btn tw-btn--primary mt-5 min-h-12 w-full"><span>${esc(t.res)}</span></a></div></li>`;
  let n = 0;
  const chips = orden.length > 1 ? `<nav aria-label="${esc(t.to)}" class="mb-12 flex flex-wrap gap-2.5">${orden.map(([s]) => `<a href="#${esc(s)}" class="inline-flex min-h-11 items-center rounded-full border border-ink/20 px-5 font-semibold text-ink no-underline hover:border-ink">${esc(nombre(s))}</a>`).join("")}</nav>` : "";
  return `<section id="reservar" class="tw tw-section bg-white"><div class="tw-wrap">${chips}${orden.map(([s, l], i) => `<div id="${esc(s)}" class="scroll-mt-28${i ? " mt-16" : ""}"><h2 class="m-0 mb-6 font-display text-h3 font-semibold text-ink">${esc(nombre(s))}</h2><ul class="m-0 list-none border-b border-ink/15 p-0">${l.map((p) => fila(p, n++)).join("")}</ul></div>`).join("")}</div></section>`;
}

// Aviso debajo de los listados de paseos, para que nadie piense que no hay traslados.
export const avisoTraslados = (lang) => { const t = T(lang); return `<aside class="mt-14 flex flex-wrap items-center justify-between gap-5 rounded-xl bg-mist p-6"><p class="m-0 font-display text-xl font-semibold text-ink">${esc(t.need)}</p><a href="/traslados/" data-track="aviso-traslados" class="tw-btn tw-btn--line"><span>${esc(t.see)}</span></a></aside>`; };

// Después de reservar un paseo: el traslado de esa ciudad. list: perfiles (recomendar.js). null si no hay, si ya lo incluye o si lo reservado es un traslado.
export function trasladoPara(p, list) {
  const mio = list.find((x) => x.id === p.id);
  if (!mio || mio.tipos.includes("traslados")) return null;
  const l = list.filter((x) => x.tipo === "traslados" && !x.partes && x.zona === mio.zona && x.bk && x.c > 0);
  return l.length ? { zona: mio.zona, price: `R$ ${(Math.min(...l.map((x) => x.c)) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}` } : null;
}
export const trasladoLi = (x, lang) => { const t = T(lang); return `<li><a href="/traslados/#${esc(x.zona)}" data-track="traslado-despues-de-reservar"><span><b>${esc(t.need)}</b><small>${esc(pick(lang, "a partir de", "desde", "from"))} ${esc(x.price)}</small></span><em>${esc(t.see)}</em></a></li>`; };
