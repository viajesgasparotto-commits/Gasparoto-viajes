// Archivos para buscadores y anuncios: sitemap.xml, RSS del blog y catálogo de Meta.
import { listCategories, catPath } from "./categories.js";
import { parsePrice, priceCurrency, siteUrl, absUrl, clip, buildSitemap, ymd } from "./seo.js";
import { kindOf, optionsOf, cheapestOption } from "./ficha.js";
import { STATIC_PAGES } from "./static-pages.js";
import { stripTags } from "./render.js";
import { rssXml } from "./blog.js";
import { CLIENTES_PATH } from "./clientes.js";
import { PT, TRANSLATED, itemPath, langPathOf } from "./i18n.js";
import { fixedPage as trFixedPage } from "./sitio-es.js";
import { SITE } from "./site.js";
import { rows, LIVE, allCats } from "./datos-sitio.js";
import { eventDayOf, notPast } from "./vitrine.js";
import { todayBA } from "./booking.js";

// Catálogo para Meta (anuncios dinámicos / Advantage+ catálogo): todos los paquetes y servicios publicados, en CSV.
// Meta lo descarga una vez por día (Administrador de ventas › Catálogo › Orígenes de datos): los paquetes nuevos entran solos.
export async function metaCatalog(env) {
  const list = env.DB ? (await env.DB.prepare("SELECT * FROM packages WHERE published=1 ORDER BY featured DESC, id DESC").all()).results || [] : [];
  const cats = new Map((await listCategories(env.DB, "packages").catch(() => [])).map((c) => [c.slug, c.label]));
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""').replace(/\s+/g, " ").trim()}"`;
  const head = ["id", "title", "description", "availability", "condition", "price", "sale_price", "link", "image_link", "brand", "product_type", "google_product_category", "custom_label_0"];
  const lines = [head.join(",")];
  for (const p of list.filter(notPast)) { // un evento que ya pasó no se anuncia: Meta seguía mostrándolo "en stock"
    const opt = cheapestOption(optionsOf(p));
    const raw = opt ? opt.price : p.price, n = parsePrice(raw);
    if (!n || !p.image) continue; // Meta exige precio e imagen
    const cur = priceCurrency(env, raw), old = parsePrice(p.price_old);
    const price = old && Number(old) > Number(n) ? `${Number(old).toFixed(2)} ${cur}` : `${Number(n).toFixed(2)} ${cur}`;
    const sale = old && Number(old) > Number(n) ? `${Number(n).toFixed(2)} ${cur}` : "";
    const desc = clip(stripTags(p.excerpt || p.content || p.title), 4900) || p.title;
    lines.push([p.slug, clip(p.title, 150), desc, "in stock", "new", price, sale, `${siteUrl(env)}/paquetes/${p.slug}/`, absUrl(env, p.image), BRAND_NAME(env), cats.get(p.category) || p.category, "Arts & Entertainment > Event Tickets", kindOf(p)].map(q).join(","));
  }
  return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/csv; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
const BRAND_NAME = (env) => String(env.BRAND_NAME || "Gasparotto Viajes").trim() || "Gasparotto Viajes";

export async function sitemap(env) {
  const lastmod = new Map(STATIC_PAGES);
  const bump = (path, d) => {
    d = ymd(d);
    if (d && (!lastmod.get(path) || d > lastmod.get(path))) lastmod.set(path, d);
  };
  const dynamic = [], hoy = todayBA();
  if (env.DB) {
    const read = async (table, cols, extra = "") => {
      try { return (await env.DB.prepare(`SELECT ${cols} FROM ${table} WHERE published=1${extra}`).all()).results; }
      catch { return (await env.DB.prepare(`SELECT ${cols.replace(", updated_at", "")} FROM ${table} WHERE published=1`).all()).results; }
    };
    try {
      const cats = new Map((await allCats(env.DB)).map((c) => [c.kind + ":" + c.slug, c]));
      const catDate = new Map(), subDate = new Map();
      const note = (kind, slug, d) => { const k = kind + ":" + slug; d = ymd(d); if (d && d > (catDate.get(k) || "")) catDate.set(k, d); };
      for (const r of await read("posts", "slug, category, created_at, updated_at, image", " AND " + LIVE)) {
        const d = r.updated_at || r.created_at;
        dynamic.push({ path: `/blog/${r.slug}/`, lastmod: ymd(d), image: r.image || "" });
        bump("/blog/", d); note("posts", r.category, d);
      }
      for (const r of await read("packages", "slug, category, subcategory, created_at, updated_at, image, CASE WHEN json_valid(meta) THEN json_extract(meta,'$.facts') END facts")) {
        const ev = (() => { try { return eventDayOf(JSON.parse(r.facts || "[]")); } catch { return ""; } })();
        if (ev && ev < hoy) continue; // la ficha de un evento pasado lleva a su categoría: no va en el sitemap
        const d = r.updated_at || r.created_at;
        dynamic.push({ path: `/paquetes/${r.slug}/`, lastmod: ymd(d), image: r.image || "" });
        note("packages", r.category, d);
        const sk = r.category + "/" + r.subcategory; if (r.subcategory && ymd(d) > (subDate.get(sk) || "")) subDate.set(sk, ymd(d));
      }
      // Páginas de categoría: las fijas actualizan su fecha; las nuevas se agregan (solo si tienen contenido)
      for (const [k, d] of catDate) {
        const c = cats.get(k);
        if (!c) continue;
        const path = catPath(c.kind, c);
        if (c.listing) bump(path, d); else dynamic.push({ path, lastmod: d });
      }
      // Páginas de venta que toman los productos de otra categoría (tango, city tour…): también van en el sitemap.
      for (const [slug, v] of Object.entries(SITE.vistas || {})) {
        const d = v.subs && !catDate.has("packages:" + slug) && cats.has("packages:" + slug) ? v.subs.map((s) => subDate.get(v.category + "/" + s) || "").sort().pop() : "";
        if (d) dynamic.push({ path: `/paquetes/categoria/${slug}/`, lastmod: d });
      }
      // Nossos clientes: entra al sitemap cuando hay al menos una foto publicada
      try {
        const cl = await env.DB.prepare("SELECT MAX(created_at) lm FROM client_photos WHERE published=1").first();
        if (cl && cl.lm) dynamic.push({ path: CLIENTES_PATH, lastmod: ymd(cl.lm) });
      } catch { /* tabla todavía no creada */ }
      // Autores con perfil público y al menos un artículo publicado
      try {
        const au = (await env.DB.prepare(`SELECT u.slug, (SELECT MAX(COALESCE(NULLIF(p.updated_at,''), p.created_at)) FROM posts p WHERE p.author_id=u.id AND p.published=1 AND ${LIVE.replace(/publish_date/g, "p.publish_date")}) lm FROM users u WHERE u.active=1 AND u.profile_public=1 AND u.slug<>''`).all()).results;
        for (const r of au) if (r.lm) dynamic.push({ path: `/autor/${r.slug}/`, lastmod: ymd(r.lm) });
      } catch { /* sin columnas de autoría todavía */ }
    } catch { /* base aún sin crear: solo páginas estáticas */ }
  }
  const entries = [...lastmod].map(([path, d]) => ({ path, lastmod: d })).sort((a, b) => (a.path === "/" ? -1 : b.path === "/" ? 1 : 0));
  await addAlternates(env, dynamic);
  // Páginas fijas y listados que existen también en español e inglés (/es/…, /en/…): todas las versiones, con sus alternativas.
  for (const e of [...entries, ...dynamic]) {
    if (e.alts || !trFixedPage(e.path)) continue;
    e.alts = [{ lang: PT, path: e.path }, ...TRANSLATED.map((l) => ({ lang: l, path: `/${l}${e.path}` }))];
    for (const l of TRANSLATED) dynamic.push({ path: `/${l}${e.path}`, lastmod: e.lastmod, alts: e.alts });
  }
  return new Response(buildSitemap(env, [...entries, ...dynamic]), {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

export async function feed(env) {
  const [list, cats] = await Promise.all([
    rows(env, `SELECT * FROM posts WHERE published=1 AND ${LIVE} ORDER BY COALESCE(NULLIF(publish_date,''),created_at) DESC, id DESC LIMIT 30`),
    listCategories(env.DB, "posts").catch(() => []),
  ]);
  return new Response(rssXml(env, list, new Map(cats.map((c) => [c.slug, c]))), { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=900" } });
}

// Sitemap: las fichas con traducción salen en todas sus versiones, con sus alternativas (xhtml:link).
async function addAlternates(env, dynamic) {
  if (!env.DB) return;
  const trs = await rows(env,
    "SELECT 'packages' AS kind, p.id AS id, p.slug AS pt, t.slug AS slug, t.lang AS lang FROM translations t JOIN packages p ON p.id = t.ref_id WHERE t.kind='packages' AND t.status='publicada' AND p.published=1 UNION ALL SELECT 'posts', p.id, p.slug, t.slug, t.lang FROM translations t JOIN posts p ON p.id = t.ref_id WHERE t.kind='posts' AND t.status='publicada' AND p.published=1");
  const groups = new Map();
  for (const x of trs) {
    const k = x.kind + ":" + x.id;
    if (!groups.has(k)) groups.set(k, { kind: x.kind, pt: x.pt, list: [] });
    groups.get(k).list.push({ lang: x.lang, path: langPathOf(x.lang, itemPath(x.kind, x.slug)) });
  }
  for (const g of groups.values()) {
    const ptP = itemPath(g.kind, g.pt);
    const pt = dynamic.find((e) => e.path === ptP);
    if (!pt) continue; // la versión portuguesa no está publicada (o no entra en el sitemap): no se anuncian las traducciones
    const alts = [{ lang: PT, path: ptP }, ...g.list];
    pt.alts = alts;
    for (const t of g.list) dynamic.push({ path: t.path, lastmod: pt.lastmod, image: pt.image, alts });
  }
}
