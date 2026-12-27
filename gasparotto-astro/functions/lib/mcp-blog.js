// Conector de Claude: buscar, revisar y corregir notas del blog (se suma a mcp.js, con la misma clave y los mismos permisos).
//  - listarEntradas: listado completo por tandas, con búsqueda sin tildes en el título y búsqueda de una frase dentro del texto.
//  - revisarEntradas / avisosDe: controles automáticos (foto, largo, SEO, enlaces internos rotos, precios que ya no son los del producto).
//  - reemplazarTexto: cambios puntuales sin reenviar la nota entera.
//  - buscarFotos: fotos que ya están en el sitio, por lo que se ve en ellas.
import { optionsOf, parseMeta, priceCents } from "./ficha.js";
import { stripTags } from "./seo.js";

const LIVE = "(publish_date='' OR publish_date<=date('now','-3 hours'))";
const today = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
export const state = (p) => (!p.published ? "borrador" : p.publish_date && p.publish_date > today() ? "programada" : "publicada");
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const wordsOf = (s) => [...new Set(fold(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 2))].slice(0, 8);
const whereState = (s) => ({ publicadas: `published=1 AND ${LIVE}`, borradores: "published=0", programadas: `published=1 AND NOT ${LIVE}` }[s] || "1=1");
const int = (v, def, min, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && v != null ? Math.min(max, Math.max(min, n)) : def; };

