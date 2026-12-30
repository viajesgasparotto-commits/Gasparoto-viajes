// Páginas de categoría para Google (título, precios, preguntas), notas relacionadas por tema y productos retirados.
// Uso: npm run test:landing
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest as pages } from "../functions/_middleware.js";
import { onRequest as api } from "../functions/api/[[path]].js";
const db = new DatabaseSync(":memory:");
const mk = (sql, args = []) => ({ bind: (...a) => mk(sql, a), run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }) });
const env = { DB: { prepare: (s) => mk(s), batch: async (l) => { for (const x of l) await x.run(); return []; } }, SITE_URL: "https://x.test", ADMIN_PASSWORD: "clave-general-123", SITE_LANG: "pt-BR", WHATSAPP_NUMBER: "5491155551234", MP_ACCESS_TOKEN: "T", MPAR_ACCESS_TOKEN: "APP_USR-1", ASSETS: { fetch: async () => new Response("", { status: 404 }) } };
let cookie = "";
const call = async (method, path, body) => { const r = await api({ request: new Request("https://x.test/api/" + path, { method, headers: { "content-type": "application/json", cookie, "cf-connecting-ip": "10.1.1.1" }, body: body && JSON.stringify(body) }), env, params: { path: path.split("/") } }); const c = (r.headers.get("set-cookie") || "").match(/gv_admin=[\w.]+/); if (c) cookie = c[0]; return r.json(); };
await call("POST", "login", { password: "clave-general-123" }); await call("GET", "categories"); await call("POST", "categories", { kind: "packages", slug: "uruguay", label: "Uruguay" }); for (const [slug, label] of [["city-tour", "City tour"], ["show-de-tango", "Show de tango"], ["paseos", "Paseos"]]) await call("POST", "categories", { kind: "packages", slug, label });
const page = async (p) => { const r = await pages({ request: new Request("https://x.test" + p, { headers: { "user-agent": "Mozilla/5.0" } }), env, next: async () => new Response("", { status: 404 }), waitUntil: (x) => x }); return { status: r.status, to: r.headers.get("location"), h: await r.text() }; };
const add = (title, category, price, options = []) => call("POST", "packages", { title, category, price, published: 1, content: "<p>x</p>", price_old: "", meta: JSON.stringify({ kind: "servicio", options }) });
await add("Catulo", "show-de-tango", "R$ 120", [["Só show", "R$ 120", "", "Sem jantar"], ["Jantar", "R$ 1.290", "", "Com jantar"]]);
await add("Tango Porteño", "show-de-tango", "R$ 210"); const col = await add("Colonia del Sacramento", "uruguay", "R$ 580"); await add("Transfer AEP", "paseos", "R$ 90"); await add("Tigre", "paseos", "R$ 200");

// 1) Título, encabezado, precios calculados y solo lo que está publicado
let r = await page("/paquetes/categoria/show-de-tango/");
assert.match(r.h, /<title>Show de tango em Buenos Aires: preços e reserva<\/title>/); assert.match(r.h, /<h1[^>]*>Shows de tango em Buenos Aires<\/h1>/);
assert.match(r.h, /name="description" content="Compare 2 shows de tango em Buenos Aires a partir de R\$ 120/);
assert.ok(r.h.includes("vão de R$ 120 a R$ 1.290 por pessoa"), "el mínimo y el máximo salen de las opciones");
assert.ok(r.h.includes("Catulo Tango</a>: no Abasto") && !r.h.includes("Michelangelo"), "solo habla de lo publicado");
const ld = [...r.h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])["@graph"] || []);
assert.deepEqual(ld.map((x) => x["@type"]), ["CollectionPage", "ItemList", "BreadcrumbList", "FAQPage"]); assert.equal(ld[1].numberOfItems, 2);
r = await page("/paquetes/categoria/paseos/"); assert.ok(r.h.includes(">Passeios<") && !r.h.includes(">Paseos<"), "en portugués no quedan nombres en español"); assert.ok(r.h.includes("a partir de R$ 200:"), "un traslado no fija el 'a partir de'");
r = await page("/es/paquetes/categoria/uruguay/"); assert.match(r.h, /<h1[^>]*>Excursiones a Colonia del Sacramento desde Buenos Aires/); assert.ok(r.h.includes('"url":"https://x.test/es/paquetes/'), "datos estructurados en su idioma"); assert.ok(!/Perguntas|O que inclui/.test(r.h));
assert.match((await page("/en/paquetes/categoria/city-tour/")).h, /noindex/, "una categoría vacía no se indexa");
for (const u of ["/paquetes/", "/servicios/", "/es/paquetes/"]) { const h = (await page(u)).h, d = h.match(/name="description" content="([^"]*)"/)[1]; assert.ok(d.length >= 90 && d.length <= 160, `${u}: descripción de ${d.length}`); }
console.log("✓ categorías: título, precios reales, preguntas, datos estructurados e idiomas");

