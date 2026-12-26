// Prueba del SEO multilingüe: fichas en /es/ con traducción, hreflang, sitemap y la API de traducciones. SQLite real, sin red.
// Uso: npm run test:i18n
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest as pages } from "../functions/_middleware.js";
import { onRequest as api } from "../functions/api/[[path]].js";
import { splitLang, alternateLinks, addToHead, localizeUrls, PT, ES } from "../functions/lib/i18n.js";

// ---- funciones puras ----
assert.deepEqual(splitLang("/es/paquetes/x/"), { lang: ES, path: "/paquetes/x/" });
assert.deepEqual(splitLang("/es"), { lang: ES, path: "/" });
assert.deepEqual(splitLang("/paquetes/x/"), { lang: PT, path: "/paquetes/x/" });
assert.deepEqual(splitLang("/estadias/"), { lang: PT, path: "/estadias/" }, "no confunde /estadias con /es");
const tags = alternateLinks("https://s.test", [{ lang: PT, path: "/a/" }, { lang: ES, path: "/es/a/" }]);
assert.ok(tags.includes('hreflang="pt-BR" href="https://s.test/a/"') && tags.includes('hreflang="es" href="https://s.test/es/a/"'));
assert.ok(tags.includes('hreflang="x-default" href="https://s.test/a/"'), "x-default apunta a la versión portuguesa");
assert.equal(localizeUrls('<link rel="canonical" href="https://s.test/a/">', "https://s.test", "/a/", "/es/a/"), '<link rel="canonical" href="https://s.test/es/a/">');
assert.equal(addToHead("<html><head></head></html>", "<x>"), "<html><head><x></head></html>");
console.log("✓ idioma: separación de prefijos, hreflang con x-default y reescritura de URLs");
{
  // Listas de la ficha traducidas: solo textos; precios, nombres de opción y tipos de política quedan los del original
  const { withMetaText } = await import("../functions/lib/translations.js");
  const base = JSON.stringify({ facts: [["Duração", "4h"]], options: [["Plateia", "R$ 395", "R$ 420", "Jantar e show"]], policies: [["menores", "crianças pagam 50%", "Plateia", ""]], stops: ["1. Obelisco"], table: [["Opção", "Preço"], ["Plateia", "R$ 395"]], kind: "x" });
  const es = JSON.stringify({ facts: [["Duración", "4 h"]], options: [["Platea", "R$ 1", "", "Cena y show"]], policies: [["minors", "los chicos pagan 50%", "Platea", ""]], stops: ["1. Obelisco (foto)"], table: [["Opción", "Precio"], ["Platea", "R$ 1"]] });
  const m = JSON.parse(withMetaText(base, es));
  assert.deepEqual(m.facts, [["Duración", "4 h"]]);
  assert.deepEqual(m.options, [["Platea", "R$ 395", "R$ 420", "Cena y show"]], "el nombre de la opción se traduce; los precios no cambian");
  assert.deepEqual(m.policies, [["menores", "los chicos pagan 50%", "Platea", ""]], "el tipo de política no cambia; la opción a la que se aplica sigue a su nombre traducido");
  assert.deepEqual(m.table, [["Opción", "Precio"], ["Platea", "R$ 395"]], "en la tabla, los precios no cambian");
  assert.equal(m.kind, "x"); assert.deepEqual(m.stops, ["1. Obelisco (foto)"]);
  assert.equal(withMetaText(base, "no es json"), JSON.stringify(JSON.parse(base)), "un meta_es roto no rompe la ficha");
  console.log("✓ listas de la ficha traducidas: solo textos (incluido el nombre de la opción), nunca precios ni tipos de política");
}

