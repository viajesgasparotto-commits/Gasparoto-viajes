// Sitio traducido (/es/ español, /en/ inglés) y selector de idioma (banderitas). El portugués sigue siendo el idioma principal (raíz, URLs de siempre).
// En /es/ y /en/ se sirven las mismas páginas que en portugués, armadas con los textos del idioma:
//  - páginas fijas y listados (portada, paseos, paquetes, servicios, categorías, clientes, nosotros, contacto, reservas, traslados);
//  - fichas y notas que tienen traducción publicada (panel → Traducciones).
// Las tarjetas de paquetes usan la traducción si existe (título, resumen, precio) y llevan a la ficha traducida;
// si una ficha todavía no está traducida a ese idioma, la tarjeta lleva a la versión portuguesa.
import { memoize } from "./edge.js";
import { SITE } from "./site.js";
import { CLIENTES_PATH } from "./clientes.js";
import { PT, ES, EN, TRANSLATED } from "./i18n.js";
import { textoDePrecio } from "./translations.js";

// ¿Esta ruta (portuguesa, sin prefijo de idioma) existe también en español e inglés aunque no tenga traducción propia?
export function fixedPage(path) {
  return path === "/" || path === "/paquetes/" || path === "/servicios/" || path === CLIENTES_PATH
    || Object.prototype.hasOwnProperty.call(SITE.pages, path)
    || SITE.listings.some((l) => l.listing === path)
    || /^\/paquetes\/categoria\/[^/]+\/$/.test(path);
}

// De cada traducción se leen solo los textos de la tarjeta: el contenido completo de 200 traducciones pasaba por cada instancia para no usarse.
const CARD_FIELDS = ["title", "excerpt", "price", "price_old", "image_alt"];
const CARD_JSON = `CASE WHEN json_valid(t.data) THEN json_object(${CARD_FIELDS.map((k) => `'${k}', json_extract(t.data,'$.${k}')`).join(", ")}) ELSE '{}' END`;
// Traducciones publicadas (se guardan 5 min, compartidas entre instancias; el panel las limpia al guardar): slugs portugués ↔ idioma y los textos de las fichas en cada idioma.
//  pkgTo[lang]: slug pt → slug del idioma · pkgToPt: "lang:slug" → slug pt · pkgTr[lang]: id → { slug, data }
export function translationMap(env) {
  if (!env.DB) return Promise.resolve(emptyMap());
  return memoize("i18n-map", 300e3, async () => {
    const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results || []).catch(() => []);
    // Las filas se comparten entre instancias (caché del datacenter); los Map se arman en cada instancia.
    const [pk, po] = await memoize("i18n-rows2", 300e3, () => Promise.all([
      q(`SELECT p.id, p.slug AS pt, t.slug AS tslug, t.lang, ${CARD_JSON} AS data FROM translations t JOIN packages p ON p.id=t.ref_id WHERE t.kind='packages' AND t.status='publicada' AND p.published=1`),
      q("SELECT p.slug AS pt, t.slug AS tslug, t.lang FROM translations t JOIN posts p ON p.id=t.ref_id WHERE t.kind='posts' AND t.status='publicada' AND p.published=1"),
    ]), (v) => v[0].length + v[1].length > 0, true);
    const m = emptyMap();
    for (const r of pk) {
      if (!TRANSLATED.includes(r.lang)) continue;
      let data = {}; try { data = JSON.parse(r.data || "{}") || {}; } catch { /* traducción sin datos */ }
      m.pkgTo[r.lang].set(r.pt, r.tslug); m.pkgToPt.set(`${r.lang}:${r.tslug}`, r.pt); m.pkgTr[r.lang].set(r.id, { slug: r.tslug, data });
    }
    for (const r of po) {
      if (!m.postAlts.has(r.pt)) m.postAlts.set(r.pt, []);
      m.postAlts.get(r.pt).push({ lang: r.lang, slug: r.tslug });
      m.postToPt.set(`${r.lang}:${r.tslug}`, r.pt);
    }
    return m;
  }, () => true);
}
const emptyMap = () => ({ pkgTo: { [ES]: new Map(), [EN]: new Map() }, pkgToPt: new Map(), pkgTr: { [ES]: new Map(), [EN]: new Map() }, postAlts: new Map(), postToPt: new Map() });

