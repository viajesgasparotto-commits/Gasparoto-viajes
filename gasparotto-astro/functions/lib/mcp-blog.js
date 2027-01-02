// Conector de Claude: buscar, revisar y corregir notas del blog (se suma a mcp.js, con la misma clave y los mismos permisos).
//  - listarEntradas: listado completo por tandas, con búsqueda sin tildes en el título y búsqueda de una frase dentro del texto.
//  - revisarEntradas / avisosDe: controles automáticos (foto, largo, SEO, enlaces internos rotos, precios que ya no son los del producto).
//  - reemplazarTexto: cambios puntuales sin reenviar la nota entera.
//  - reemplazarEnVarias: el mismo cambio en varias notas (un precio que subió, un enlace que cambió), con copia previa de cada una.
//  - publicarEntradas: publica o programa una lista de borradores, dejando afuera los que tienen problemas importantes.
//  - resultados: visitas y toques de WhatsApp de cada nota, comparados con el período anterior.
//  - buscarFotos: fotos que ya están en el sitio, por lo que se ve en ellas.
import { optionsOf, parseMeta, priceCents } from "./ficha.js";
import { sanitizeHtml, stripTags } from "./seo.js";
import { eventDay } from "./vitrine.js";
import { ALTA, IGUAL, MEDIA, leerTemas, parecidas } from "./mcp-canibal.js";