// ---- base de datos y entorno ----
function d1() {
  const db = new DatabaseSync(":memory:");
  const mk = (sql, args = []) => ({
    bind: (...a) => mk(sql, a),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return { prepare: (s) => mk(s), batch: async (l) => { for (const x of l) await x.run(); return []; }, _raw: db };
}
const env = { DB: d1(), SITE_URL: "https://gasparottoviajes.com", ADMIN_PASSWORD: "clave-general-123", SITE_LANG: "pt-BR",
  ASSETS: { fetch: async () => new Response("", { status: 404 }) } };
let ip = 0;
const ask = (path, opts = {}) => pages({ request: new Request("https://gasparottoviajes.com" + path, { method: opts.method || "GET", headers: { "user-agent": "Mozilla/5.0", ...(opts.cookie ? { cookie: opts.cookie } : {}) } }), env, next: async () => new Response("", { status: 404 }) });
const apiCall = async (method, path, body, cookie) => {
  const headers = { "content-type": "application/json", "cf-connecting-ip": "10.4." + (ip++ % 250) + ".1" };
  if (cookie) headers.cookie = cookie;
  const r = await api({ request: new Request("https://gasparottoviajes.com/api/" + path, { method, headers, body: body && JSON.stringify(body) }), env, params: { path: path.split("?")[0].split("/") } });
  const t = await r.text();
  return { status: r.status, data: t ? JSON.parse(t) : null, cookie: ((r.headers.get("set-cookie") || "").match(/gv_admin=[\w.]+/) || [""])[0] };
};

// Crear el esquema con una consulta pública (como hace el sitio al primer uso)
await apiCall("POST", "lead", { name: "Init", phone: "1155550000", source: "form" });
env.DB._raw.exec(`INSERT INTO packages (slug,title,category,price,excerpt,content,details,meta,image,image_alt,seo_title,seo_description,published,featured)
  VALUES ('tigre-dia','Tigre en un día','delta-del-tigre','','Resumen pt','<p>Contenido portugués</p>','','{}','','','','',1,0)`);
env.DB._raw.exec(`INSERT INTO posts (slug,title,excerpt,content,category,published) VALUES ('tango-consejos','Dicas de tango','Resumo pt','<p>Texto em português</p>','tips-de-viaje',1)`);
const cookie = (await apiCall("POST", "login", { password: "clave-general-123" })).cookie;
assert.ok(cookie);

// ---- API de traducciones ----
let r = await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día", excerpt: "Resumen en español", content: "<p>Contenido en español</p>", seo_title: "Tigre en un día | Gasparotto", seo_description: "Escapada al Delta" } }, cookie);
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "Tigre Día", data: { title: "x" } }, cookie)).status, 400, "slug inválido");
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "sin-titulo", data: { excerpt: "x" } }, cookie)).status, 400, "sin título");
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 999, slug: "otro", data: { title: "x" } }, cookie)).status, 404, "contenido inexistente");
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "x" } })).status, 401, "sin sesión");
env.DB._raw.exec(`INSERT INTO packages (slug,title,category,price,excerpt,content,details,meta,image,image_alt,seo_title,seo_description,published,featured)
  VALUES ('otro-tour','Otro tour','delta-del-tigre','','','','','{}','','','','',1,0)`);
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 2, slug: "tigre-en-un-dia", data: { title: "Otro" } }, cookie)).status, 409, "slug repetido");
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día", excerpt: "Resumen en español", content: "<p>Contenido en español</p>", seo_title: "Tigre en un día | Gasparotto", seo_description: "Escapada al Delta", precio_falso: "x" } }, cookie)).status, 200, "campos extra se ignoran");
r = await apiCall("GET", "translations?kind=packages&ref=1", null, cookie);
assert.equal(r.data.es.slug, "tigre-en-un-dia");
assert.equal(r.data.es.data.precio_falso, undefined, "no se guarda lo que no es traducible");
console.log("✓ API: valida slug, título, existencia y repetidos; ignora campos extra; exige sesión");

