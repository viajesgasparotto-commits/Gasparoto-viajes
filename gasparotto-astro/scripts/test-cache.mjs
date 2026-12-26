// Caché de lecturas y de páginas públicas (functions/lib/edge.js): visitas contadas igual, 2ª visita sin lecturas, el panel limpia al guardar.
// Uso: npm run test:cache   (Node 22+ por node:sqlite)
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
// Caché de Cloudflare simulado
const store = new Map();
globalThis.caches = { default: {
  match: async (r) => { const x = store.get(r.url); return x ? new Response(x.body, { status: x.status, headers: x.headers }) : undefined; },
  put: async (r, res) => { store.set(r.url, { body: await res.text(), status: res.status, headers: [...res.headers] }); },
  delete: async (r) => store.delete(r.url) } };
const { BUILD } = await import("../functions/lib/assets-version.js");
const K = (p) => `https://x.test/__cache/${BUILD}${p}`; // clave de una página guardada
const { onRequest } = await import("../functions/_middleware.js");
const { onRequest: api } = await import("../functions/api/[[path]].js");
const { ensureSchema } = await import("../functions/lib/schema.js");
const db = new DatabaseSync(":memory:"); let queries = 0;
const mk = (sql, args = []) => ({ bind: (...a) => mk(sql, a),
  run: async () => { queries++; const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
  first: async () => { queries++; return db.prepare(sql).get(...args) ?? null; },
  all: async () => { queries++; return { results: db.prepare(sql).all(...args) }; } });
const D1 = { prepare: (s) => mk(s), batch: async (l) => { for (const x of l) await x.run(); return []; } };
await ensureSchema(D1);
const slug = db.prepare("SELECT slug FROM categories WHERE kind='posts'").get().slug;
for (let i = 1; i <= 23; i++) db.prepare("INSERT INTO posts(slug,title,excerpt,content,category,published,created_at) VALUES(?,?,?,?,?,1,?)").run("n"+i, "Nota "+i, "ex", "<p>texto</p>", slug, `2026-01-${String(i).padStart(2,"0")}`);
const shell = '<html lang="es"><head><title>x</title></head><body><main></main></body></html>';
const env = { DB: D1, SITE_URL: "https://x.test", ADMIN_PASSWORD: "clave-general-123", ASSETS: { fetch: async () => new Response(shell, { headers: { "content-type": "text/html" } }) } };
const get = async (p, ua = "Mozilla/5.0") => onRequest({ request: new Request("https://x.test" + p, { headers: { "user-agent": ua } }), env, next: async () => new Response("n", { status: 404 }) });
const views = () => db.prepare("SELECT COALESCE(SUM(n),0) n FROM page_views WHERE path=?").get("/blog/n5/").n;

let r = await get("/blog/n5/"); assert.equal(r.status, 200); assert.equal(r.headers.get("x-edge-cache"), null);
assert.equal(r.headers.get("cache-control"), "no-cache, must-revalidate");
await new Promise((ok) => setTimeout(ok, 20));
const q1 = queries; r = await get("/blog/n5/"); await new Promise((ok) => setTimeout(ok, 20));
assert.equal(r.headers.get("x-edge-cache"), "HIT"); assert.equal(r.headers.get("cache-control"), "no-cache, must-revalidate");
assert.equal(queries - q1 <= 2, true, "HIT: solo la escritura de la visita, sin lecturas (hizo " + (queries - q1) + ")");
console.log("✓ segunda visita sale del caché con", queries - q1, "consulta(s) (la de contar la visita)");
assert.equal(views(), 2); console.log("✓ las 2 visitas quedaron contadas (una desde el caché)");
r = await get("/blog/"); const a = queries; await get("/blog/pagina/2/"); await get("/blog/pagina/3/");
console.log("✓ conteo guardado: /blog/pagina/2/ y /3/ hicieron", queries - a, "consultas en total (sin cache de página, con conteo guardado)");
// Panel: guardar una entrada limpia el caché
const login = await api({ request: new Request("https://x.test/api/login", { method: "POST", headers: { "content-type": "application/json", origin: "https://x.test", "sec-fetch-site": "same-origin" }, body: JSON.stringify({ password: "clave-general-123" }) }), env, params: { path: ["login"] } });
const ck = (login.headers.get("set-cookie") || "").match(/gv_admin=[\w.]+/)?.[0]; assert.ok(ck, "login");
assert.ok(store.has(K("/blog/n5/"))); 
const up = await api({ request: new Request("https://x.test/api/posts/5", { method: "PUT", headers: { "content-type": "application/json", cookie: ck, origin: "https://x.test", "sec-fetch-site": "same-origin" }, body: JSON.stringify({ slug: "n5", title: "Nota 5 editada", content: "<p>nuevo</p>", category: slug, published: 1 }) }), env, params: { path: ["posts", "5"] } });
console.log("PUT", up.status);
assert.ok(!store.has(K("/blog/n5/")), "la página editada se limpió del caché");
r = await get("/blog/n5/"); assert.equal(r.headers.get("x-edge-cache"), null); assert.match(await r.text(), /Nota 5 editada/);
console.log("✓ al editar en el panel, la entrada se ve nueva de inmediato");
r = await get("/blog/pagina/4/"); assert.equal(r.status, 404); console.log("✓ página inexistente sigue dando 404 y no se guarda");
assert.ok(!store.has(K("/blog/pagina/4/")));
// A/B de la portada: la visita queda contada con su variante (antes se guardaba sin variante y el panel mostraba 0 visitas por variante).
const ga = (ck) => onRequest({ request: new Request("https://x.test/", { headers: { "user-agent": "Mozilla/5.0", cookie: ck } }), env, next: async () => new Response("n", { status: 404 }) });
r = await ga("gv_ab=b"); assert.equal(r.status, 200); await ga("gv_ab=a"); await ga("gv_ab=b"); await new Promise((ok) => setTimeout(ok, 20));
const byV = Object.fromEntries(db.prepare("SELECT variant, SUM(n) n FROM page_views WHERE path='/' GROUP BY variant").all().map((x) => [x.variant, x.n]));
assert.deepEqual([byV.a, byV.b, byV[""]], [1, 2, undefined], JSON.stringify(byV));
console.log("✓ portada: cada visita se cuenta con su variante del A/B");

// Fotos en varios tamaños: prendido salvo IMG_RESIZE=0, y solo para /media/ (no toca imágenes externas ni las que ya traen srcset)
{
  const { responsiveImgs } = await import("../functions/lib/html.js");
  const h = '<img src="/media/a-1.webp" alt="x" loading="lazy"><img src="https://x.test/b.jpg"><img src="/media/c.jpg" srcset="/media/c.jpg 1x">';
  assert.equal(responsiveImgs(h, { IMG_RESIZE: "0" }), h, "con IMG_RESIZE=0 no cambia nada");
  const out = responsiveImgs(h, {});
  assert.ok(out.includes('srcset="/cdn-cgi/image/width=480,quality=80,format=auto/media/a-1.webp 480w, /cdn-cgi/image/width=800,quality=80,format=auto/media/a-1.webp 800w'));
  assert.ok(out.includes('sizes="(max-width: 768px) 100vw, 800px" alt="x" loading="lazy">'));
  assert.ok(out.includes('<img src="https://x.test/b.jpg">') && out.includes('<img src="/media/c.jpg" srcset="/media/c.jpg 1x">'));
  console.log("✓ fotos en varios tamaños (prendido por defecto, IMG_RESIZE=0 lo apaga, solo /media/)");
}

// Parámetros de anuncios (?fbclid=, ?utm_…) usan el caché; los que cambian la página (?q=, ?categoria=) no.
{
  r = await get("/blog/n7/"); await new Promise((ok) => setTimeout(ok, 20));
  r = await get("/blog/n7/?fbclid=abc123&utm_source=ig"); assert.equal(r.headers.get("x-edge-cache"), "HIT", "con fbclid/utm sale del caché");
  assert.doesNotMatch(await r.text(), /abc123/);
  r = await get("/blog/?q=nota"); assert.equal(r.headers.get("x-edge-cache"), null, "el buscador se arma siempre");
  const { edgeable } = await import("../functions/lib/edge.js");
  const ok = (p) => edgeable(new Request("https://x.test" + p), new URL("https://x.test" + p));
  assert.ok(ok("/es/blog/una-nota/") && ok("/en/paquetes/classic-city-tour/") && ok("/paquetes/?gclid=1"));
  assert.ok(!ok("/") && !ok("/es/") && !ok("/paquetes/?tipo=servicio") && !ok("/blog/?q=x&fbclid=1") && !ok("/api/fx"));
  console.log("✓ anuncios (?fbclid, ?utm_…) y páginas en español/inglés usan el caché; buscador y filtros no");
}
// Lecturas compartidas entre instancias: una instancia nueva (memoria vacía) toma el dato del caché del datacenter sin ir a D1.
{
  const { memoize, clearMemo, setOrigin, purge, sharedTick } = await import("../functions/lib/edge.js");
  setOrigin("https://x.test"); let n = 0;
  const f = () => memoize("prueba-k", 60e3, async () => { n++; return [{ slug: "a" }]; }, (v) => v.length > 0, true);
  await f(); clearMemo(); const v = await f();
  assert.equal(n, 1, "la segunda instancia no volvió a leer"); assert.deepEqual(v, [{ slug: "a" }]);
  await purge("https://x.test", []); await f(); assert.equal(n, 2, "al guardar en el panel se vuelve a leer");
  let m = 0; const g = () => memoize("vacio", 60e3, async () => { m++; return []; }, (x) => x.length > 0, true);
  await g(); clearMemo(); await g(); assert.equal(m, 2, "un resultado vacío no se guarda");
  assert.equal(await sharedTick("t1", 60e3), true); assert.equal(await sharedTick("t1", 60e3), false);
  console.log("✓ lecturas compartidas entre instancias (y se limpian al guardar); tareas por minuto una sola vez por datacenter");
}

// Copia vencida: la nota se entrega al instante y se renueva por detrás; un producto vencido (precio) se arma de nuevo; una nota despublicada se borra.
{
  const jobs = [], ask = async (p) => { const x = await onRequest({ request: new Request("https://x.test" + p, { headers: { "user-agent": "Mozilla/5.0" } }), env, next: async () => new Response("n", { status: 404 }), waitUntil: (j) => jobs.push(j) }); const h = await x.text(); await Promise.allSettled(jobs.splice(0)); return { e: x.headers.get("x-edge-cache"), at: x.headers.get("x-edge-at"), s: x.status, h }; };
  const vencer = (p, s) => { const x = store.get(K(p)); x.headers = x.headers.map(([k, v]) => [k, k === "x-edge-at" ? String(Date.now() - s * 1000) : v]); };
  await ask("/blog/n9/"); assert.equal((await ask("/blog/n9/")).e, "HIT");
  db.prepare("UPDATE posts SET title='Nota 9 nueva' WHERE slug='n9'").run(); vencer("/blog/n9/", 900);
  let x = await ask("/blog/n9/"); assert.equal(x.e, "STALE"); assert.equal(x.at, null, "no se filtra la marca interna"); assert.ok(!x.h.includes("Nota 9 nueva"));
  x = await ask("/blog/n9/"); assert.equal(x.e, "HIT"); assert.ok(x.h.includes("Nota 9 nueva"), "se renovó por detrás");
  vencer("/blog/n9/", 5000); assert.equal((await ask("/blog/n9/")).e, null, "muy vieja: se arma de nuevo");
  await ask("/paquetes/"); vencer("/paquetes/", 400); assert.equal((await ask("/paquetes/")).e, null, "un listado con precios nunca se entrega vencido");
  await ask("/blog/n10/"); db.prepare("UPDATE posts SET published=0 WHERE slug='n10'").run(); vencer("/blog/n10/", 900);
  await ask("/blog/n10/"); assert.equal((await ask("/blog/n10/")).s, 404, "despublicada: la copia se borra");
  const { responsiveImgs } = await import("../functions/lib/html.js");
  const o = responsiveImgs('<link rel="preload" as="image" href="/media/a.jpg" fetchpriority="high"><img src="/media/a.jpg">', {});
  const [a, b] = [o.match(/imagesrcset="([^"]+)" imagesizes="([^"]+)"/), o.match(/ srcset="([^"]+)" sizes="([^"]+)"/)];
  assert.deepEqual([a[1], a[2]], [b[1], b[2]], "el pedido anticipado y la foto eligen el mismo archivo (si no, se baja dos veces)");
  console.log("✓ copias vencidas (notas sí, precios no) y foto principal pedida una sola vez");
}