// 2) Producto retirado: lleva a su categoría; un borrador que nadie vio sigue en 404
const slug = db.prepare("SELECT slug FROM packages WHERE id=?").get(col.id).slug;
db.prepare("UPDATE packages SET published=0 WHERE id=?").run(col.id);
assert.equal((await page(`/paquetes/${slug}/`)).status, 404);
db.prepare("INSERT INTO page_views (path, variant, day, n) VALUES (?, '', date('now'), 1)").run(`/paquetes/${slug}/`);
r = await page(`/paquetes/${slug}/`); assert.equal(r.status, 302); assert.ok(r.to.endsWith("/paquetes/categoria/uruguay/"));
db.prepare("INSERT INTO translations (kind, ref_id, lang, slug, status, data) VALUES ('packages', ?, 'es', 'colonia-en-espanol', 'publicada', '{}')").run(col.id); // solo se cuentan las visitas de la versión en portugués
r = await page("/es/paquetes/colonia-en-espanol/"); assert.equal(r.status, 302); assert.ok(r.to.endsWith("/es/paquetes/categoria/uruguay/"), r.to);
console.log("✓ producto retirado: redirige a su categoría");

// 3) Relacionadas: por tema, y todas las notas reciben al menos un enlace
const T = ["Onde comer em Tigre", "Passeio de barco no Delta do Tigre", "Puerto de Frutos em Tigre", "Melhores parrillas", "Cortes de carne na parrilla", "Clima em janeiro", "Clima em julho", "Museu Evita"];
T.forEach((t, i) => db.prepare("INSERT INTO posts (slug,title,excerpt,content,category,published,created_at,image) VALUES (?,?,'r','<p>x</p>','tips',1,?,'')").run(t.toLowerCase().replace(/ /g, "-"), t, `2026-11-0${i + 1} 10:00:00`));
const got = new Set(); let tigre = "";
for (const { slug: s } of db.prepare("SELECT slug FROM posts").all()) { const h = (await page(`/blog/${s}/`)).h, rel = [...h.slice(h.indexOf("</article>")).matchAll(/href="\/blog\/([\w-]+)\/"/g)].map((m) => m[1]); assert.ok(!rel.includes(s)); rel.forEach((x) => got.add(x)); if (s === "onde-comer-em-tigre") tigre = rel.join(" "); }
assert.ok(/barco/.test(tigre) && /frutos/.test(tigre), "las parecidas primero: " + tigre); assert.equal(got.size, T.length, "ninguna nota queda sin enlaces");
console.log("✓ relacionadas por tema y sin notas huérfanas");

