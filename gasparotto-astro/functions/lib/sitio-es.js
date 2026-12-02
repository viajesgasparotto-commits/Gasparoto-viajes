// Sitio en español (/es/) y selector de idioma (banderita). El portugués sigue siendo el idioma principal (raíz, URLs de siempre).
// En /es/ se sirven las mismas páginas que en portugués, armadas con los textos en español:
//  - páginas fijas y listados (portada, paseos, paquetes, servicios, categorías, clientes, nosotros, contacto, reservas, traslados);
//  - fichas y notas que tienen traducción publicada (panel → Traducciones).
// Las tarjetas de paquetes usan la traducción si existe (título, resumen, precio) y llevan a la ficha en español;
// si una ficha todavía no está traducida, la tarjeta lleva a la versión portuguesa.
import { memoize } from "./edge.js";
import { SITE } from "./site.js";
import { CLIENTES_PATH } from "./clientes.js";
import { PT, ES, EN } from "./i18n.js";

// ¿Esta ruta (portuguesa, sin /es/) existe en español aunque no tenga traducción propia?
export function esFixedPage(path) {
  return path === "/" || path === "/paquetes/" || path === "/servicios/" || path === CLIENTES_PATH
    || Object.prototype.hasOwnProperty.call(SITE.pages, path)
    || SITE.listings.some((l) => l.listing === path)
    || /^\/paquetes\/categoria\/[^/]+\/$/.test(path);
}

// Traducciones publicadas (se guardan 60 s): slugs portugués ↔ idioma y los textos de las fichas en español.
export function translationMap(env) {
  if (!env.DB) return Promise.resolve(emptyMap());
  return memoize("i18n-map", 60e3, async () => {
    const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results || []).catch(() => []);
    const [pk, po] = await Promise.all([
      q("SELECT p.id, p.slug AS pt, t.slug AS tslug, t.lang, t.data FROM translations t JOIN packages p ON p.id=t.ref_id WHERE t.kind='packages' AND t.status='publicada' AND p.published=1"),
      q("SELECT p.slug AS pt, t.slug AS tslug, t.lang FROM translations t JOIN posts p ON p.id=t.ref_id WHERE t.kind='posts' AND t.status='publicada' AND p.published=1"),
    ]);
    const m = emptyMap();
    for (const r of pk) {
      if (r.lang !== ES) continue;
      let data = {}; try { data = JSON.parse(r.data || "{}") || {}; } catch { /* traducción sin datos */ }
      m.pkgToEs.set(r.pt, r.tslug); m.pkgToPt.set(r.tslug, r.pt); m.pkgEs.set(r.id, { slug: r.tslug, data });
    }
    for (const r of po) {
      if (!m.postAlts.has(r.pt)) m.postAlts.set(r.pt, []);
      m.postAlts.get(r.pt).push({ lang: r.lang, slug: r.tslug });
      m.postToPt.set(`${r.lang}:${r.tslug}`, r.pt);
    }
    return m;
  }, () => true);
}
const emptyMap = () => ({ pkgToEs: new Map(), pkgToPt: new Map(), pkgEs: new Map(), postAlts: new Map(), postToPt: new Map() });

// Tarjetas de paquetes en español: textos de la traducción (si la hay) y el slug español (la tarjeta lleva a /es/paquetes/<slug-es>/).
const CARD_FIELDS = ["title", "excerpt", "price", "price_old", "image_alt"];
export function overlayPkgs(list, map) {
  return (list || []).map((p) => {
    const t = map.pkgEs.get(p.id);
    if (!t) return p;
    const o = { ...p, slug: t.slug };
    for (const k of CARD_FIELDS) if (t.data[k]) o[k] = t.data[k];
    return o;
  });
}

// Nombres de categorías en español (en el panel están en portugués). Primero por slug; si no, palabra por palabra.
const CAT_SLUG = { "show-de-tango": "Shows de tango", "city-tour": "City tour", paseos: "Paseos", passeios: "Paseos", traslados: "Traslados", pacotes: "Paquetes", paquetes: "Paquetes" };
const CAT_WORDS = [[/\bPasseios\b/g, "Paseos"], [/\bPasseio\b/g, "Paseo"], [/\bPacotes\b/g, "Paquetes"], [/\bPacote\b/g, "Paquete"], [/\bServiços\b/g, "Servicios"], [/\bExperiências\b/g, "Experiencias"],
  [/\bIngressos\b/g, "Entradas"], [/\bGastronomia\b/g, "Gastronomía"], [/\bBate-volta\b/gi, "Excursiones de un día"], [/\bVinícolas\b/g, "Bodegas"], [/\bem\b/g, "en"], [/\be\b/g, "y"], [/\bdo\b/g, "del"], [/\bda\b/g, "de la"]];
export function catLabelEs(c) {
  if (!c) return c;
  const label = CAT_SLUG[c.slug] || CAT_WORDS.reduce((s, [re, to]) => s.replace(re, to), String(c.label || ""));
  return { ...c, label, description: "" }; // la descripción está en portugués: en español no se muestra
}