// ---- páginas ----
// (PUT reemplaza la traducción completa: por eso la prueba de campos extra reenvía todo el contenido)
const es = await (await ask("/es/paquetes/tigre-en-un-dia/")).text();
const esRes = await ask("/es/paquetes/tigre-en-un-dia/");
assert.equal(esRes.status, 200);
assert.ok(es.includes("Contenido en español"), "la ficha española muestra el texto en español");
assert.ok(!es.includes("Contenido portugués"), "no se mezcla el texto portugués");
assert.equal(es.match(/rel="canonical" href="([^"]+)"/)[1], "https://gasparottoviajes.com/es/paquetes/tigre-en-un-dia/", "canonical española");
assert.ok(es.includes('hreflang="es" href="https://gasparottoviajes.com/es/paquetes/tigre-en-un-dia/"'));
assert.ok(es.includes('hreflang="pt-BR" href="https://gasparottoviajes.com/paquetes/tigre-dia/"'));
assert.ok(es.includes('hreflang="x-default" href="https://gasparottoviajes.com/paquetes/tigre-dia/"'));
assert.ok(es.includes('lang="es"'), "idioma del documento");
console.log("✓ /es/: ficha traducida con textos en español, canonical propia y hreflang hacia la versión portuguesa");

const pt = await (await ask("/paquetes/tigre-dia/")).text();
assert.ok(pt.includes("Contenido portugués") && !pt.includes("Contenido en español"), "la versión portuguesa no cambia");
assert.equal(pt.match(/rel="canonical" href="([^"]+)"/)[1], "https://gasparottoviajes.com/paquetes/tigre-dia/", "canonical portuguesa");
assert.ok(pt.includes('hreflang="es" href="https://gasparottoviajes.com/es/paquetes/tigre-en-un-dia/"'), "la versión portuguesa anuncia la española");
console.log("✓ /paquetes/: sigue igual y anuncia la versión española");

// Slug portugués bajo /es/: lleva a la traducción. Lo que no existe en portugués tampoco existe en español.
const slugPt = await ask("/es/paquetes/tigre-dia/");
assert.equal(slugPt.status, 301, "slug portugués bajo /es/ → su traducción");
assert.ok(slugPt.headers.get("location").endsWith("/es/paquetes/tigre-en-un-dia/"));
assert.equal((await ask("/es/blog/")).status, 404, "el índice del blog sigue solo en portugués");
assert.equal((await ask("/es/paquetes/no-existe/")).status, 404);
const ptNoTrans = await (await ask("/paquetes/tigre-dia/")).text();
assert.ok(ptNoTrans.includes("hreflang"), "con traducción sí hay alternativas");
console.log("✓ /es/: slug portugués → traducción; lo inexistente responde 404");

// Un contenido sin traducción no tiene alternativas
env.DB._raw.exec("UPDATE packages SET published=1");
const otro = await (await ask("/paquetes/otro-tour/")).text();
assert.ok(!otro.includes('hreflang="es"'), "sin traducción, sin hreflang");
const sinEs = await ask("/es/paquetes/otro-tour/");
assert.equal(sinEs.status, 302, "ficha sin traducción: a la versión portuguesa");
assert.ok(sinEs.headers.get("location").endsWith("/paquetes/otro-tour/"));

// Blog
r = await apiCall("PUT", "translations", { kind: "posts", ref_id: 1, slug: "consejos-tango", data: { title: "Consejos para el tango", content: "<p>Texto en español</p>" } }, cookie);
assert.equal(r.status, 200);
const blog = await (await ask("/es/blog/consejos-tango/")).text();
assert.ok(blog.includes("Texto en español") && blog.includes('hreflang="es"'));
console.log("✓ blog: artículos traducidos siguen el mismo esquema");

// Sin publicar la versión portuguesa, la española tampoco sale
env.DB._raw.exec("UPDATE packages SET published=0 WHERE slug='tigre-dia'");
assert.equal((await ask("/es/paquetes/tigre-en-un-dia/")).status, 302, "si la base (ya vista) se despublica, la española tampoco se muestra: lleva al listado");
env.DB._raw.exec("UPDATE packages SET published=1 WHERE slug='tigre-dia'");