const LIVE = "(publish_date='' OR publish_date<=date('now','-3 hours'))";
const today = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
// on = día en que se mira (hoy, o el día en que una nota programada sale a la web).
export const state = (p, on = today()) => (!p.published ? "borrador" : p.publish_date && p.publish_date > on ? "programada" : "publicada");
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
// De los productos se leen solo los enlazados: traer todos con su ficha completa es lo que hizo pasar el límite de procesador el 29/12.
async function siteData(db, posts) {
  const links = new Set();
  for (const p of posts) for (const m of String(p.content || "").matchAll(/href="([^"]*)"/g)) links.add(m[1]);
  const blog = new Set(), prod = new Set(), paths = new Set();
  for (const h of links) { const l = internal(h, ""); if (l) { paths.add(l.path); (l.kind === "blog" ? blog : prod).add(l.slug); } }
  const inJson = (set) => JSON.stringify([...set]);
  const [ps, pk, rd] = await Promise.all([
    db.prepare("SELECT slug, title, published, publish_date FROM posts WHERE slug IN (SELECT value FROM json_each(?))").bind(inJson(blog)).all(),
    db.prepare("SELECT slug, title, price, price_old, meta, published FROM packages WHERE slug IN (SELECT value FROM json_each(?))").bind(inJson(prod)).all(),
    db.prepare("SELECT from_path, to_path FROM redirects WHERE from_path IN (SELECT value FROM json_each(?))").bind(inJson(paths)).all(),
  ]);
  return { posts: new Map(ps.results.map((x) => [x.slug, x])), pkgs: new Map(pk.results.map((x) => [x.slug, { ...x, precios: pricesOf(x), evento: eventDay(x) }])), redirects: new Map(rd.results.map((x) => [x.from_path, x.to_path])) };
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

const dmy = (d) => d.split("-").reverse().join("/");
// Una nota programada se controla como va a estar el día que salga: con los enlaces y los eventos de ese día.
export function controles(p, data, host) {
  const on = p.published && p.publish_date > today() ? p.publish_date : today();
  const imp = [], mej = [], c = String(p.content || ""), live = !!p.published;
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
    } else if (first && (l.kind === "blog" ? state(row, on) !== "publicada" : !row.published)) {
      (live ? imp : mej).push(`El enlace ${l.path} lleva a ${l.kind === "blog" ? "una nota" : "un producto"} sin publicar${live ? "" : ": publicalo antes que esta nota"}.`);
    } else if (first && row.evento && row.evento < on) imp.push(`Vende un evento que ya pasó: “${row.title}” fue el ${dmy(row.evento)}. Sacá esa oferta o cambiala por otra.`);
    // Precio escrito en el enlace o justo después (hasta el próximo enlace o el fin del párrafo): tiene que ser uno de los del producto.
    if (l.kind === "paquetes" && row) {
      const after = c.slice(m.index + m[0].length, m.index + m[0].length + 160).split(/<a\b|<\/(?:p|li|td|h\d|div)>/i)[0];
      const said = stripTags(m[2] + " " + after).match(/R\$\s?\d[\d.,]*/)?.[0].replace(/[.,]+$/, "");
      const ok = row.precios;
      if (said && ok.size && !ok.has(priceCents(said))) imp.push(`Precio para revisar: dice ${said} junto a “${row.title}”, que hoy figura desde ${row.price || "sin precio"}.`);
    }
  }
  if (!pkg) mej.push("No enlaza ningún paquete o servicio.");
  if (!blog) mej.push("No enlaza otras notas del blog.");
  return { importantes: [...new Set(imp)], mejoras: [...new Set(mej)] };
}
const sePisa = (o, s) => `${s >= ALTA ? "Parece responder la misma búsqueda que" : "Tema muy cercano a"} #${o.id} “${o.title}” (${state(o)}): que cada una conteste una pregunta distinta y se enlacen.`;
const hostOf = (site) => { try { return new URL(site).hostname.replace(/^www\./, ""); } catch { return ""; } };
export async function avisosDe(db, id, site) {
  const p = await db.prepare("SELECT * FROM posts WHERE id=?").bind(id).first();
  if (!p) return { importantes: [], mejoras: [] };
  const [data, temas] = await Promise.all([siteData(db, [p]), leerTemas(db)]), v = controles(p, data, hostOf(site));
  for (const { p: o, s } of parecidas(p, temas, MEDIA, 2)) v.mejoras.push(sePisa(o, s));
  return v;
}
export async function revisarEntradas(db, a, site) {
  const ids = (Array.isArray(a.ids) ? a.ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 60);
  const lim = int(a.limite, 30, 1, 60), from = int(a.desde, 0, 0, 1e6);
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

// ---------- El mismo cambio en varias notas ----------
// Escribe directo (una sola tanda) en vez de guardar nota por nota: cada guardado completo hace unas 18 consultas y Cloudflare las limita por pedido.
// Solo cambia el contenido, así que alcanza con limpiarlo igual que el panel y guardar antes la copia de cada nota.
const MAX_VARIAS = 20;
export async function reemplazarEnVarias(db, a, { canLive, copia, by, userId }) {
  const ids = idsOf(a.ids, MAX_VARIAS);
  if (!ids.length) return { error: "Faltan los ids de las notas (de blog_listar_entradas con 'texto')." };
  const rows = (await db.prepare("SELECT * FROM posts WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all()).results;
  const by_id = new Map(rows.map((p) => [p.id, p])), si = [], no = [], st = [];
  for (const id of ids) {
    const p = by_id.get(id);
    if (!p) { no.push({ id, motivo: "No existe." }); continue; }
    if (p.published && !canLive) { no.push({ id, titulo: p.title, motivo: "Está publicada y esta clave solo puede editar borradores." }); continue; }
    const x = reemplazarTexto(p.content, a.cambios);
    if (x.error) { no.push({ id, titulo: p.title, motivo: x.error }); continue; }
    const html = sanitizeHtml(x.content);
    if (html === p.content) { no.push({ id, titulo: p.title, motivo: "Quedaría igual." }); continue; }
    si.push({ id, titulo: p.title, estado: state(p), cambios: x.n, slug: p.slug });
    st.push(...copia(db, p, by), db.prepare("UPDATE posts SET content=?, read_mins=?, updated_by=?, updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(html, Math.max(1, Math.ceil(stripTags(html).split(" ").filter(Boolean).length / 200)), userId, id));
  }
  if (a.solo_ver !== true && st.length) await db.batch(st);
  return { hecho: a.solo_ver !== true && st.length > 0, cambiadas: si, sin_cambiar: no };
}
const idsOf = (l, max) => [...new Set((Array.isArray(l) ? l : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, max);

// ---------- Publicar o programar varias ----------
const okDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d;
const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export async function publicarEntradas(db, a, site, userId) {
  const ids = idsOf(a.ids, 60), hoy = today(), desde = String(a.fecha || "").trim() || hoy;
  if (!ids.length) return { error: "Faltan los ids de las notas a publicar." };
  let real = false; try { real = okDay(desde); } catch { /* fecha imposible */ }
  if (!real) return { error: "La fecha tiene que ser YYYY-MM-DD." };
  if (desde < hoy) return { error: `Esa fecha ya pasó (hoy es ${hoy}).` };
  const porDia = a.por_dia == null ? 0 : int(a.por_dia, 0, 0, 20);
  const rows = new Map((await db.prepare("SELECT id, slug, title, content, image, image_alt, seo_title, seo_description, published, publish_date FROM posts WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all()).results.map((p) => [p.id, p]));
  const no = [];
  let cola = [];
  for (const id of ids) {
    const p = rows.get(id);
    if (!p) no.push({ id, motivos: ["No existe."] });
    else if (state(p) === "publicada") no.push({ id, titulo: p.title, motivos: ["Ya estaba publicada."] });
    else cola.push(p);
  }
  const data = await siteData(db, cola), host = hostOf(site);
  // Canibalización: no sale una nota si ya hay otra publicada (o antes en esta misma lista) para la misma búsqueda.
  if (a.con_problemas !== true && cola.length) {
    const en = (await leerTemas(db)).filter((p) => p.published), mal = [];
    for (const p of cola) { const y = parecidas(p, en, IGUAL, 1)[0]; if (y) mal.push([p, [sePisa(y.p, y.s)]]); else if (!p.published) en.push(p); }
    for (const [p, motivos] of mal) { no.push({ id: p.id, titulo: p.title, motivos }); cola = cola.filter((x) => x.id !== p.id); }
  }
  const armar = (fecha) => {
    const plan = cola.map((p, i) => ({ ...p, published: 1, publish_date: fecha(i) })), posts = new Map(data.posts);
    for (const p of plan) posts.set(p.slug, p);
    return { plan, datos: { ...data, posts } };
  };
  const sacar = (p, motivos) => { no.push({ id: p.id, titulo: p.title, motivos }); cola = cola.filter((x) => x.id !== p.id); };
  // 1) Problemas que no dependen de la fecha: se mira como si todas salieran el primer día. Sacar una puede dejar a otra con el enlace roto: se repite.
  for (let n = -1; a.con_problemas !== true && n !== cola.length;) {
    n = cola.length;
    const { plan, datos } = armar(() => desde);
    for (const p of plan) { const v = controles(p, datos, host).importantes; if (v.length) sacar(p, v); }
  }
  // 2) Con las fechas puestas (enlaces a una que sale después, eventos que para ese día ya pasaron): se saca de a una, porque las que siguen corren un lugar.
  let plan;
  for (;;) {
    const x = armar((i) => (porDia ? addDays(desde, Math.floor(i / porDia)) : desde));
    plan = x.plan;
    if (a.con_problemas === true || !porDia) break;
    let v = [];
    const mal = plan.find((p) => (v = controles(p, x.datos, host).importantes).length);
    if (!mal) break;
    sacar(mal, v);
  }
  if (a.solo_ver !== true && plan.length) await db.batch(plan.map((p) => db.prepare("UPDATE posts SET published=1, publish_date=?, updated_by=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(p.publish_date, userId, p.id)));
  return { hecho: a.solo_ver !== true && plan.length > 0, notas: plan.map((p) => ({ id: p.id, titulo: p.title, estado: state(p), fecha: p.publish_date, direccion: `${site}/blog/${p.slug}/` })), no_publicadas: no };
}

// ---------- Resultados ----------
export async function resultados(db, a, site) {
  const dias = int(a.dias, 30, 1, 180), lim = int(a.limite, 30, 1, 100), from = int(a.desde, 0, 0, 1e6);
  const corte = `-${dias} days`, antes = `-${dias * 2} days`;
  const [ps, vs, wa] = await Promise.all([
    db.prepare(`SELECT id, slug, title, category, COALESCE(NULLIF(publish_date,''), created_at) AS d FROM posts WHERE published=1 AND ${LIVE}`).all(),
    db.prepare("SELECT path, SUM(CASE WHEN day >= date('now', ?) THEN n ELSE 0 END) n, SUM(CASE WHEN day < date('now', ?) THEN n ELSE 0 END) prev FROM page_views WHERE path >= '/blog/' AND path < '/blog0' AND day >= date('now', ?) GROUP BY path").bind(corte, corte, antes).all(),
    db.prepare("SELECT page, COUNT(*) n FROM leads WHERE source='whatsapp' AND page LIKE '/blog/%' AND created_at >= date('now', ?) GROUP BY page").bind(corte).all(),
  ]);
  const v = new Map(vs.results.map((x) => [x.path, x])), w = new Map(wa.results.map((x) => [x.page, x.n]));
  const all = ps.results.map((p) => { const k = `/blog/${p.slug}/`, x = v.get(k); return { id: p.id, titulo: p.title, categoria: p.category, publicada: String(p.d || "").slice(0, 10), visitas: x?.n || 0, visitas_periodo_anterior: x?.prev || 0, toques_whatsapp: w.get(k) || 0, direccion: site + k }; });
  const ord = { visitas: (x, y) => y.visitas - x.visitas, menos_visitas: (x, y) => x.visitas - y.visitas, whatsapp: (x, y) => y.toques_whatsapp - x.toques_whatsapp || y.visitas - x.visitas,
    suben: (x, y) => (y.visitas - y.visitas_periodo_anterior) - (x.visitas - x.visitas_periodo_anterior), bajan: (x, y) => (x.visitas - x.visitas_periodo_anterior) - (y.visitas - y.visitas_periodo_anterior) }[a.orden] || ((x, y) => y.visitas - x.visitas);
  const words = wordsOf(a.buscar), sel = all.filter((p) => words.every((t) => fold(p.titulo + " " + p.direccion).includes(t))).sort((x, y) => ord(x, y) || y.id - x.id);
  const sum = (k) => sel.reduce((t, p) => t + p[k], 0), page = sel.slice(from, from + lim), next = from + page.length;
  return { dias, total: sel.length, visitas: sum("visitas"), visitas_periodo_anterior: sum("visitas_periodo_anterior"), toques_whatsapp: sum("toques_whatsapp"), sin_visitas: sel.filter((p) => !p.visitas).length, ...(next < sel.length ? { siguiente: next } : {}), notas: page };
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
