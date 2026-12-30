// Vitrina de los shows de tango: tarjetas compactas que muestran, casa por casa, lo que cambia entre una opción y otra
// ("somente show" / "com jantar", bebidas, traslado y precio), con filtros. Todo sale de lo cargado en el panel (opciones, qué incluye y datos).
import { asset } from "./assets.js";
import { esc, discountPct, unitLabel } from "./html.js";
import { optionsOf, parseMeta, priceCents } from "./ficha.js";
import { todayBA } from "./booking.js";
import { pick } from "./i18n.js";

// Producto de un solo día (dato "Data exclusiva: 31/12/2026" en el panel) → "2026-12-31"; "" si se vende todo el año.
export const eventDay = (p) => eventDayOf(parseMeta(p.meta).facts);
export const eventDayOf = (facts) => {
  const f = (facts || []).find((r) => /^(data exclusiva|fecha exclusiva|data do evento|fecha del evento)$/i.test(String(r[0]).trim()));
  const m = f && String(f[1]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
};
// Un evento que ya pasó deja de aparecer en los listados, sin que haya que despublicarlo.
export const notPast = (p) => { const d = eventDay(p); return !d || d >= todayBA(); };

const ONLY = /\b(somente|só|so|solo|sólo|apenas)\s+(o\s+|el\s+)?show\b/i;
const DINNER = /\b(jantar|cena|ceia)\b/i, FREE = /(bebidas?|vinho|cerveja|refrigerantes?)[^.;:]*(à vontade|liberad[ao]s?|libres?)/i;
// "Sem jantar, bebidas ou traslado" / "Não inclui jantar": lo que sigue a la negación, hasta el punto, no cuenta como incluido.
const positive = (s) => s.replace(/\b(sem|sin|não inclui|no incluye)\b[^.;]*/gi, " ");
function read(name, text) {
  const s = positive(`${name}. ${text}`), only = ONLY.test(name), dinner = !only && DINNER.test(s);
  const back = /traslados? de (retorno|regreso|volta)\b/i.test(s) && !/ida e volta|ida y vuelta/i.test(s);
  return {
    dinner,
    drinks: only ? "" : FREE.test(s) ? (/(à vontade|libres?) (no|durante o|en la|durante la) (jantar|cena)/i.test(s) ? "meal" : "free") : /\b(vinho|cerveja|bebidas?|refrigerante)\b/i.test(s) ? "some" : "",
    transfer: only || !/\btraslados?\b/i.test(s) ? "" : back ? "back" : /regi[ãó]o? ?n? central|zona c[eé]ntrica/i.test(s) ? "center"
      : /[aá]reas? atendidas?|regi[õo]es atendidas|zonas? (atendidas|cubiertas)/i.test(s) ? "zone" // "Traslado conforme áreas atendidas": no se promete para cualquier hotel
      : /ida e volta|ida y vuelta/i.test(s) ? "round" : "yes",
  };
}
// Las formas de ir a ese show: una por opción cargada; sin opciones, el producto mismo con su lista de "qué incluye".
export function variantsOf(p) {
  const opts = optionsOf(p);
  if (opts.length) return opts.map((o) => ({ ...read(o.name, o.note), price: o.price, old: o.old, cents: o.cents }));
  const inc = String(p.details || "").trim().replace(/\s*\n+\s*/g, "; "); // "Qué incluye": un ítem por renglón
  return [{ ...read(p.title, inc || String(p.excerpt || "")), price: p.price, old: p.price_old || "", cents: priceCents(p.price) }];
}

const TXT = {
  pt: { only: "Somente show", dinner: "Com jantar", from: "a partir de ", ask: "Consultar", see: "Ver e reservar", best: "Melhor preço", all: "Todos", transfer: "Com traslado", upTo: (n) => `Até ${n}`, label: "Filtrar os shows", none: "Nenhum show com essa combinação. Tire um filtro para ver mais.",
    one: "1 show", many: "{n} shows", d: { free: "Bebidas à vontade", meal: "Bebidas à vontade no jantar", some: "Bebida incluída" }, t: { round: "Traslado ida e volta", yes: "Traslado", zone: "Traslado (consulte as áreas)", center: "Traslado (região central)", back: "Traslado de volta" }, plain: "Ingresso, sem jantar", noT: "Sem traslado",
    ev: "Noite de Réveillon", evP: "Ceia com tango no dia 31 de dezembro.", evL: (n, m) => `Réveillon 31/12: ${n} ${n === 1 ? "ceia" : "ceias"} com tango, a partir de ${m}` },
  es: { only: "Solo show", dinner: "Con cena", from: "desde ", ask: "Consultar", see: "Ver y reservar", best: "Mejor precio", all: "Todos", transfer: "Con traslado", upTo: (n) => `Hasta ${n}`, label: "Filtrar los shows", none: "Ningún show con esa combinación. Sacá un filtro para ver más.",
    one: "1 show", many: "{n} shows", d: { free: "Bebidas libres", meal: "Bebidas libres en la cena", some: "Bebida incluida" }, t: { round: "Traslado ida y vuelta", yes: "Traslado", zone: "Traslado (consultá las zonas)", center: "Traslado (zona céntrica)", back: "Traslado de regreso" }, plain: "Entrada, sin cena", noT: "Sin traslado",
    ev: "Noche de Año Nuevo", evP: "Cena con tango el 31 de diciembre.", evL: (n, m) => `Año Nuevo 31/12: ${n} ${n === 1 ? "cena" : "cenas"} con tango, desde ${m}` },
  en: { only: "Show only", dinner: "With dinner", from: "from ", ask: "Ask us", see: "See and book", best: "Best price", all: "All", transfer: "With transfer", upTo: (n) => `Up to ${n}`, label: "Filter the shows", none: "No show matches. Remove a filter to see more.",
    one: "1 show", many: "{n} shows", d: { free: "Unlimited drinks", meal: "Unlimited drinks with dinner", some: "Drink included" }, t: { round: "Round-trip transfer", yes: "Transfer", zone: "Transfer (check areas)", center: "Transfer (central area)", back: "Return transfer" }, plain: "Ticket, no dinner", noT: "No transfer",
    ev: "New Year's Eve", evP: "Dinner and tango on December 31.", evL: (n, m) => `New Year's Eve: ${n} tango ${n === 1 ? "dinner" : "dinners"}, from ${m}` },
};
const CHEAP = 30000; // tope del filtro de precio, en centavos de real
const cheapest = (v) => v.reduce((a, b) => (a && a.cents && (!b.cents || a.cents <= b.cents) ? a : b), null);

function tile(v, list, K, unit, solo) {
  const li = (s, ok = true) => `<li class="flex gap-1.5"><span aria-hidden="true" class="${ok ? "text-ok" : "text-mute"}">${ok ? "✓" : "–"}</span><span>${esc(s)}</span></li>`;
  const feats = v.dinner ? [v.drinks && li(K.d[v.drinks]), li(v.transfer ? K.t[v.transfer] : K.noT, !!v.transfer)] : [li(K.plain), v.transfer && li(K.t[v.transfer])];
  // Con una sola opción, precio y detalles van lado a lado: la tarjeta queda más baja.
  return `<div class="${solo ? "grid grid-cols-2 items-center gap-x-4" : "flex flex-col gap-1"} min-w-0 rounded-lg bg-mist px-3 py-2.5"><div class="grid gap-1"><p class="m-0 text-sm font-semibold text-ink">${esc(v.dinner ? K.dinner : K.only)}</p><p class="m-0 text-sm leading-tight text-mute">${list.length > 1 ? esc(K.from) : ""}${v.old && list.length < 2 ? `<s>${esc(v.old)}</s> ` : ""}<strong class="block whitespace-nowrap font-display text-[1.375rem] font-semibold leading-tight text-primary">${esc(v.price || K.ask)}</strong>${unit ? `<span>${esc(unit)}</span>` : ""}</p></div><ul class="m-0 grid list-none gap-0.5 p-0 text-[0.8125rem] leading-snug text-ink/80">${feats.filter(Boolean).join("")}</ul></div>`;
}

// p = producto con el texto del idioma; raw = el mismo en portugués (de ahí se leen opciones y qué incluye).
function showCard(p, raw, L, K) {
  const vs = variantsOf(raw), groups = [vs.filter((v) => !v.dinner), vs.filter((v) => v.dinner)].filter((g) => g.length);
  const zone = L.lang && !/^pt/i.test(L.lang) ? "" : ((f) => (f ? String(f[1]).replace(/,?\s*Buenos Aires\s*$/i, "") : ""))((parseMeta(raw.meta).facts || []).find((r) => /^regi/i.test(r[0])) || (parseMeta(raw.meta).facts || []).find((r) => /^(locali|endere)/i.test(r[0])));
  const pct = discountPct(p.price_old, p.price), best = parseMeta(raw.meta).best;
  const own = unitLabel(raw, L), unit = own === L.perPerson ? "" : own;
  const tags = `${best ? `<span class="rounded-full bg-ok px-2 py-1 text-[0.75rem] font-bold leading-none text-white">★ ${esc(K.best)}</span>` : ""}${pct ? `<span class="rounded-full bg-accent px-2 py-1 text-[0.75rem] font-bold leading-none text-white">-${pct}%</span>` : ""}`;
  return `<article data-v="${esc(JSON.stringify(vs.map((v) => [v.cents, v.dinner ? 1 : 0, v.transfer ? 1 : 0])))}" class="group relative grid grid-cols-[6.5rem_1fr] content-start gap-x-4 gap-y-3 rounded-xl border border-ink/15 bg-white p-3 transition hover:border-primary/60 hover:shadow-soft sm:grid-cols-[9rem_1fr] sm:p-4 [&[hidden]]:hidden">${p.image ? `<img loading="lazy" decoding="async" width="480" height="480" sizes="(max-width: 640px) 104px, 144px" src="${esc(p.image)}" alt="${esc(p.image_alt || p.title)}" class="block aspect-square w-full rounded-lg object-cover">` : `<span class="block aspect-square w-full rounded-lg bg-mist"></span>`}<div class="flex min-w-0 flex-col gap-1.5">${tags ? `<p class="m-0 flex flex-wrap gap-1.5">${tags}</p>` : ""}<h3 class="m-0 font-display text-[1.1875rem] font-semibold leading-tight text-ink"><a href="/paquetes/${esc(p.slug)}/" class="tw-card-title no-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary"><span>${esc(p.title)}</span></a></h3>${zone ? `<p class="m-0 text-sm text-mute">${esc(zone)}</p>` : ""}<p class="m-0 mt-auto text-[0.9375rem] font-semibold text-primary" aria-hidden="true">${esc(K.see)} →</p></div><div class="col-span-2 grid gap-2 ${groups.length > 1 ? "grid-cols-2" : ""}">${groups.map((g) => tile(cheapest(g), g, K, unit, groups.length < 2)).join("")}</div></article>`;
}

const PER = ["Preços por pessoa.", "Precios por persona.", "Prices per person."];
const GRID = "grid gap-4 md:grid-cols-2 lg:gap-6";
// Vitrina completa: filtros, casas de todo el año y, aparte, los eventos de fecha única (Réveillon).
export function vitrine(list, rawById, L) {
  const K = TXT[pick(L.lang, "pt", "es", "en")], raw = (p) => rawById.get(p.id) || p;
  const events = list.filter((p) => eventDay(raw(p))), shows = list.filter((p) => !eventDay(raw(p)));
  const card = (p) => showCard(p, raw(p), L, K);
  const evMin = events.map((p) => ({ c: priceCents(raw(p).price), t: raw(p).price })).filter((x) => x.c).sort((a, b) => a.c - b.c)[0];
  const teaser = events.length && evMin ? `<p class="m-0 mb-4"><a href="#reveillon" class="tw-link font-semibold text-accent">${esc(K.evL(events.length, evMin.t))} ↓</a></p>` : "";
  const chip = (k, t) => `<button type="button" data-f="${k}" aria-pressed="false" class="tw-chip">${esc(t)}</button>`;
  const bar = shows.length > 3 ? `<div data-vitrine hidden class="mb-4"><div role="group" aria-label="${esc(K.label)}" class="tw-chips">${chip("only", K.only)}${chip("dinner", K.dinner)}${chip("transfer", K.transfer)}${chip("cheap", K.upTo(`R$ ${CHEAP / 100}`))}</div><p data-n data-one="${esc(K.one)}" data-many="${esc(K.many)}" data-none="${esc(K.none)}" data-max="${CHEAP}" role="status" class="m-0 mt-3 text-sm font-semibold text-mute"></p></div><script src="${asset("vitrine.js")}" defer></script>` : "";
  const ev = events.length ? `<section id="reveillon" class="mt-16 scroll-mt-24"><h2 class="m-0 font-display text-h3 font-semibold text-ink">${esc(K.ev)}</h2><p class="m-0 mb-6 mt-2 text-mute">${esc(K.evP)}</p><div class="${GRID}">${events.map(card).join("")}</div></section>` : "";
  return `${teaser}${bar}<div class="mb-4 flex items-center justify-between gap-4"><p class="m-0 text-sm text-mute">${esc(pick(L.lang, ...PER))}</p><span data-fx-slot></span></div><h2 class="sr-only">${esc(pick(L.lang, "Opções", "Opciones", "Options"))}</h2><div class="${GRID}">${shows.map(card).join("")}</div>${ev}`;
}