// Tarjetas de paquetes en otro idioma: textos de la traducción (si la hay) y el slug traducido (la tarjeta lleva a /<idioma>/paquetes/<slug>/).
export function overlayPkgs(list, map, lang = ES) {
  const tr = map.pkgTr[lang];
  if (!tr) return list || [];
  return (list || []).map((p) => {
    const t = tr.get(p.id);
    if (!t) return p;
    const o = { ...p, slug: t.slug };
    const d = textoDePrecio(p, t.data);
    for (const k of CARD_FIELDS) if (d[k]) o[k] = d[k];
    return o;
  });
}

// Nombres de categorías traducidos (en el panel están en portugués). Primero por slug; si no, palabra por palabra.
const CAT_SLUG = {
  [ES]: { "show-de-tango": "Shows de tango", "city-tour": "City tour", paseos: "Paseos", passeios: "Paseos", "paseos-tigre": "Paseos al Tigre", uruguay: "Uruguay", traslados: "Traslados", pacotes: "Paquetes", paquetes: "Paquetes", "solo-show": "Solo show", platea: "Platea", vip: "VIP", black: "Black", paseo: "Paseo" },
  [EN]: { "show-de-tango": "Tango shows", "city-tour": "City tours", paseos: "Tours", passeios: "Tours", "paseos-tigre": "Tigre tours", uruguay: "Uruguay", traslados: "Transfers", pacotes: "Packages", paquetes: "Packages", "solo-show": "Show only", platea: "Platea", vip: "VIP", black: "Black", paseo: "Tour" },
};
const CAT_WORDS = {
  [ES]: [[/\bPasseios\b/g, "Paseos"], [/\bPasseio\b/g, "Paseo"], [/\bPacotes\b/g, "Paquetes"], [/\bPacote\b/g, "Paquete"], [/\bServiços\b/g, "Servicios"], [/\bExperiências\b/g, "Experiencias"],
    [/\bIngressos\b/g, "Entradas"], [/\bGastronomia\b/g, "Gastronomía"], [/\bBate-volta\b/gi, "Excursiones de un día"], [/\bVinícolas\b/g, "Bodegas"], [/\bem\b/g, "en"], [/\be\b/g, "y"], [/\bdo\b/g, "del"], [/\bda\b/g, "de la"]],
  [EN]: [[/\bPasseios\b/g, "Tours"], [/\bPasseio\b/g, "Tour"], [/\bPacotes\b/g, "Packages"], [/\bPacote\b/g, "Package"], [/\bServiços\b/g, "Services"], [/\bExperiências\b/g, "Experiences"],
    [/\bIngressos\b/g, "Tickets"], [/\bGastronomia\b/g, "Food and drink"], [/\bBate-volta\b/gi, "Day trips"], [/\bVinícolas\b/g, "Wineries"], [/\bTraslados?\b/g, "Transfers"], [/\bShows? de tango\b/gi, "Tango shows"], [/\bem\b/g, "in"], [/\be\b/g, "and"], [/\bdo\b/g, "of"], [/\bda\b/g, "of"]],
};
// En el panel algunas quedaron escritas en español o en minúscula: en la web en portugués se muestran bien. Cualquier otro nombre se respeta.
const CAT_PT = { paseos: "Passeios", "shows de tango": "Shows de tango", uruguay: "Uruguai", "solo show": "Somente show" };
export function catLabel(c, lang = ES) {
  if (c && lang === PT) { const l = CAT_PT[String(c.label || "").trim().toLowerCase()]; return l ? { ...c, label: l } : c; }
  if (!c || !CAT_SLUG[lang]) return c;
  const label = CAT_SLUG[lang][c.slug] || CAT_WORDS[lang].reduce((s, [re, to]) => s.replace(re, to), String(c.label || ""));
  return { ...c, label, description: "" }; // la descripción está en portugués: en otro idioma no se muestra
}