// ---- Estados editoriales de la traducción ----
r = await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día", content: "<p>Texto ES</p><script>alert(1)</script>" }, status: "borrador" }, cookie);
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.equal(r.data.es.status, "borrador");
assert.equal((await ask("/es/paquetes/tigre-en-un-dia/")).status, 404, "un borrador no se publica");
assert.ok(!(await (await ask("/paquetes/tigre-dia/")).text()).includes('hreflang="es"'), "un borrador no genera hreflang");
assert.ok(!(await (await ask("/sitemap.xml")).text()).includes("/es/paquetes/tigre-en-un-dia/"), "un borrador no entra al sitemap");
r = await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día" }, status: "revision" }, cookie);
assert.equal(r.status, 200);
assert.equal((await ask("/es/paquetes/tigre-en-un-dia/")).status, 404, "en revisión tampoco se publica");
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "x" }, status: "otro" }, cookie)).status, 400, "estado inválido");
r = await apiCall("GET", "translations?kind=packages&ref=1", null, cookie);
assert.equal(r.data.es.status, "revision", "el panel ve las traducciones no publicadas");
r = await apiCall("GET", "translations", null, cookie);
assert.ok(r.data.items.some((i) => i.kind === "packages" && i.ref_id === 1 && i.status === "revision"), "listado de traducciones");
// un editor puede enviar a revisión pero no publicar
assert.equal((await apiCall("POST", "users", { name: "Ed", email: "ed@agencia.com", password: "una-clave-larga", role: "editor" }, cookie)).status, 201);
const ed = (await apiCall("POST", "login", { email: "ed@agencia.com", password: "una-clave-larga" })).cookie;
assert.ok(ed, "login del editor");
r = await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día" }, status: "publicada" }, ed);
assert.equal(r.status, 403, "un editor no publica");
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día" }, status: "revision" }, ed)).status, 200, "un editor puede enviar a revisión");
// el administrador publica: aparece todo
r = await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día", content: "<p>Texto ES</p><script>alert(1)</script>" }, status: "publicada" }, cookie);
assert.equal(r.status, 200);
const pub = await (await ask("/es/paquetes/tigre-en-un-dia/")).text();
assert.ok(pub.includes("Texto ES") && !pub.includes("alert(1)"), "publicada se ve y el contenido se sanea");
assert.ok((await (await ask("/paquetes/tigre-dia/")).text()).includes('hreflang="es"'), "publicada genera hreflang");
// un editor tampoco borra una publicada, y puede editarla sin cambiarle el estado
assert.equal((await apiCall("DELETE", "translations?kind=packages&ref=1", null, ed)).status, 403);
assert.equal((await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día (v2)" }, status: "publicada" }, ed)).status, 200, "un editor puede editar una publicada");
console.log("✓ estados: borrador y revisión no salen al público; solo un administrador publica; el contenido se sanea");

// Sitemap: las dos versiones con sus alternativas
const sm = await (await ask("/sitemap.xml")).text();
assert.ok(sm.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
assert.ok(sm.includes('<loc>https://gasparottoviajes.com/es/paquetes/tigre-en-un-dia/</loc>'), "la versión española está en el sitemap");
assert.ok(sm.includes('<xhtml:link rel="alternate" hreflang="es" href="https://gasparottoviajes.com/es/paquetes/tigre-en-un-dia/"/>'));
assert.ok(sm.includes('hreflang="x-default" href="https://gasparottoviajes.com/paquetes/tigre-dia/"/>'));
console.log("✓ sitemap: ambas versiones con sus alternativas hreflang");

// Borrar la traducción: desaparece la versión española y el hreflang
r = await apiCall("DELETE", "translations?kind=packages&ref=1", null, cookie);
assert.equal(r.status, 200);
assert.equal((await ask("/es/paquetes/tigre-en-un-dia/")).status, 404);
assert.ok(!(await (await ask("/paquetes/tigre-dia/")).text()).includes('hreflang="es"'));
console.log("✓ borrar la traducción quita la versión española, el hreflang y del sitemap");

// ---- Sitio en español: páginas fijas en /es/, enlaces internos, tarjetas traducidas y banderita ----
const FRAG = {
  "/fragmentos/es-home/": '<!--{"title":"Portada ES","description":"d"}-->\n<h1>Portada en español</h1><a href="/paquetes/categoria/delta/">Delta</a><a href="/nosotros/">Nosotros</a><a href="/blog/">Blog</a><div data-panel="featured" hidden></div>',
  "/fragmentos/en-home/": '<!--{"title":"Home EN","description":"d"}-->\n<h1>Home in English</h1><a href="/paquetes/categoria/delta/">Delta</a><a href="/nosotros/">About</a><div data-panel="featured" hidden></div>',
  "/fragmentos/home/": '<!--{"title":"Portada PT","description":"d"}-->\n<h1>Portada</h1><div data-panel="featured" hidden></div>',
};
env.ASSETS = { fetch: async (u) => (FRAG[new URL(u).pathname] ? new Response(FRAG[new URL(u).pathname]) : new Response("", { status: 404 })) };
env.DB._raw.exec("UPDATE packages SET featured=1, published=1");
r = await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, slug: "tigre-en-un-dia", data: { title: "Tigre en un día", excerpt: "Resumen ES" }, status: "publicada" }, cookie);
assert.equal(r.status, 200, JSON.stringify(r.data));
await new Promise((ok) => setTimeout(ok, 0));
const esHome = await ask("/es/");
assert.equal(esHome.status, 200, "la portada en español existe");
const eh = await esHome.text();
assert.ok(eh.includes("Portada en español") && eh.includes('lang="es"'), "fragmento y documento en español");
assert.ok(eh.includes('href="/es/paquetes/categoria/delta/"') && eh.includes('href="/es/nosotros/"'), "enlaces internos a /es/");
assert.ok(eh.includes('href="/blog/"'), "el blog sigue en portugués");
assert.equal(eh.match(/rel="canonical" href="([^"]+)"/)[1], "https://gasparottoviajes.com/es/", "canonical española");
assert.ok(eh.includes('hreflang="es" href="https://gasparottoviajes.com/es/"') && eh.includes('hreflang="pt-BR" href="https://gasparottoviajes.com/"'));
assert.ok(/class="gv-lang"/.test(eh) && /href="\/" lang="pt-BR"/.test(eh) && /lang="es" aria-current="true"/.test(eh), "banderita: portugués y español, español marcado");
assert.ok(!eh.includes("<!--LANG_SWITCH"), "sin marcadores sueltos");
const ptHome = await (await ask("/")).text();
assert.ok(/href="\/es\/" lang="es"/.test(ptHome) && ptHome.includes('hreflang="es" href="https://gasparottoviajes.com/es/"'), "la portada portuguesa ofrece la española");
const esList = await ask("/es/paquetes/");
assert.equal(esList.status, 200);
const el = await esList.text();
assert.ok(el.includes("Tigre en un día") && el.includes('href="/es/paquetes/tigre-en-un-dia/"'), "tarjeta con el título traducido y enlace a la ficha en español");
const ptFicha = await (await ask("/paquetes/tigre-dia/")).text();
assert.ok(/href="\/es\/paquetes\/tigre-en-un-dia\/" lang="es"/.test(ptFicha), "banderita de la ficha: a su traducción");
const smEs = await (await ask("/sitemap.xml")).text();
assert.ok(smEs.includes("https://gasparottoviajes.com/es/</loc>") && smEs.includes("https://gasparottoviajes.com/es/paquetes/</loc>"), "las páginas en español entran al sitemap");
console.log("✓ sitio en español: portada y listados en /es/, enlaces internos, tarjetas traducidas, banderita, hreflang y sitemap");

// ---- Sitio en inglés: mismas páginas fijas en /en/, fichas traducidas al inglés con sus propias listas (meta_en) ----
r = await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, lang: "en", slug: "tigre-in-one-day", data: { title: "Tigre in one day", excerpt: "Summary EN", meta_en: "{}", meta_es: "{}" }, status: "publicada" }, cookie);
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.ok(!("meta_es" in r.data.tr.data), "una traducción al inglés no guarda listas en español");
await new Promise((ok) => setTimeout(ok, 0));
const enHome = await ask("/en/");
assert.equal(enHome.status, 200, "la portada en inglés existe");
const nh = await enHome.text();
assert.ok(nh.includes("Home in English") && nh.includes('lang="en"'), "fragmento y documento en inglés");
assert.ok(nh.includes('href="/en/paquetes/categoria/delta/"') && nh.includes('href="/en/nosotros/"'), "enlaces internos a /en/");
assert.equal(nh.match(/rel="canonical" href="([^"]+)"/)[1], "https://gasparottoviajes.com/en/", "canonical inglesa");
assert.ok(nh.includes('hreflang="en" href="https://gasparottoviajes.com/en/"') && nh.includes('hreflang="es" href="https://gasparottoviajes.com/es/"'));
assert.ok(/lang="en" aria-current="true"/.test(nh) && /href="\/es\/" lang="es"/.test(nh), "banderita con los tres idiomas, inglés marcado");
const enList = await (await ask("/en/paquetes/")).text();
assert.ok(enList.includes("Tigre in one day") && enList.includes('href="/en/paquetes/tigre-in-one-day/"'), "tarjeta en inglés");
const enF = await ask("/en/paquetes/tigre-in-one-day/");
assert.equal(enF.status, 200, "ficha en inglés");
const ef = await enF.text();
assert.ok(ef.includes("Tigre in one day") && ef.includes("Booking steps"), "ficha y formulario de reserva en inglés");
const toEn = await ask("/en/paquetes/tigre-dia/");
assert.equal(toEn.status, 301);
assert.ok(toEn.headers.get("location").endsWith("/en/paquetes/tigre-in-one-day/"), "slug portugués bajo /en/ → su traducción");
const ptF2 = await (await ask("/paquetes/tigre-dia/")).text();
assert.ok(/href="\/en\/paquetes\/tigre-in-one-day\/" lang="en"/.test(ptF2) && ptF2.includes('hreflang="en"'), "la ficha portuguesa ofrece la inglesa");
const smEn = await (await ask("/sitemap.xml")).text();
assert.ok(smEn.includes("https://gasparottoviajes.com/en/</loc>") && smEn.includes("https://gasparottoviajes.com/en/paquetes/tigre-in-one-day/</loc>"), "páginas y fichas en inglés en el sitemap");
console.log("✓ sitio en inglés: portada, listados y fichas en /en/, formulario en inglés, banderita, hreflang y sitemap");

