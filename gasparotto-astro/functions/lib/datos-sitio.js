// Consultas a la base que usan las páginas públicas: tarjetas, relacionados, buscador del blog, categorías y conteos.
// Todo lo que se repite en cada visita pasa por memoize (edge.js); el panel lo limpia al guardar.
import { listCategories, catPath } from "./categories.js";
import { SITE } from "./site.js";
import { memoize } from "./edge.js";
import { notasPara, paraNota, temaDe } from "./notas.js";
import { interes, perfilar, recomendar, senales } from "./recomendar.js";

// Lista de filas (vacía si no hay base o falla la consulta: una página nunca se cae por esto).
export const rows = async (env, sql, ...b) => (env.DB ? await env.DB.prepare(sql).bind(...b).all().then((r) => r.results).catch(() => []) : []);
// Notas ya publicadas: sin fecha, o con fecha de hoy o anterior en Buenos Aires.
export const LIVE = "(publish_date='' OR publish_date<=date('now','-3 hours'))";

const POST_CARD_COLS = "id,slug,title,excerpt,image,image_alt,category,publish_date,created_at,read_mins,CASE WHEN read_mins>0 THEN 0 ELSE LENGTH(content) END AS content_len";
const POST_KEY = "COALESCE(NULLIF(publish_date,''),created_at)";

// Palabras que están en casi todas las notas o no dicen de qué trata.
const STOP = new Set("buenos aires argentina argentino argentinos argentinas para como onde quando qual quais quanto mais melhor melhores guia dicas completo vale pena fazer saindo ficar visita preco precos horario horarios com sem dos das uma por que nao esta seus sua entre sobre desde los las una del con sin".split(" "));
const temas = (s) => [...new Set(s.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w) && !/^20\d\d$/.test(w)).map((w) => w.replace(/s$/, "")))];

// Índice liviano de las notas publicadas (dirección, título, categoría y palabras del tema), del más viejo al más nuevo.
// Si cambia la forma de lo guardado, cambiar también la clave ("postidx3"): el caché sigue teniendo lo que guardó la versión anterior.
// Las palabras se calculan acá, una vez cada 30 min y compartidas entre instancias: hacerlo en cada visita gastaba casi todo el
// tiempo de procesador que Cloudflare permite por pedido, y con muchas visitas juntas algunas respondían 503.
export const postIndex = (env) => memoize("postidx3", 1800e3, async () => {
  const list = await rows(env, `SELECT id,slug,title,category FROM posts WHERE published=1 AND ${LIVE} ORDER BY id`);
  const plain = foldText(list.map((x) => `${x.slug} ${x.title}`.replace(/\n/g, " ")).join("\n")).split("\n");
  return list.map((x, i) => { const { z, k } = temaDe(plain[i]); return { ...x, w: temas(plain[i]), z, k }; });
}, (v) => v.length > 0, true);

// "Seguí leyendo": las que se eligieron a mano en el panel y, si no hay (o ya no están publicadas), las dos más parecidas por tema
// (palabras en común del título, las raras pesan más) y la nota que le sigue en su categoría. Esa tercera arma una cadena: así toda nota
// recibe al menos un enlace y ninguna queda suelta para Google. Solo se leen las 3 tarjetas que se muestran.
export async function relatedFor(env, p) {
  const get = async (ids) => {
    const got = ids.length ? await rows(env, `SELECT ${POST_CARD_COLS} FROM posts WHERE published=1 AND id != ? AND ${LIVE} AND id IN (${ids.map(() => "?").join(",")})`, p.id, ...ids) : [];
    const byId = new Map(got.map((x) => [x.id, x]));
    return ids.map((i) => byId.get(i)).filter(Boolean).slice(0, 3);
  };
  const manual = await get(String(p.related_ids || "").split(",").map(Number).filter(Boolean).slice(0, 30)); // con 30 alcanza para saltear las que ya no están publicadas
  if (manual.length) return manual;
  // Las recomendadas son un agregado: si algo falla, la nota se muestra igual, sin ellas.
  try {
    const all = await postIndex(env), mine = all.find((x) => x.id === p.id)?.w || temas(foldText(`${p.slug} ${p.title}`));
    const rest = all.filter((x) => x.id !== p.id);
    if (!rest.length) return [];
    const peso = mine.map((k) => { let n = 0; for (const x of rest) if (x.w.includes(k)) n++; return n ? Math.log(1 + rest.length / n) : 0; });
    const best = rest.map((x) => { let s = x.category === p.category ? 0.5 : 0; mine.forEach((k, i) => { if (peso[i] && x.w.includes(k)) s += peso[i]; }); return [s, x.id]; }).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, 4).map((r) => r[1]);
    const same = all.filter((x) => x.category === p.category && x.id !== p.id), next = same.find((x) => x.id > p.id) || same[0];
    const two = best.filter((i) => i !== next?.id).slice(0, next ? 2 : 3);
    return get(next ? [...two, next.id] : two);
  } catch (e) { console.error("relacionadas:", e?.message); return []; }
}