// ---------- Listado ----------
// Las filas se leen sin el contenido (es lo más pesado). La frase dentro del texto la busca la base: instr no tiene el tope de 50 caracteres de LIKE en D1.
export async function listarEntradas(db, a, site) {
  const lim = int(a.limite, 30, 1, 100), from = int(a.desde, 0, 0, 1e6), words = wordsOf(a.buscar), phrase = String(a.texto || "").trim().toLowerCase();
  const where = [whereState(a.estado)], args = [];
  if (a.sin_imagen === true) where.push("COALESCE(image,'')=''");
  if (phrase) where.push("instr(lower(content), ?) > 0");
  const frag = phrase ? ", substr(content, max(1, instr(lower(content), ?) - 80), 160 + length(?)) AS frag" : "";
  if (phrase) args.push(phrase, phrase, phrase);
  const cat = fold(a.categoria).trim();
  const catRow = cat ? (await db.prepare("SELECT slug, label FROM categories WHERE kind='posts'").all()).results.find((c) => c.slug === cat || fold(c.label) === cat) : null;
  if (cat && !catRow) return { error: "Esa categoría no existe. Usá blog_listar_categorias." };
  if (catRow) { where.push("category=?"); args.push(catRow.slug); }
  const all = (await db.prepare(`SELECT id, slug, title, category, published, publish_date, created_at, image${frag} FROM posts WHERE ${where.join(" AND ")} ORDER BY id DESC`).bind(...args).all()).results
    .filter((p) => { if (!words.length) return true; const h = fold(p.title + " " + p.slug); return words.every((w) => h.includes(w)); });
  const page = all.slice(from, from + lim), next = from + page.length;
  return {
    total: all.length, desde: from, ...(next < all.length ? { siguiente: next } : {}),
    entradas: page.map((p) => ({
      id: p.id, titulo: p.title, estado: state(p), categoria: p.category, fecha: (p.publish_date || p.created_at || "").slice(0, 10), direccion: `${site}/blog/${p.slug}/`,
      ...(p.image ? {} : { sin_imagen: true }), ...(p.frag ? { fragmento: stripTags(p.frag.replace(/^[^<]*>/, (m) => (/["=]/.test(m) ? "" : m)).replace(/<[^>]*$/, "")).trim() } : {}),
    })),
  };
}

// ---------- Controles ----------
// Datos del sitio para revisar enlaces y precios: se leen una vez por pedido, aunque se revisen varias notas.
async function siteData(db, posts) {
  const links = new Set();
  for (const p of posts) for (const m of String(p.content || "").matchAll(/href="([^"]*)"/g)) links.add(m[1]);
  const blog = new Set(), paths = new Set();
  for (const h of links) { const l = internal(h, ""); if (l) { paths.add(l.path); if (l.kind === "blog") blog.add(l.slug); } }
  const inJson = (set) => JSON.stringify([...set]);
  const [ps, pk, rd] = await Promise.all([
    db.prepare("SELECT slug, title, published, publish_date FROM posts WHERE slug IN (SELECT value FROM json_each(?))").bind(inJson(blog)).all(),
    db.prepare("SELECT slug, title, price, price_old, meta, published FROM packages").all(),
    db.prepare("SELECT from_path, to_path FROM redirects WHERE from_path IN (SELECT value FROM json_each(?))").bind(inJson(paths)).all(),
  ]);
  return { posts: new Map(ps.results.map((x) => [x.slug, x])), pkgs: new Map(pk.results.map((x) => [x.slug, x])), redirects: new Map(rd.results.map((x) => [x.from_path, x.to_path])) };
}
// Enlace a una nota o a un producto del sitio (con o sin dominio y sin ?… ni #…). null = otro tipo de enlace.
function internal(href, host) {
  let s = String(href).replace(/&amp;/g, "&").trim();
  const abs = s.match(/^https?:\/\/(?:www\.)?([^/?#]+)(.*)$/i);
  if (abs) { if (host ? abs[1].toLowerCase() !== host : !/^\/(blog|paquetes)\//.test(abs[2])) return null; s = abs[2] || "/"; }
  const m = s.split(/[?#]/)[0].match(/^\/(blog|paquetes)\/([^/]+)\/?$/);
  return m && !(m[1] === "blog" && m[2] === "buscar") ? { kind: m[1], slug: m[2], path: `/${m[1]}/${m[2]}/` } : null;
}
// Todos los precios vigentes de un producto: el "desde", el anterior, los de sus opciones, el de boletería y la tabla por cantidad.
function pricesOf(k) {
  const m = parseMeta(k.meta), out = new Set([k.price, k.price_old, m.box, ...(Array.isArray(m.qty) ? m.qty.map((r) => r && r[1]) : [])].map(priceCents));
  for (const o of optionsOf(k)) { out.add(o.cents); out.add(priceCents(o.old)); }
  out.delete(0);
  return out;
}

export function controles(p, data, host) {
  const imp = [], mej = [], c = String(p.content || ""), live = state(p) === "publicada";
  const words = (c.replace(/<[^>]*>/g, " ").match(/\S+/g) || []).length, h2 = (c.match(/<h2\b/gi) || []).length;
  if (!p.image) imp.push("No tiene imagen principal.");
  if (words < 600) mej.push(`Es corta: ${words} palabras (ideal 600 o más).`);
  if (h2 < 3) mej.push(`Tiene ${h2} secciones <h2> (ideal 3 o más).`);
  const t = String(p.seo_title || p.title || "").length, d = String(p.seo_description || "").length;
  if (t < 30 || t > 60) mej.push(`El título para Google tiene ${t} caracteres (ideal 30 a 60).`);
  if (!d) imp.push("Falta la descripción para Google.");
  else if (d < 70 || d > 160) mej.push(`La descripción para Google tiene ${d} caracteres (ideal 70 a 160).`);
  if (/<img\b(?![^>]*\balt="[^"]+")[^>]*>/i.test(c)) mej.push("Hay fotos dentro del texto sin descripción (alt).");
  let blog = 0, pkg = 0;
  const seen = new Set();
  for (const m of c.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const l = internal(m[1], host);
    if (!l) continue;
    const row = (l.kind === "blog" ? data.posts : data.pkgs).get(l.slug), first = !seen.has(l.path);
    seen.add(l.path);
    if (l.kind === "blog") blog++; else pkg++;
    if (first && l.kind === "blog" && l.slug === p.slug) mej.push("Se enlaza a sí misma.");
    else if (first && !row) {
      const to = data.redirects.get(l.path);
      if (to) mej.push(`El enlace ${l.path} cambió de dirección: ahora es ${to}`); else imp.push(`Enlace roto: ${l.path} no existe.`);
    } else if (first && (l.kind === "blog" ? state(row) !== "publicada" : !row.published)) {
      (live ? imp : mej).push(`El enlace ${l.path} lleva a ${l.kind === "blog" ? "una nota" : "un producto"} sin publicar${live ? "" : ": publicalo antes que esta nota"}.`);
    }
    // Precio escrito en el enlace o justo después (hasta el próximo enlace o el fin del párrafo): tiene que ser uno de los del producto.
    if (l.kind === "paquetes" && row) {
      const after = c.slice(m.index + m[0].length, m.index + m[0].length + 160).split(/<a\b|<\/(?:p|li|td|h\d|div)>/i)[0];
      const said = stripTags(m[2] + " " + after).match(/R\$\s?\d[\d.,]*/)?.[0].replace(/[.,]+$/, "");
      const ok = pricesOf(row);
      if (said && ok.size && !ok.has(priceCents(said))) imp.push(`Precio para revisar: dice ${said} junto a “${row.title}”, que hoy figura desde ${row.price || "sin precio"}.`);
    }
  }
  if (!pkg) mej.push("No enlaza ningún paquete o servicio.");
  if (!blog) mej.push("No enlaza otras notas del blog.");
  return { importantes: [...new Set(imp)], mejoras: [...new Set(mej)] };
}
const hostOf = (site) => { try { return new URL(site).hostname.replace(/^www\./, ""); } catch { return ""; } };
export async function avisosDe(db, id, site) {
  const p = await db.prepare("SELECT * FROM posts WHERE id=?").bind(id).first();
  return p ? controles(p, await siteData(db, [p]), hostOf(site)) : { importantes: [], mejoras: [] };
}
export async function revisarEntradas(db, a, site) {
  const ids = (Array.isArray(a.ids) ? a.ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 15);
  const lim = int(a.limite, 15, 1, 15), from = int(a.desde, 0, 0, 1e6);
  const cols = "id, slug, title, content, image, image_alt, seo_title, seo_description, published, publish_date";
  const w = ids.length ? "id IN (SELECT value FROM json_each(?))" : whereState(a.estado), args = ids.length ? [JSON.stringify(ids)] : [];
  const [n, r] = await Promise.all([
    db.prepare(`SELECT COUNT(*) n FROM posts WHERE ${w}`).bind(...args).first(),
    db.prepare(`SELECT ${cols} FROM posts WHERE ${w} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...args, lim, ids.length ? 0 : from).all(),
  ]);
  const data = await siteData(db, r.results), host = hostOf(site), out = [];
  for (const p of r.results) {
    const v = controles(p, data, host);
    if (v.importantes.length || (a.solo_importantes !== true && v.mejoras.length)) out.push({ id: p.id, titulo: p.title, estado: state(p), importantes: v.importantes, ...(a.solo_importantes === true ? {} : { mejoras: v.mejoras }) });
  }
  const next = from + r.results.length;
  return { total: n.n, revisadas: r.results.length, sin_problemas: r.results.length - out.length, ...(!ids.length && next < n.n ? { siguiente: next } : {}), notas: out };
}

// ---------- Cambios puntuales ----------
// Devuelve { content, n } o { error }. Todo o nada: si un cambio no se puede hacer, no se hace ninguno.
export function reemplazarTexto(content, cambios) {
  const list = Array.isArray(cambios) ? cambios : [];
  if (!list.length) return { error: "Faltan los cambios: [{buscar, reemplazar}]." };
  if (list.length > 30) return { error: "Hasta 30 cambios por vez." };
  let c = String(content || ""), n = 0;
  for (const [i, x] of list.entries()) {
    const from = String(x?.buscar ?? ""), to = x?.reemplazar;
    if (!from.trim()) return { error: `Cambio ${i + 1}: falta 'buscar'. No se cambió nada.` };
    if (typeof to !== "string") return { error: `Cambio ${i + 1}: falta 'reemplazar' (para borrar el texto, mandalo vacío). No se cambió nada.` };
    const parts = c.split(from), hits = parts.length - 1;
    const short = from.length > 80 ? from.slice(0, 80) + "…" : from;
    if (!hits) return { error: `Cambio ${i + 1}: no encontré “${short}” en la nota. Tiene que ser igual al HTML guardado (miralo con blog_ver_entrada). No se cambió nada.` };
    if (hits > 1 && x.todas !== true) return { error: `Cambio ${i + 1}: “${short}” aparece ${hits} veces. Mandá un texto más largo que sea único, o todas: true. No se cambió nada.` };
    c = parts.join(to); n += hits;
  }
  if (!stripTags(c).trim()) return { error: "La nota quedaría vacía. No se cambió nada." };
  return { content: c, n };
}

// ---------- Fotos que ya están en el sitio ----------
export async function buscarFotos(db, a) {
  const words = wordsOf(a.buscar), lim = int(a.limite, 12, 1, 40);
  if (!words.length) return { error: "Decime qué se tiene que ver en la foto (ej. Caminito, tango, Tigre)." };
  const rows = (await db.prepare("SELECT 'nota' AS tipo, id, title, image, image_alt FROM posts WHERE image LIKE '/media/%' UNION ALL SELECT 'producto', id, title, image, image_alt FROM packages WHERE image LIKE '/media/%'").all()).results;
  const by = new Map();
  for (const r of rows) {
    const f = by.get(r.image) || { imagen: r.image, descripcion: "", usada_en: [], hay: "" };
    if (!f.descripcion && r.image_alt) f.descripcion = r.image_alt;
    f.usada_en.push(`${r.tipo} #${r.id}: ${r.title}`); f.hay += " " + fold(`${r.image_alt} ${r.title}`);
    by.set(r.image, f);
  }
  const hits = [...by.values()].map((f) => ({ f, s: words.filter((w) => f.hay.includes(w)).length })).filter((x) => x.s).sort((x, y) => y.s - x.s || x.f.usada_en.length - y.f.usada_en.length);
  return { total: hits.length, fotos: hits.slice(0, lim).map(({ f }) => ({ imagen: f.imagen, descripcion: f.descripcion, veces_usada: f.usada_en.length, usada_en: f.usada_en.slice(0, 3) })) };
}