// Enlaces internos de una página traducida → /<idioma>/. Fichas: a la traducción si existe; si no, quedan en la versión portuguesa.
// No se tocan: blog (su índice está solo en portugués; las notas traducidas ya vienen con su enlace), archivos, panel y API.
const TR_LINK = /href="\/((?:paquetes|servicios|clientes|nosotros|contacto|reservas|traslados)(?:[/?#][^"]*)?)?"/g;
export function langLinks(html, map, lang = ES) {
  const to = map.pkgTo[lang] || new Map();
  return html.replace(TR_LINK, (all, rest = "") => {
    const ficha = rest.match(/^paquetes\/([^/?#]+)\/(.*)$/);
    if (ficha && ficha[1] !== "categoria") {
      const t = to.get(ficha[1]) || (map.pkgToPt.has(`${lang}:${ficha[1]}`) ? ficha[1] : "");
      return t ? `href="/${lang}/paquetes/${t}/${ficha[2]}"` : all;
    }
    return `href="/${lang}/${rest}"`;
  });
}

// Versiones de la página actual en cada idioma, para la banderita: [{ lang, href }] (portugués, español e inglés).
export function altsFor(lang, path, search, map) {
  const ficha = path.match(/^\/paquetes\/([^/]+)\/$/), nota = path.match(/^\/blog\/([^/]+)\/$/);
  const out = { [PT]: path + (search || "") };
  if (ficha && ficha[1] !== "categoria") {
    const ptSlug = lang === PT ? ficha[1] : (map.pkgToPt.get(`${lang}:${ficha[1]}`) || ficha[1]);
    out[PT] = `/paquetes/${ptSlug}/`;
    for (const l of TRANSLATED) out[l] = map.pkgTo[l].has(ptSlug) ? `/${l}/paquetes/${map.pkgTo[l].get(ptSlug)}/` : `/${l}/paquetes/`;
  } else if (nota && nota[1] !== "categoria" && nota[1] !== "buscar") {
    const ptSlug = lang === PT ? nota[1] : (map.postToPt.get(`${lang}:${nota[1]}`) || nota[1]);
    out[PT] = `/blog/${ptSlug}/`;
    const alts = map.postAlts.get(ptSlug) || [];
    for (const l of TRANSLATED) { const a = alts.find((x) => x.lang === l); out[l] = a ? `/${l}/blog/${a.slug}/` : `/${l}/`; }
  } else {
    for (const l of TRANSLATED) out[l] = fixedPage(path) ? `/${l}${path}${search || ""}` : `/${l}/`;
  }
  return [PT, ...TRANSLATED].map((l) => ({ lang: l, href: out[l] }));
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
    return `<a href="${a.href}" lang="${a.lang}"${on ? ' aria-current="true"' : ""} title="${NAME[a.lang]}" aria-label="${NAME[a.lang]}" class="gv-lang-a${on ? " is-on" : ""}">${FLAG[a.lang]}<span>${CODE[a.lang]}</span></a>`;
  };
  return `<nav aria-label="${ARIA[cur] || "Idioma"}" class="gv-lang${mobile ? " gv-lang--m" : ""}">${alts.map(item).join("")}</nav>`;
}
export const LANG_CSS = `<style>.gv-lang{display:flex;align-items:center;gap:2px}.gv-lang-a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 8px;border-radius:8px;font-size:.8125rem;font-weight:700;letter-spacing:.04em;text-decoration:none;color:inherit;opacity:.72;transition:opacity .2s,background-color .2s}.gv-lang-a:hover{opacity:1;background:rgba(127,127,127,.12)}.gv-lang-a.is-on{opacity:1}.gv-lang-a svg{width:20px;height:14px;flex:none;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.15)}@media (max-width:1279px){.gv-lang:not(.gv-lang--m) .gv-lang-a{padding:0 6px}.gv-lang:not(.gv-lang--m) .gv-lang-a span{display:none}}.gv-lang--m{margin-top:16px;gap:8px}.gv-lang--m .gv-lang-a{border:1px solid rgba(20,30,50,.15);padding:0 14px;font-size:.9375rem}</style>`;