// Nota anterior (más vieja) y siguiente (más nueva) en el orden del blog. Usa el índice posts_order: una lectura por lado, sin importar cuántas notas haya.
export async function adjacentFor(env, p) {
  const key = String(p.publish_date || p.created_at || "");
  if (!key || !env.DB) return null;
  const base = `SELECT slug,title FROM posts WHERE published=1 AND ${LIVE}`;
  // Rango sobre la fecha (<= / >=) para que el índice arranque en esta nota; con "< ? OR (= ? AND id <)" SQLite recorría desde la punta.
  const [older, newer] = await Promise.all([
    rows(env, `${base} AND ${POST_KEY} <= ? AND NOT (${POST_KEY} = ? AND id >= ?) ORDER BY ${POST_KEY} DESC, id DESC LIMIT 1`, key, key, p.id),
    rows(env, `${base} AND ${POST_KEY} >= ? AND NOT (${POST_KEY} = ? AND id <= ?) ORDER BY ${POST_KEY} ASC, id ASC LIMIT 1`, key, key, p.id),
  ]);
  return { older: older[0] || null, newer: newer[0] || null };
}

// Buscador del blog: sin acentos ni mayúsculas ("iguazu" encuentra "Iguazú"). Busca en título, bajada y descripción SEO (no en el texto completo, para que el costo no crezca con el largo de las notas).
const FOLD_FROM = "áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ", FOLD_TO = "aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn";
const sqlFold = (expr) => `LOWER(${[...FOLD_FROM].reduce((e, ch, i) => `REPLACE(${e},'${ch}','${FOLD_TO[i]}')`, expr)})`;
const foldText = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const likeEsc = (w) => w.replace(/[\\%_]/g, "\\$&");
const SEARCH_MAX = 24;
export async function searchPosts(env, q) {
  const words = [...new Set(foldText(q).split(/\s+/).filter((w) => w.length >= 2))].slice(0, 5);
  if (!words.length || !env.DB) return [];
  const like = words.map((w) => `%${likeEsc(w)}%`);
  const sql = `SELECT ${POST_CARD_COLS.replace("CASE WHEN read_mins>0 THEN 0 ELSE LENGTH(content) END AS content_len", "content_len")}, (${words.map(() => "CASE WHEN ht LIKE ? ESCAPE '\\' THEN 3 ELSE 0 END").join(" + ")}) AS score
    FROM (SELECT id,slug,title,excerpt,image,image_alt,category,publish_date,created_at,read_mins, CASE WHEN read_mins>0 THEN 0 ELSE LENGTH(content) END AS content_len,
      ${sqlFold("title")} AS ht, ${sqlFold("title||' '||COALESCE(excerpt,'')||' '||COALESCE(seo_description,'')")} AS hay
      FROM posts WHERE published=1 AND ${LIVE})
    WHERE ${words.map(() => "hay LIKE ? ESCAPE '\\'").join(" AND ")}
    ORDER BY score DESC, ${POST_KEY} DESC, id DESC LIMIT ${SEARCH_MAX}`;
  return rows(env, sql, ...like, ...like);
}