// 4) Precio total (no por persona): un transfer que cobra lo mismo de 1 a 4 pasajeros no puede decir "por pessoa"
await call("POST", "packages", { title: "Transfer Ezeiza", category: "paseos", price: "R$ 145", published: 1, content: "<p>x</p>", price_old: "R$ 200", meta: JSON.stringify({ kind: "servicio", qty: [["1", "R$ 145"], ["2", "R$ 145"], ["3", "R$ 145"], ["4", "R$ 145"], ["5", "R$ 205"]], table: [["Opção", "Preço"], ["Única", "Consultar"]] }) });
await call("POST", "packages", { title: "Dois por um", category: "paseos", price: "R$ 200", published: 1, content: "<p>x</p>", price_old: "", meta: JSON.stringify({ kind: "servicio", qty: [["1", "R$ 400"], ["2", "R$ 400"]] }) });
const s4 = (id) => db.prepare("SELECT slug FROM packages ORDER BY id DESC LIMIT 1 OFFSET ?").get(id).slug;
r = await page(`/paquetes/${s4(1)}/`); assert.ok(r.h.includes("total, até 4 pessoas"), "dice que es el total"); assert.ok(!r.h.includes(">Consultar</td>"), "sin tabla 'Consultar' cuando ya hay precio");
r = await page(`/paquetes/${s4(0)}/`); { const own = r.h.slice(r.h.indexOf('class="gvs"'), r.h.indexOf("gvs-cta")); assert.ok(own.length > 200 && !own.includes("total, até"), "un 2x1 sigue siendo por persona"); }
r = await page("/blog/categoria/vieja/pagina/3/"); assert.equal(r.status, 404); db.prepare("INSERT INTO redirects (from_path, to_path) VALUES ('/blog/categoria/vieja/', '/blog/categoria/tips/')").run();
r = await page("/blog/categoria/vieja/pagina/3/"); assert.equal(r.status, 301); assert.ok(r.to.endsWith("/blog/categoria/tips/"));
console.log("✓ precio total bien rotulado, tablas sin 'Consultar' y páginas de categorías renombradas");

