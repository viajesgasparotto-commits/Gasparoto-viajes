// Caché de lecturas para no ir a D1 en cada visita.
//  1) memoize(): guarda el resultado de una consulta unos segundos. Dos niveles: memoria de la instancia y, si se le pasa
//     shared, el caché de Cloudflare del datacenter (lo comparten todas las instancias: Cloudflare arranca instancias nuevas
//     todo el tiempo y cada una, sin esto, volvía a leer todo de D1).
//  2) edgeGet/edgePut: guarda el HTML ya armado de las páginas públicas en el caché de Cloudflare (por datacenter) EDGE_TTL segundos.
// Las visitas se siguen contando (recordView corre igual con el caché) y el panel limpia lo suyo al guardar (purge()).
export const EDGE_TTL = 60;
// Solo páginas de contenido (índice y notas del blog, paquetes, listados), en los tres idiomas. La portada no entra: lleva cookie de A/B por visitante.
export const EDGE_RE = /^\/(?:(?:es|en)\/)?(?:blog|paquetes|servicios)\/(?:[^./]+\/)*$/;
// Parámetros que agregan los anuncios y las redes (Meta, Google, TikTok…): no cambian la página, así que no impiden usar el caché.
// Cualquier otro (?categoria=, ?q=, ?tipo=…) sí: esa página se arma siempre.
const TRACKING = /^(?:utm_\w+|fbclid|gclid|gbraid|wbraid|dclid|msclkid|ttclid|twclid|li_fat_id|igshid|igsh|mc_cid|mc_eid|_ga|_gl|srsltid|ref)$/i;
export const onlyTracking = (url) => [...url.searchParams.keys()].every((k) => TRACKING.test(k));
export const edgeable = (request, url) => request.method === "GET" && EDGE_RE.test(url.pathname) && onlyTracking(url);

const store = () => (typeof caches !== "undefined" && caches.default) || null;
const keyOf = (origin, path) => new Request(origin + path, { method: "GET" });

// Origen del sitio para las claves compartidas (lo fija el middleware en cada pedido).
let origin0 = "";
export const setOrigin = (o) => { if (o) origin0 = o; };
const MEMO_PATH = "/__memo/v1/";
// Claves compartidas conocidas: purge() las borra aunque esta instancia todavía no las haya usado.
const SHARED = new Set(["counts", "home", "clientes", "i18n-rows", "cats", "cards"]);

const memo = new Map();
export async function memoize(key, ttlMs, fn, keep = (v) => v != null, shared = false) {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.v;
  const c = shared && origin0 ? store() : null;
  if (c) {
    SHARED.add(key);
    try {
      const r = await c.match(keyOf(origin0, MEMO_PATH + key));
      if (r) {
        const { at, v } = await r.json();
        if (Date.now() - at < ttlMs) { memo.set(key, { at, v }); return v; }
      }
    } catch { /* el caché es opcional */ }
  }
  const v = await fn();
  if (keep(v)) { // un resultado vacío (por ejemplo, la base caída) no se guarda
    const at = Date.now();
    memo.set(key, { at, v });
    if (c) {
      try {
        await c.put(keyOf(origin0, MEMO_PATH + key), new Response(JSON.stringify({ at, v }), { headers: { "content-type": "application/json", "cache-control": `public, max-age=${Math.ceil(ttlMs / 1000)}` } }));
      } catch { /* el caché es opcional */ }
    }
  }
  return v;
}
export const clearMemo = () => memo.clear();

// Tareas "como mucho una vez cada N ms" en todo el datacenter (no por instancia): true si le toca a este pedido.
const ticks = new Map();
export async function sharedTick(key, ms) {
  if (Date.now() - (ticks.get(key) || 0) < ms) return false;
  ticks.set(key, Date.now());
  const c = origin0 ? store() : null;
  if (!c) return true;
  const k = keyOf(origin0, MEMO_PATH + "tick-" + key);
  try {
    if (await c.match(k)) return false;
    await c.put(k, new Response("1", { headers: { "cache-control": `public, max-age=${Math.ceil(ms / 1000)}` } }));
  } catch { /* sin caché: corre igual, como antes */ }
  return true;
}

export async function edgeGet(url) {
  try { return (await store()?.match(keyOf(url.origin, url.pathname))) || null; } catch { return null; }
}
export async function edgePut(url, res) {
  const c = store();
  if (!c || res.status !== 200 || res.headers.has("set-cookie") || !/text\/html/i.test(res.headers.get("content-type") || "")) return;
  const h = new Headers(res.headers);
  h.set("cache-control", `public, max-age=${EDGE_TTL}`);
  try { await c.put(keyOf(url.origin, url.pathname), new Response(res.clone().body, { status: 200, headers: h })); } catch { /* el caché es opcional */ }
}
// Tras guardar algo en el panel: limpia las lecturas guardadas (en memoria y, en este datacenter, las compartidas)
// y las páginas indicadas, también su versión en español y en inglés cuando la dirección es la misma.
export async function purge(origin, paths = []) {
  clearMemo();
  const c = store();
  if (!c) return;
  const all = new Set();
  for (const p of paths) { all.add(p); if (/^\/(?:blog|paquetes|servicios)\//.test(p)) { all.add("/es" + p); all.add("/en" + p); } }
  for (const k of SHARED) all.add(MEMO_PATH + k);
  await Promise.all([...all].map((p) => c.delete(keyOf(origin, p)).catch(() => {})));
}