// Columnas que usan las tarjetas de paquete (pkgCard, traducción y tipo/horarios salen de meta): sin el contenido HTML,
// que es lo más pesado de cada fila y las tarjetas no muestran.
export const PKG_CARD_COLS = "id, slug, title, excerpt, image, image_alt, meta, price, price_old, booking_enabled, category, featured, created_at";
// Índice liviano de los productos para las sugerencias (recomendar.js). La base separa lo poco que hace falta del "meta" y se guarda 1 hora;
// las tarjetas que se muestran se leen aparte, solo esas y solo si siguen publicadas. No volver a leer acá los productos enteros: daba 503.
const MJ = (k) => `CASE WHEN json_valid(meta) THEN json_extract(meta,'$.${k}') END ${k}`;
export const perfiles = (env) => memoize("perfiles", 3600e3, () => env.DB.prepare(`SELECT id, slug, title, price, category, subcategory, booking_enabled, featured, ${MJ("kind")}, ${MJ("parts")}, ${MJ("facts")} FROM packages WHERE published=1 ORDER BY id`).all().then((r) => perfilar(r.results || [])), (v) => v.length > 0, true);
const tarjetas = async (env, l) => {
  if (!l.length) return [];
  const got = new Map((await rows(env, `SELECT ${PKG_CARD_COLS} FROM packages WHERE published=1 AND id IN (${l.map(() => "?").join(",")})`, ...l.map((x) => x.id))).map((x) => [x.id, x]));
  return l.map((x) => got.get(x.id)).filter(Boolean);
};
// Se piden 6 y después se sacan los que la ficha ya muestra arriba (servicios incluidos / paquetes que lo contienen).
export const relatedPkgRows = async (env, p) => {
  try { const list = await perfiles(env); return await tarjetas(env, recomendar(p, list, await senales(env, list), 6, Math.floor(Date.now() / 216e5))); } catch { return []; }
};
// Paseos al final de una nota, según su lugar y tema (notas.js). Si algo falla, los destacados de siempre.
export const pkgsParaNota = async (env, p) => {
  try { const list = await perfiles(env), t = await tarjetas(env, paraNota(p, list, await senales(env, list), new Date(Date.now() - 108e5).toISOString().slice(0, 10))); if (t.length) return t; } catch { /* sin perfiles */ }
  return rows(env, `SELECT ${PKG_CARD_COLS} FROM packages WHERE published=1 ORDER BY featured DESC, created_at DESC, id DESC LIMIT 3`);
};
// Notas del blog para la ficha de un producto (solo en portugués).
export const notasDeFicha = async (env, p) => {
  try { const [list, idx] = await Promise.all([perfiles(env), postIndex(env)]), x = list.find((y) => y.id === p.id); return x ? notasPara(x, idx) : []; } catch { return []; }
};
// "Para você" (public/assets/interes.js): la lista viene del navegador; se aceptan solo claves con forma conocida.
export const paraVos = async (env, txt, loc) => {
  try {
    const keys = String(txt).slice(0, 600).split(",").slice(0, 10).filter((k) => /^(?:[pb]:[\w-]{1,120}|c:[\w-]{1,80}(?:\/[\w-]{1,80})?|q:[\p{L}\p{N} ]{3,30})$/u.test(k));
    if (!keys.length) return [];
    const list = await perfiles(env), pt = new Map(loc(list).map((x, i) => [x.slug, list[i].slug])); // direcciones traducidas → la original
    return loc(await tarjetas(env, interes(keys.map((k) => (/^[pb]:/.test(k) ? k.slice(0, 2) + (pt.get(k.slice(2)) || k.slice(2)) : k)), list, await senales(env, list))));
  } catch { return []; }
};
export const pickRelated = (list, skip = []) => list.filter((x) => !skip.includes(x.slug)).slice(0, 3);
// Cantidad de elementos publicados por categoría: en el sitio solo se muestran las categorías con contenido.
export async function liveCounts(db) {
  // Se guardan las filas (no el Map) para poder compartirlas entre instancias por el caché del datacenter.
  const rows = await memoize("counts", 600e3, async () => (await db.prepare(`SELECT kind, category, COUNT(*) n FROM (SELECT 'posts' kind, category FROM posts WHERE published=1 AND ${LIVE} UNION ALL SELECT 'packages', category FROM packages WHERE published=1) GROUP BY kind, category`).all().catch(() => ({ results: [] }))).results || [], (v) => v.length > 0, true);
  return new Map(rows.map((r) => [r.kind + ":" + r.category, r.n]));
}
// Todas las categorías (las dos clases): se leen en cada página, así que se guardan 60 s como el conteo.
export const allCats = (db) => memoize("cats", 600e3, () => listCategories(db), (v) => Array.isArray(v) && v.length > 0, true);
export const publicCats = (cats, counts, kind, keep = "") => cats.filter((c) => c.kind === kind && (counts.get(kind + ":" + c.slug) || c.slug === keep));
// Página de venta que toma los productos de otra categoría (SITE.vistas), o null si la categoría tiene los suyos.
export const vistaDe = (slug, counts) => { const v = (SITE.vistas || {})[slug]; return v && !counts.get("packages:" + slug) && counts.get("packages:" + v.category) ? v : null; };
// Dirección de una subcategoría: su página de venta si la tiene (la que está en Google); si no, el filtro ?sub=.
export const subPath = (cat, sub, counts) => {
  if (sub === "traslados") return "/traslados/"; // tienen página propia
  const own = Object.keys(SITE.vistas || {}).find((s) => { const v = vistaDe(s, counts); return v && v.category === cat && v.subs?.[0] === sub; });
  return own ? `/paquetes/categoria/${own}/` : `/paquetes/categoria/${cat}/?sub=${encodeURIComponent(sub)}`;
};
export const toChips = (kind, list) => list.map((c) => ({ label: c.label, path: catPath(kind, c) }));