// 5) Vitrina de tango: qué trae cada opción sale del panel; Réveillon aparte y, cuando pasa la fecha, desaparece solo
const { variantsOf, eventDay, notPast } = await import("../functions/lib/vitrine.js");
const V = (options, details = "", title = "x") => variantsOf({ title, price: "R$ 450", details, meta: JSON.stringify({ options }) }).map((v) => `${v.dinner ? "jantar" : "show"}/${v.drinks || "-"}/${v.transfer || "-"}`);
assert.deepEqual(V([["Somente Show", "R$ 180", "", "Show de tango. Sem jantar, bebidas ou traslado."], ["VIP", "R$ 515", "", "Jantar de 3 pratos, champagne e bebidas à vontade, show e traslado de ida e volta."]]), ["show/-/-", "jantar/free/round"]);
assert.deepEqual(V([["Cena Show", "R$ 290", "", "Jantar, vinho e cerveja à vontade no jantar e traslado de ida e volta."], ["Solo Show", "R$ 120", "", "Ingresso. Não inclui jantar."]]), ["jantar/meal/round", "show/-/-"]);
assert.deepEqual(V([], "Traslado de ida e volta (região central; Palermo com custo adicional)\nJantar gourmet de 3 etapas\n2 taças de vinho ou 1 refrigerante"), ["jantar/some/center"], "bebida limitada no se anuncia como libre");
assert.deepEqual(V([], "Jantar com menu fixo\nBebidas liberadas\nIngresso para o espetáculo"), ["jantar/free/-"], "sin traslado cargado no se promete");
assert.deepEqual(V([], "Jantar de gala\nVinhos, cerveja e refrigerantes\nTraslado conforme áreas atendidas"), ["jantar/some/zone"], "traslado con zonas: no se promete a todos");
assert.deepEqual(V([], "Ceia\nBebidas à vontade\nTraslado de ida e volta nas regiões atendidas"), ["jantar/free/zone"]); assert.deepEqual(V([], "Jantar\nTraslado"), ["jantar/-/yes"]);
const ev = (d) => ({ meta: JSON.stringify({ facts: [["Data exclusiva", d]] }) });
assert.equal(eventDay(ev("31/12/2026")), "2026-12-31"); assert.equal(notPast(ev("31/12/2020")), false); assert.equal(notPast(ev("31/12/2099")), true); assert.equal(notPast({ meta: "{}" }), true);
const addEv = (title, d) => call("POST", "packages", { title, category: "show-de-tango", price: "R$ 1200", published: 1, content: "<p>x</p>", price_old: "", details: "Ceia de gala\nTraslados de retorno às 00:30", meta: JSON.stringify({ kind: "servicio", facts: [["Data exclusiva", d]] }) });
await addEv("Ceia futura", "31/12/2099"); await addEv("Ceia passada", "31/12/2020");
for (const [u, one, din, ret] of [["", "Somente show", "Com jantar", "Traslado de volta"], ["/es", "Solo show", "Con cena", "Traslado de regreso"], ["/en", "Show only", "With dinner", "Return transfer"]]) {
  r = await page(u + "/paquetes/categoria/show-de-tango/");
  assert.ok(r.h.includes(">" + one + "<") && r.h.includes(">" + din + "<") && r.h.includes(ret), "textos de la vitrina " + (u || "pt"));
  assert.ok(r.h.includes('id="reveillon"') && r.h.includes("Ceia futura") && !r.h.includes("Ceia passada"), "evento aparte y vencido fuera " + (u || "pt"));
}
assert.ok(!(await page("/paquetes/")).h.includes("Ceia passada") && !(await page("/servicios/")).h.includes("Ceia passada"));
assert.match((await page("/paquetes/categoria/show-de-tango/")).h, /content="Compare 2 shows/, "un evento no cuenta en '2 opções a partir de'");
console.log("✓ vitrina de tango: opciones leídas del panel, idiomas y eventos con fecha");

// 6) Moneda: "$" son pesos argentinos (antes se informaban como reales a Google y al cobro) y los destinos en pesos tienen su página
const { priceCurrency } = await import("../functions/lib/seo.js"), { precio } = await import("../functions/lib/ficha.js"), { canPayPix } = await import("../functions/lib/pix.js");
for (const [t, c] of [["$ 217.000", "ARS"], ["AR$ 70.000", "ARS"], ["R$ 150", "BRL"], ["r$ 150", "BRL"], ["US$ 90", "USD"], ["U$S 90", "USD"], ["205", "BRL"], ["", "BRL"]]) assert.equal(priceCurrency({ PRICE_CURRENCY: "BRL" }, t), c, t);
assert.equal(precio("$ 70.000"), "AR$ 70.000"); assert.equal(precio("R$150"), "R$ 150"); assert.equal(precio("US$ 90"), "US$ 90"); assert.equal(precio("AR$ 5"), "AR$ 5");
assert.equal(canPayPix({ MP_ACCESS_TOKEN: "x" }, { currency: priceCurrency({}, "$ 217.000"), total: 21700000 }), false, "un precio en pesos no se cobra con Pix");
const RE = new RegExp((await import("node:fs")).readFileSync(new URL("../public/assets/moneda.js", import.meta.url), "utf8").match(/var RE = \/(.+)\/g;/)[1], "g");
assert.equal("AR$ 151.000 e R$ 150".replace(RE, "$1X"), "AR$ 151.000 e X", "el conversor no toma los pesos por reales");
const h0 = (await page("/paquetes/categoria/show-de-tango/")).h; assert.match(h0, /og:image" content="[^"]*og-tango\.jpg/); assert.match(h0, /<!--email_off--><main/);
console.log("✓ moneda en pesos, y foto al compartir");

// 6b) Catálogo por destino: tango, city tour y passeios pasan a ser subcategorías de Buenos Aires y sus páginas de Google siguen vivas
await call("POST", "categories", { kind: "packages", slug: "buenos-aires", label: "Buenos Aires" }); await call("POST", "categories", { kind: "packages", slug: "colonia-del-sacramento", label: "Colonia del Sacramento" }); await call("POST", "categories", { kind: "packages", slug: "paseos-tigre", label: "Paseos/Tigre" });
for (const [i, [s, l]] of [["shows-de-tango", "Shows de tango"], ["tigre-e-delta", "Tigre e Delta"], ["passeios", "Passeios"], ["traslados", "Traslados"]].entries()) db.prepare("INSERT INTO subcategories (parent, slug, label, sort_order) VALUES ('buenos-aires', ?, ?, ?)").run(s, l, i);
db.prepare("UPDATE packages SET category='buenos-aires', subcategory='shows-de-tango' WHERE category='show-de-tango'").run();
db.prepare("UPDATE packages SET subcategory=CASE WHEN title LIKE 'Transfer%' THEN 'traslados' WHEN title='Tigre' THEN 'tigre-e-delta' ELSE 'passeios' END, category='buenos-aires' WHERE category='paseos'").run();
db.prepare("UPDATE packages SET category='colonia-del-sacramento', published=1 WHERE category='uruguay'").run();
for (const n of ["Bariloche", "Mendoza", "Ushuaia", "El Calafate", "Rio de Janeiro", "Chile"]) { await call("POST", "categories", { kind: "packages", label: n }); await add("Tour " + n, n.toLowerCase().replace(/ /g, "-"), "R$ 100"); }
(await import("../functions/lib/edge.js")).purge();
r = await page("/paquetes/categoria/show-de-tango/"); assert.match(r.h, /<title>Show de tango em Buenos Aires: preços e reserva</); assert.match(r.h, /content="Compare 2 shows/); assert.ok(!/noindex/.test(r.h) && r.h.includes("data-subcats"));
assert.match(r.h, /<a href="\/paquetes\/categoria\/buenos-aires\/" aria-current="page">Buenos Aires</); assert.match(r.h, /<a href="\/paquetes\/categoria\/show-de-tango\/" aria-current="page">Shows de tango</);
r = await page("/paquetes/categoria/paseos/"); assert.ok(r.h.includes(">Tigre<") && !r.h.includes("Transfer AEP") && !r.h.includes(">Catulo<"), "passeios: sin traslados ni shows");
r = await page("/es/paquetes/categoria/buenos-aires/?sub=shows-de-tango"); assert.equal(r.status, 302); assert.ok(r.to.endsWith("/es/paquetes/categoria/show-de-tango/"), r.to);
r = await page("/paquetes/categoria/uruguay/"); assert.equal(r.status, 301); assert.ok(r.to.endsWith("/paquetes/categoria/colonia-del-sacramento/"));
r = await page("/paquetes/categoria/colonia-del-sacramento/"); assert.match(r.h, /<h1[^>]*>Colonia del Sacramento saindo de Buenos Aires</);
r = await page("/paquetes/categoria/paseos-tigre/"); assert.ok(r.to.endsWith("/buenos-aires/?sub=tigre-e-delta")); assert.equal((await page("/paquetes/categoria/buenos-aires/?sub=tigre-e-delta")).status, 200);
r = await page("/sitemap.xml"); assert.ok(r.h.includes("/categoria/show-de-tango/") && r.h.includes("/categoria/paseos/") && !r.h.includes("/categoria/uruguay/") && !r.h.includes("/categoria/city-tour/"));
for (const u of ["", "/es", "/en"]) { const h = (await page(u + "/paquetes/")).h, nav = (h.match(/<nav class="tw-dest".*?<\/nav>/) || [""])[0]; assert.ok((nav.match(/<a /g) || []).length > 7 && /aria-current="page">(Tudo|Todo|Todos|Todas|All)</.test(nav), "todos los destinos a la vista " + u); }
console.log("✓ catálogo por destino: páginas de venta vivas, redirecciones, sitemap y fila de destinos");

// 7) Aviso a Bing: solo desde el sitio real, solo páginas de contenido, y la clave coincide con su archivo
const { avisarBuscadores, INDEXNOW_KEY } = await import("../functions/lib/indexnow.js"), f0 = globalThis.fetch; let sent = [];
assert.equal((await import("node:fs")).readFileSync(new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url), "utf8"), INDEXNOW_KEY);
globalThis.fetch = async (u, o) => { sent.push([String(u), JSON.parse(o.body)]); return new Response("", { status: 202 }); };
const E1 = { SITE_URL: "https://sitio.test" };
assert.equal(await avisarBuscadores(E1, "https://abc.pages.dev", ["/blog/a/"]), false); assert.equal(await avisarBuscadores(E1, "https://sitio.test", ["/admin/", "/blog/"]), false); assert.equal(sent.length, 0);
assert.equal(await avisarBuscadores(E1, "https://sitio.test", ["/blog/a/", "/blog/a/", "/paquetes/b/"]), true); assert.deepEqual(sent[0][1].urlList, ["https://sitio.test/blog/a/", "https://sitio.test/paquetes/b/"]);
globalThis.fetch = async () => { throw new Error("caído"); }; assert.equal(await avisarBuscadores(E1, "https://sitio.test", ["/blog/a/"]), false, "si falla no rompe el guardado"); globalThis.fetch = f0;
console.log("✓ aviso instantáneo a Bing");