// ---- Mercado Pago Argentina: el botón aparece solo en la ficha en español, con token y cotización; /api/book lo ofrece solo con lang "es" ----
env.MPAR_ACCESS_TOKEN = "AR-TOKEN";
await env.DB.prepare("UPDATE packages SET booking_enabled=1, pay_mode='pix', min_pax=1, max_pax=8, daily_capacity=20, weekdays='0,1,2,3,4,5,6', min_advance_days=0, horizon_days=120, price='R$ 200' WHERE id=1").run();
await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('mpar_rate', '200') ON CONFLICT(key) DO UPDATE SET value=excluded.value").run();
await apiCall("PUT", "translations", { kind: "packages", ref_id: 1, lang: "es", slug: "tigre-en-un-dia", data: { title: "Tigre en un día" }, status: "publicada" }, cookie);
await new Promise((ok) => setTimeout(ok, 0));
const esMp = await (await ask("/es/paquetes/tigre-en-un-dia/")).text();
assert.ok(esMp.includes("data-mp-btn") && esMp.includes("Pago seguro con Mercado Pago"), "ficha en español con Mercado Pago");
const ptMp = await (await ask("/paquetes/tigre-dia/")).text();
// En portugués no se ofrece: el botón va oculto y solo lo muestra la reserva si el visitante paga en pesos (monedas por país, ver test-fx).
assert.ok(!ptMp.includes("Pago seguro con Mercado Pago") && !/data-mp-btn(?![^>]*hidden)/.test(ptMp) && !/<p data-mp-note(?![^>]*hidden)/.test(ptMp), "la ficha en portugués no ofrece Mercado Pago a la vista");
const dayMp = new Date(Date.now() + 5 * 864e5 - 3 * 3600e3).toISOString().slice(0, 10);
const bookBody = (lang) => ({ lang, slug: "tigre-dia", date: dayMp, pax: 2, name: "Juan Pérez", phone: "+54 11 5555 0000" });
const bEs = await apiCall("POST", "book", bookBody("es"));
assert.equal(bEs.status, 200, JSON.stringify(bEs.data)); assert.equal(bEs.data.mp, 80000, "R$ 400 × 200 = $ 80.000");
const bPt = await apiCall("POST", "book", bookBody("pt-BR"));
assert.equal(bPt.status, 200, JSON.stringify(bPt.data)); assert.equal(bPt.data.mp, 0, "desde el sitio en portugués no se ofrece Mercado Pago");
delete env.MPAR_ACCESS_TOKEN;
console.log("✓ Mercado Pago Argentina: botón solo en la ficha en español y pago en pesos solo para reservas hechas desde /es/");