// Enlaces internos de una página en español → /es/. Fichas: a la traducción si existe; si no, quedan en la versión portuguesa.
// No se tocan: blog (su índice está solo en portugués; las notas traducidas ya vienen con su enlace), archivos, panel y API.
const ES_LINK = /href="\/((?:paquetes|servicios|clientes|nosotros|contacto|reservas|traslados)(?:[/?#][^"]*)?)?"/g;
export function esLinks(html, map) {
  return html.replace(ES_LINK, (all, rest = "") => {
    const ficha = rest.match(/^paquetes\/([^/?#]+)\/(.*)$/);
    if (ficha && ficha[1] !== "categoria") {
      const es = map.pkgToEs.get(ficha[1]) || (map.pkgToPt.has(ficha[1]) ? ficha[1] : "");
      return es ? `href="/es/paquetes/${es}/${ficha[2]}"` : all;
    }
    return `href="/es/${rest}"`;
  });
}

// Versiones de la página actual en cada idioma, para la banderita: [{ lang, href }]. Siempre incluye portugués y español.
export function altsFor(lang, path, search, map) {
  const ficha = path.match(/^\/paquetes\/([^/]+)\/$/), nota = path.match(/^\/blog\/([^/]+)\/$/);
  let pt = path, es = "", en = "";
  if (ficha && ficha[1] !== "categoria") {
    const ptSlug = lang === ES ? (map.pkgToPt.get(ficha[1]) || ficha[1]) : ficha[1];
    pt = `/paquetes/${ptSlug}/`;
    es = map.pkgToEs.has(ptSlug) ? `/es/paquetes/${map.pkgToEs.get(ptSlug)}/` : "/es/paquetes/";
  } else if (nota && nota[1] !== "categoria" && nota[1] !== "buscar") {
    const ptSlug = lang === PT ? nota[1] : (map.postToPt.get(`${lang}:${nota[1]}`) || nota[1]);
    pt = `/blog/${ptSlug}/`;
    const alts = map.postAlts.get(ptSlug) || [];
    const a = (l) => alts.find((x) => x.lang === l);
    es = a(ES) ? `/es/blog/${a(ES).slug}/` : "/es/";
    en = a(EN) ? `/en/blog/${a(EN).slug}/` : "";
  } else {
    es = esFixedPage(path) ? `/es${path}${search || ""}` : "/es/";
    pt = path + (search || "");
  }
  return [{ lang: PT, href: pt }, { lang: ES, href: es }, ...(en ? [{ lang: EN, href: en }] : [])];
}

// Banderitas (SVG chicas, se ven igual en todos los sistemas: los emojis de banderas no se ven en Windows).
const FLAG = {
  [PT]: '<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#229e45"/><path d="M10 2.2 17.4 7 10 11.8 2.6 7z" fill="#f8e509"/><circle cx="10" cy="7" r="2.9" fill="#2b49a3"/></svg>',
  [ES]: '<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#74acdf"/><rect y="4.67" width="20" height="4.67" fill="#fff"/><circle cx="10" cy="7" r="1.5" fill="#f6b40e"/></svg>',
  [EN]: '<svg viewBox="0 0 20 14" aria-hidden="true"><rect width="20" height="14" rx="2" fill="#b22234"/><path d="M0 2.15h20M0 4.3h20M0 6.45h20M0 8.6h20M0 10.75h20M0 12.9h20" stroke="#fff" stroke-width="1.08"/><rect width="9" height="7.5" fill="#3c3b6e"/></svg>',
};
const CODE = { [PT]: "PT", [ES]: "ES", [EN]: "EN" };
const NAME = { [PT]: "Português", [ES]: "Español", [EN]: "English" };
const ARIA = { [PT]: "Idioma", [ES]: "Idioma", [EN]: "Language" };
export function langSwitch(cur, alts, mobile = false) {
  const item = (a) => {
    const on = a.lang === cur;
    return `<a href="${a.href}" lang="${a.lang}"${on ? ' aria-current="true"' : ""} title="${NAME[a.lang]}" class="gv-lang-a${on ? " is-on" : ""}">${FLAG[a.lang]}<span>${CODE[a.lang]}</span></a>`;
  };
  return `<nav aria-label="${ARIA[cur] || "Idioma"}" class="gv-lang${mobile ? " gv-lang--m" : ""}">${alts.map(item).join("")}</nav>`;
}
export const LANG_CSS = `<style>.gv-lang{display:flex;align-items:center;gap:2px}.gv-lang-a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 8px;border-radius:8px;font-size:.8125rem;font-weight:700;letter-spacing:.04em;text-decoration:none;color:inherit;opacity:.72;transition:opacity .2s,background-color .2s}.gv-lang-a:hover{opacity:1;background:rgba(127,127,127,.12)}.gv-lang-a.is-on{opacity:1}.gv-lang-a svg{width:20px;height:14px;flex:none;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.15)}.gv-lang--m{margin-top:16px;gap:8px}.gv-lang--m .gv-lang-a{border:1px solid rgba(20,30,50,.15);padding:0 14px;font-size:.9375rem}</style>`;