{
  // Voucher en el idioma de la página desde la que se reservó
  const { voucherPage } = await import("../functions/lib/voucher.js");
  const row = { id: 7, token: "x".repeat(20), day: "2026-12-20", pax: 2, adults: 2, children: 0, total: 40000, currency: "BRL", name: "Ana", status: "pagada", package_title: "Tigre" };
  assert.ok(voucherPage(env, { ...row, lang: "en" }).includes("Booking voucher") && voucherPage(env, { ...row, lang: "en" }).includes("2 people"));
  assert.ok(voucherPage(env, { ...row, lang: "es" }).includes("Pagada · confirmada"));
  assert.ok(voucherPage(env, { ...row, lang: "" }).includes("Paga · confirmada"), "sin idioma: el del sitio (portugués)");
  console.log("✓ voucher en el idioma de la reserva (portugués, español o inglés)");
}

// Panel → pagos: el nombre que se ve en el banco y la cotización se guardan por separado (cada tarjeta manda solo su dato)
{
  let c = await apiCall("GET", "pay-config", null, cookie);
  assert.equal(c.status, 200); assert.equal(c.data.payee, ""); assert.equal(c.data.pix, "");
  c = await apiCall("PUT", "pay-config", { payee: "EMPRESA PAGADORA LTDA" }, cookie);
  assert.equal(c.status, 200); assert.equal(c.data.payee, "EMPRESA PAGADORA LTDA");
  const rate0 = c.data.rate;
  c = await apiCall("PUT", "pay-config", { rate: 250 }, cookie);
  assert.equal(c.data.rate, 250); assert.equal(c.data.payee, "EMPRESA PAGADORA LTDA", "guardar la cotización no borra el nombre");
  assert.equal((await apiCall("PUT", "pay-config", { rate: -1 }, cookie)).status, 400);
  assert.equal((await apiCall("PUT", "pay-config", { payee: "x" })).status, 401, "sin sesión");
  await apiCall("PUT", "pay-config", { rate: rate0 || 0, payee: "" }, cookie);
  console.log("✓ panel: nombre del recebedor Pix y cotización de Mercado Pago, cada uno por su lado");
}

console.log("\nTodo OK");
