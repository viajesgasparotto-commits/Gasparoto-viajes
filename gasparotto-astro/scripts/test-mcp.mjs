// Conector de Claude para el blog (MCP): claves desde el panel, protocolo, herramientas, permisos y revocación.
// Uso: npm run test:mcp   (Node 22+ por node:sqlite)
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest as api } from "../functions/api/[[path]].js";
import { onRequest as mcpFn } from "../functions/mcp/[[path]].js";
import { onRequest as site } from "../functions/_middleware.js";
import { manejarClaude } from "../functions/lib/api/claude.js";
import { mdToHtml } from "../functions/lib/mcp.js";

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
const stored = new Map();
const env = { DB: d1(), IMAGES: { put: async (k, v) => { stored.set(k, v); } }, ASSETS: { fetch: async () => new Response("", { status: 404 }) }, ADMIN_PASSWORD: "clave-general-123", SITE_URL: "https://gasparottoviajes.com", SITE_LANG: "pt-BR", BRAND_NAME: "Gasparotto Viajes" };
let ip = 0;
async function call(method, path, body, cookie) {
  const headers = { "content-type": "application/json", "cf-connecting-ip": "10.3." + (ip++ % 250) + ".1" };
  if (cookie) headers.cookie = cookie;
  const r = await api({ request: new Request("https://x.test/api/" + path, { method, headers, body: body && JSON.stringify(body) }), env, params: { path: path.split("?")[0].split("/") } });
  const ck = (r.headers.get("set-cookie") || "").match(/gv_admin=([\w.]+)/)?.[1];
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data, cookie: ck ? "gv_admin=" + ck : "" };
}
let rid = 0;
async function mcp(url, method, params, opts = {}) {
  const body = method ? { jsonrpc: "2.0", ...(opts.note ? {} : { id: ++rid }), method, ...(params ? { params } : {}) } : opts.raw;
  const r = await mcpFn({ request: new Request(url, { method: opts.http || "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "cf-connecting-ip": opts.ip || "10.4.0.1", ...(opts.headers || {}) }, body: (opts.http || "POST") === "POST" ? JSON.stringify(body) : undefined }), env });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { j = t; }
  return { status: r.status, j };
}
const tool = async (url, name, args = {}) => (await mcp(url, "tools/call", { name, arguments: args })).j.result;
const one = (sql, ...a) => env.DB.prepare(sql).bind(...a).first();

const admin = (await call("POST", "login", { password: "clave-general-123" })).cookie; assert.ok(admin);
await call("GET", "categories", null, admin);
await call("POST", "categories", { kind: "posts", label: "Dicas de viagem" }, admin);
await env.DB.prepare("INSERT INTO packages (slug,title,category,price,excerpt,published) VALUES ('city-tour','City Tour Clássico','city-tour','R$ 180','4h30 pela cidade',1)").run();

// 1) Panel: crear conexión (solo admin), la dirección se ve una vez y en la base queda el hash
let r = await call("POST", "claude-keys", { name: "Claude de Mario", can_publish: false }, admin);
assert.equal(r.status, 200, JSON.stringify(r.data));
const url = r.data.url, token = r.data.token;
assert.ok(/^https:\/\/x\.test\/mcp\/gvk_[\w-]{30,}$/.test(url), url);
const row = await one("SELECT * FROM api_keys WHERE id=?", r.data.id);
assert.ok(row.hash.length === 64 && !JSON.stringify(row).includes(token), "no se guarda la clave en texto");
const list = (await call("GET", "claude-keys", null, admin)).data.keys;
assert.ok(list.length === 1 && !JSON.stringify(list).includes(token), "el listado no devuelve la clave");
const editor = await manejarClaude({ ctx: {}, request: new Request("https://x.test/api/claude-keys"), env, url: new URL("https://x.test/api/claude-keys"), res: "claude-keys", method: "GET", user: { id: 5, role: "editor" } });
assert.equal(editor.status, 403, "un editor no puede crear conexiones");
assert.equal((await call("GET", "claude-keys")).status, 401, "sin sesión, nada");
console.log("✓ panel: solo administradores crean conexiones; la clave se muestra una vez y se guarda solo su hash");

// 2) Protocolo: initialize, notificación, tools/list, GET no permitido, clave inválida
r = await mcp(url, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "claude-ai", version: "1" } });
assert.equal(r.status, 200); assert.equal(r.j.result.protocolVersion, "2025-06-18");
assert.ok(r.j.result.capabilities.tools && r.j.result.instructions.includes("português do Brasil") === false && /portugués de Brasil/.test(r.j.result.instructions));
assert.ok(/SOLO borradores/.test(r.j.result.instructions), "explica el permiso de la clave");
r = await mcp(url, "initialize", { protocolVersion: "1999-01-01" }); assert.equal(r.j.result.protocolVersion, "2025-06-18", "versión desconocida → la soportada");
r = await mcp(url, "notifications/initialized", null, { note: true }); assert.equal(r.status, 202);
r = await mcp(url, "tools/list"); const names = r.j.result.tools.map((t) => t.name);
assert.deepEqual(names, ["blog_listar_categorias", "blog_listar_entradas", "blog_ver_entrada", "blog_canibalizacion", "blog_crear_entrada", "blog_editar_entrada", "blog_reemplazar_texto", "blog_reemplazar_en_varias", "blog_publicar_entradas", "blog_resultados", "blog_revisar_entradas", "blog_versiones_entrada", "blog_restaurar_version", "blog_buscar_fotos", "blog_subir_imagen", "sitio_listar_paquetes", "paquetes_listar_categorias", "paquetes_listar", "paquete_ver", "paquete_crear", "paquete_editar"]);
assert.ok(!names.some((n) => /borrar|eliminar|delete/.test(n)), "no hay herramientas para borrar");
r = await mcp(url, null, null, { http: "GET" }); assert.equal(r.status, 405);
r = await mcp("https://x.test/mcp/gvk_" + "x".repeat(40), "tools/list", null, { ip: "10.9.9.9" }); assert.equal(r.status, 401);
r = await mcp("https://x.test/mcp", "tools/list", null, { headers: { authorization: "Bearer " + token } }); assert.equal(r.status, 200, "también acepta la clave en Authorization");
r = await mcp(url, "metodo/raro"); assert.equal(r.j.error.code, -32601);
console.log("✓ protocolo MCP: initialize, notificaciones (202), tools/list, clave por dirección o encabezado, errores");

// 3) Lectura
let t = await tool(url, "blog_listar_categorias");
assert.ok(t.structuredContent.categorias.some((c) => c.clave === "dicas-de-viagem"));
t = await tool(url, "sitio_listar_paquetes", { buscar: "city" });
assert.deepEqual(t.structuredContent.paquetes.map((p) => p.enlace_interno), ["/paquetes/city-tour/"]);
console.log("✓ lectura: categorías y paquetes para enlazar");

// 4) Crear en borrador (Markdown → HTML), con autoría, historial y sin poder publicar
const md = "Buenos Aires em três dias.\n\n## Dia 1: centro histórico\n\nComece pela **Plaza de Mayo** e faça o [city tour](/paquetes/city-tour/).\n\n- Obelisco\n- Casa Rosada\n\n## Dia 2\n\nTexto.";
t = await tool(url, "blog_crear_entrada", { titulo: "Buenos Aires em 3 dias: roteiro completo", contenido: md, categoria: "Dicas de viagem", seo_descripcion: "Roteiro de 3 dias em Buenos Aires com dicas práticas, bairros e passeios." });
assert.ok(!t.isError, JSON.stringify(t)); assert.equal(t.structuredContent.estado, "borrador");
const id = t.structuredContent.id;
let p = await one("SELECT * FROM posts WHERE id=?", id);
assert.equal(p.published, 0); assert.equal(p.category, "dicas-de-viagem");
assert.ok(p.content.includes("<h2>Dia 1: centro histórico</h2>") && p.content.includes('<a href="/paquetes/city-tour/">city tour</a>') && p.content.includes("<li>Obelisco</li>"), p.content);
assert.ok(p.excerpt.length > 10, "el resumen se completa solo");
assert.ok(t.structuredContent.editar_en_el_panel.endsWith(`/admin/#posts/${id}`), "enlace directo al formulario");
const act = await one("SELECT * FROM activity ORDER BY id DESC LIMIT 1"); assert.ok(act.detail.includes("vía Claude"), act.detail);
t = await tool(url, "blog_crear_entrada", { titulo: "Outra nota qualquer", contenido: "<p>Oi</p>", publicar: true });
assert.ok(t.isError && /no puede publicar/.test(t.content[0].text));
t = await tool(url, "blog_crear_entrada", { titulo: "Nota mal", contenido: "<p>x</p>", categoria: "nao-existe" });
assert.ok(t.isError && /Categorías disponibles/.test(t.content[0].text), t.content[0].text);
console.log("✓ crear: queda en borrador, Markdown pasa a HTML, firma e historial; no publica ni inventa categorías");

// 5) Editar: solo los campos enviados; con clave de borradores no toca notas publicadas
t = await tool(url, "blog_editar_entrada", { id, resumen: "Roteiro de três dias." });
assert.ok(!t.isError, JSON.stringify(t));
p = await one("SELECT * FROM posts WHERE id=?", id);
assert.equal(p.excerpt, "Roteiro de três dias."); assert.ok(p.content.includes("Dia 1"), "el contenido no se pierde");
await env.DB.prepare("UPDATE posts SET published=1 WHERE id=?").bind(id).run();
t = await tool(url, "blog_editar_entrada", { id, titulo: "Cambiado" });
assert.ok(t.isError && /solo puede editar borradores/.test(t.content[0].text));
console.log("✓ editar: cambia solo lo pedido y respeta las notas publicadas");

// 5b) Permiso "corrige publicadas" (PATCH sin cambiar la dirección): corrige notas publicadas con copia previa y se puede volver atrás
const kid = (await one("SELECT id FROM api_keys WHERE name='Claude de Mario'")).id;
assert.equal((await call("PATCH", "claude-keys/" + kid, { perm: "nada" }, admin)).status, 400);
assert.equal((await call("PATCH", "claude-keys/" + kid, { perm: "corregir" })).status, 401, "sin sesión no cambia permisos");
r = await call("PATCH", "claude-keys/" + kid, { perm: "corregir" }, admin); assert.equal(r.status, 200, JSON.stringify(r.data));
let kr = await one("SELECT can_publish, can_edit_live FROM api_keys WHERE id=?", kid); assert.deepEqual([kr.can_publish, kr.can_edit_live], [0, 1]);
assert.equal((await call("GET", "claude-keys", null, admin)).data.keys.find((k) => k.id === kid).can_edit_live, 1);
assert.ok(/PUEDE corregir notas ya publicadas/.test((await mcp(url, "initialize", { protocolVersion: "2025-06-18" })).j.result.instructions));
const antes = await one("SELECT title, content FROM posts WHERE id=?", id);
t = await tool(url, "blog_editar_entrada", { id, titulo: "Buenos Aires em 3 dias: roteiro corrigido" });
assert.ok(!t.isError, JSON.stringify(t));
p = await one("SELECT * FROM posts WHERE id=?", id);
assert.equal(p.title, "Buenos Aires em 3 dias: roteiro corrigido"); assert.equal(p.published, 1, "sigue publicada");
const v1 = t.structuredContent.version_anterior; assert.ok(v1 > 0 && /blog_restaurar_version/.test(t.content[0].text));
assert.equal(JSON.parse((await one("SELECT data FROM post_versions WHERE id=?", v1)).data).title, antes.title, "la copia tiene la versión anterior");
t = await tool(url, "blog_editar_entrada", { id, publicar: false });
assert.ok(t.isError && /no despublicarlas/.test(t.content[0].text)); assert.equal((await one("SELECT published FROM posts WHERE id=?", id)).published, 1);
t = await tool(url, "blog_crear_entrada", { titulo: "Nova nota publicada", contenido: "<p>x</p>", publicar: true });
assert.ok(t.isError && /no puede publicar/.test(t.content[0].text), "corregir no es publicar");
t = await tool(url, "blog_versiones_entrada", { id });
assert.equal(t.structuredContent.versiones[0].version, v1); assert.equal(t.structuredContent.versiones[0].titulo, antes.title);
t = await tool(url, "blog_restaurar_version", { id, version: v1 });
assert.ok(!t.isError, JSON.stringify(t));
p = await one("SELECT * FROM posts WHERE id=?", id);
assert.equal(p.title, antes.title); assert.equal(p.content, antes.content); assert.equal(p.published, 1);
const v2 = t.structuredContent.copia_de_la_actual; assert.ok(v2 > v1);
assert.equal(JSON.parse((await one("SELECT data FROM post_versions WHERE id=?", v2)).data).title, "Buenos Aires em 3 dias: roteiro corrigido", "deshacer también se puede deshacer");
t = await tool(url, "blog_restaurar_version", { id, version: 99999 }); assert.ok(t.isError);
for (let i = 0; i < 22; i++) await tool(url, "blog_editar_entrada", { id, resumen: "Resumo " + i });
assert.equal((await one("SELECT COUNT(*) n FROM post_versions WHERE post_id=?", id)).n, 20, "se guardan las últimas 20 versiones");
await call("PATCH", "claude-keys/" + kid, { perm: "borradores" }, admin);
t = await tool(url, "blog_editar_entrada", { id, titulo: "Otra" });
assert.ok(t.isError && /solo puede editar borradores/.test(t.content[0].text), "volver a solo borradores lo bloquea de nuevo");
await env.DB.prepare("UPDATE posts SET title=? WHERE id=?").bind(antes.title, id).run();
console.log("✓ corrige publicadas: cambia notas en el sitio con copia previa, restaura versiones, no publica ni despublica");

// 6) Clave que puede publicar
const pub = (await call("POST", "claude-keys", { name: "Publicadora", can_publish: true }, admin)).data.url;
assert.ok(/PUEDE publicar/.test((await mcp(pub, "initialize", { protocolVersion: "2025-06-18" })).j.result.instructions));
t = await tool(pub, "blog_crear_entrada", { titulo: "Delta do Tigre: guia completo", contenido: "<h2>Como chegar</h2><p>De trem ou de lancha.</p>", publicar: true });
assert.equal(t.structuredContent.estado, "publicada");
t = await tool(pub, "blog_editar_entrada", { id, titulo: "Buenos Aires em 3 dias: o roteiro" });
assert.ok(!t.isError); assert.equal((await one("SELECT published FROM posts WHERE id=?", id)).published, 1, "editar no despublica");
const pg = await site({ request: new Request("https://x.test/blog/delta-do-tigre-guia-completo/"), env, next: async () => new Response("", { status: 404 }), waitUntil: () => {} });
assert.equal(pg.status, 200, "la nota publicada se ve en el sitio");
console.log("✓ clave que puede publicar: publica cuando se pide y editar no cambia el estado");

// 7) Imagen desde URL (se valida el contenido real) y lista de notas
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1]);
globalThis.fetch = async (u) => (String(u).includes("ok.png") ? new Response(PNG, { headers: { "content-type": "image/png" } }) : new Response("<html>", { headers: { "content-type": "text/html" } }));
t = await tool(url, "blog_subir_imagen", { url: "https://img.example/ok.png" });
assert.ok(/^\/media\/[\w-]+\.png$/.test(t.structuredContent.imagen)); assert.equal(stored.size, 1);
t = await tool(url, "blog_subir_imagen", { url: "https://img.example/pagina" }); assert.ok(t.isError);
t = await tool(url, "blog_subir_imagen", { url: "http://img.example/ok.png" }); assert.ok(t.isError, "solo https");
t = await tool(url, "blog_listar_entradas", { estado: "publicadas" });
assert.equal(t.structuredContent.entradas.length, 2);
console.log("✓ imágenes: solo https y solo imágenes reales; listado por estado");

// 7a) Buscar, corregir y revisar notas
{
  const ins = (slug, title, content, extra = {}) => env.DB.prepare("INSERT INTO posts (slug,title,content,category,published,image,image_alt,seo_description) VALUES (?,?,?,?,?,?,?,?)").bind(slug, title, content, "dicas-de-viagem", extra.pub ?? 0, extra.img || "", extra.alt || "", extra.desc || "").run().then((x) => x.meta.last_row_id);
  for (let i = 0; i < 450; i++) await ins(`serie-${i}`, `Série ${i}`, "<p>x</p>");
  const vistos = new Set(); let desde = 0, vueltas = 0, total;
  do { t = (await tool(url, "blog_listar_entradas", { limite: 100, desde })).structuredContent; total = t.total; t.entradas.forEach((e) => vistos.add(e.id)); desde = t.siguiente; vueltas++; } while (desde && vueltas < 20);
  assert.equal(vistos.size, total); assert.equal(total, (await one("SELECT COUNT(*) n FROM posts")).n, "por tandas se llega a todas las notas (antes: tope de 400)");
  t = (await tool(url, "blog_listar_entradas", { buscar: "serie 449" })).structuredContent; assert.deepEqual([t.total, t.entradas[0].titulo], [1, "Série 449"], "busca sin tildes");
  t = await tool(url, "blog_listar_entradas", { categoria: "nada" }); assert.ok(t.isError);

  await env.DB.prepare("INSERT INTO redirects (from_path,to_path) VALUES ('/blog/velha/','/blog/delta-do-tigre-guia-completo/')").run();
  const html = '<h2>A</h2><p>O <a href="/paquetes/city-tour/">City Tour</a> (a partir de R$ 150) é ótimo, custa $& mais.</p><p><a href="/paquetes/city-tour/">Tour</a> por R$ 180,00.</p><p><a href="https://gasparottoviajes.com/blog/nao-existe/">x</a> <a href="/blog/velha/">y</a> <a href="/blog/serie-1/#a">z</a> <a href="/blog/categoria/dicas-de-viagem/">c</a> <a href="https://outro.com/blog/nada/">o</a></p>';
  const nid = await ins("revisar-esta", "Nota para revisar", html, { pub: 1 });
  t = (await tool(url, "blog_listar_entradas", { texto: "r$ 150" })).structuredContent; assert.deepEqual(t.entradas.map((e) => e.id), [nid]); assert.ok(/a partir de R\$ 150/.test(t.entradas[0].fragmento), t.entradas[0].fragmento);
  const rev = async () => (await tool(url, "blog_revisar_entradas", { ids: [nid] })).structuredContent.notas[0];
  let v = await rev(), im = v.importantes.join("|");
  assert.ok(/dice R\$ 150 junto a “City Tour Clássico”, que hoy figura desde R\$ 180/.test(im) && !/180,00/.test(im), im);
  assert.ok(/nao-existe\/ no existe/.test(im) && /serie-1\/ lleva a una nota sin publicar/.test(im) && /imagen principal/.test(im) && !/outro|categoria/.test(im), im);
  assert.ok(v.mejoras.some((x) => /velha\/ cambió de dirección/.test(x)));
  t = (await tool(url, "blog_revisar_entradas", { estado: "borradores" })).structuredContent; assert.equal(t.revisadas, 30); assert.equal(t.siguiente, 30);

  const cambio = [{ buscar: "R$ 150", reemplazar: "R$ 180" }];
  t = await tool(url, "blog_reemplazar_texto", { id: nid, cambios: cambio }); assert.ok(t.isError && /solo puede editar borradores/.test(t.content[0].text), "respeta el permiso en notas publicadas");
  await env.DB.prepare("UPDATE posts SET published=0 WHERE id=?").bind(nid).run();
  t = await tool(url, "blog_reemplazar_texto", { id: nid, cambios: [...cambio, { buscar: "no está", reemplazar: "" }] }); assert.ok(t.isError);
  t = await tool(url, "blog_reemplazar_texto", { id: nid, cambios: [{ buscar: "/paquetes/city-tour/", reemplazar: "/x/" }] }); assert.ok(t.isError && /2 veces/.test(t.content[0].text));
  assert.equal((await one("SELECT content FROM posts WHERE id=?", nid)).content, html, "si algo falla no cambia nada");
  t = await tool(url, "blog_reemplazar_texto", { id: nid, cambios: [...cambio, { buscar: "ótimo", reemplazar: "$& $1 ótimo" }] }); assert.ok(!t.isError, JSON.stringify(t));
  const c2 = (await one("SELECT content FROM posts WHERE id=?", nid)).content; assert.equal(c2, html.replace("R$ 150", () => "R$ 180").replace("ótimo", () => "$& $1 ótimo"));
  assert.ok(!/Precio para revisar/.test(t.content[0].text) && /Enlace roto/.test(t.content[0].text), "al guardar avisa lo que falta");

  t = await tool(url, "blog_editar_entrada", { id: nid, fuentes: [{ nombre: "Turismo BA", url: "https://turismo.buenosaires.gob.ar" }], relacionadas: [id, nid] }); assert.ok(!t.isError);
  t = (await tool(url, "blog_ver_entrada", { id: nid })).structuredContent; assert.equal(t.fuentes[0].nombre, "Turismo BA"); assert.deepEqual(t.relacionadas, [id], "no se relaciona consigo misma");
  await tool(url, "blog_editar_entrada", { id: nid, resumen: "Outro" }); assert.equal((await tool(url, "blog_ver_entrada", { id: nid })).structuredContent.fuentes.length, 1, "editar otra cosa no borra las fuentes");

  // Con "corrige publicadas": la copia previa también guarda las fuentes y se puede deshacer
  await env.DB.prepare("UPDATE posts SET published=1 WHERE id=?").bind(nid).run(); await call("PATCH", "claude-keys/" + kid, { perm: "corregir" }, admin);
  t = await tool(url, "blog_reemplazar_texto", { id: nid, cambios: [{ buscar: "Tour</a> por", reemplazar: "Passeio</a> por" }] }); const vv = t.structuredContent.version_anterior; assert.ok(vv);
  await tool(url, "blog_editar_entrada", { id: nid, fuentes: [] }); assert.equal((await tool(url, "blog_ver_entrada", { id: nid })).structuredContent.fuentes.length, 0);
  await tool(url, "blog_restaurar_version", { id: nid, version: vv }); t = (await tool(url, "blog_ver_entrada", { id: nid })).structuredContent; assert.equal(t.fuentes.length, 1); assert.equal(t.contenido, c2);
  await call("PATCH", "claude-keys/" + kid, { perm: "borradores" }, admin);

  await ins("foto-1", "Bairro", "<p>x</p>", { img: "/media/caminito.jpg", alt: "Casas coloridas do Caminito, em La Boca" }); await ins("foto-2", "Tarde em La Boca", "<p>x</p>", { img: "/media/caminito.jpg" });
  t = (await tool(url, "blog_buscar_fotos", { buscar: "CAMINITO" })).structuredContent; assert.deepEqual([t.total, t.fotos[0].imagen, t.fotos[0].veces_usada], [1, "/media/caminito.jpg", 2]);
}
console.log("✓ notas: listado completo por tandas, búsqueda en el texto, revisión de enlaces y precios, cambios puntuales, fuentes y fotos del sitio");

// 7a-bis) Versión 1.3: publicar y programar varias, el mismo cambio en varias, eventos pasados y resultados
{
  const dia = (n) => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), dmy = (d) => d.split("-").reverse().join("/");
  const ins = (slug, content, x = {}) => env.DB.prepare("INSERT INTO posts (slug,title,content,category,published,image,seo_description) VALUES (?,?,?,?,?,?,?)").bind(slug, x.t || TIT[slug] || slug, content, "dicas-de-viagem", x.pub ?? 0, x.img ?? "/media/a.jpg", "Descrição para o Google com mais de setenta caracteres, para passar no controle.").run().then((r) => r.meta.last_row_id);
  const TIT = { "lote-a": "Abacaxi", "lote-b": "Banana", "lote-c": "Cereja", "lote-d": "Damasco", "lote-e": "Embuste" };
  const post = (i) => one("SELECT * FROM posts WHERE id=?", i), sc = async (u, n, a) => (await tool(u, n, a)).structuredContent;
  await env.DB.prepare("INSERT INTO packages (slug,title,category,price,meta,published) VALUES ('festa','Festa única','city-tour','R$ 900',?,1)").bind(JSON.stringify({ facts: [["Data exclusiva", dmy(dia(2))]] })).run();

  // a enlaza a b; c no tiene foto; d enlaza a c; e vende un evento que para su fecha ya pasó
  const b = await ins("lote-b", "<p>b R$ 10</p>"), a = await ins("lote-a", '<p>a R$ 10 <a href="/blog/lote-b/">b</a></p>'), c = await ins("lote-c", "<p>c</p>", { img: "" }), d = await ins("lote-d", '<p>d <a href="/blog/lote-c/">c</a></p>'), e = await ins("lote-e", '<p><a href="/paquetes/festa/">Festa</a></p>');
  t = await tool(url, "blog_publicar_entradas", { ids: [b] }); assert.ok(t.isError && /no puede publicar/.test(t.content[0].text)); assert.equal((await post(b)).published, 0);
  await call("PATCH", "claude-keys/" + kid, { perm: "corregir" }, admin); t = await tool(url, "blog_publicar_entradas", { ids: [b] }); assert.ok(t.isError, "corregir no es publicar"); await call("PATCH", "claude-keys/" + kid, { perm: "borradores" }, admin);
  assert.equal((await sc(url, "blog_publicar_entradas", { ids: [b], solo_ver: true })).notas.length, 1, "ver el calendario no necesita permiso"); assert.equal((await post(b)).published, 0);
  for (const fecha of ["2020-01-01", "2027-02-31", "mañana"]) assert.ok((await tool(pub, "blog_publicar_entradas", { ids: [b], fecha })).isError, fecha);

  let x = await sc(pub, "blog_publicar_entradas", { ids: [a, b], por_dia: 1, solo_ver: true });
  assert.deepEqual([x.notas.map((n) => n.id), x.no_publicadas.map((n) => n.id)], [[b], [a]], "a saldría antes que la nota que enlaza");
  x = await sc(pub, "blog_publicar_entradas", { ids: [b, c, d, a, e, 999999], por_dia: 1, fecha: dia(0) });
  assert.deepEqual(x.notas.map((n) => [n.id, n.fecha, n.estado]), [[b, dia(0), "publicada"], [a, dia(1), "programada"], [e, dia(2), "programada"]], JSON.stringify(x));
  assert.deepEqual(x.no_publicadas.map((n) => n.id).sort(), [c, d, 999999].sort(), "la que enlaza a una que no sale tampoco sale");
  assert.deepEqual([(await post(b)).published, (await post(a)).publish_date, (await post(c)).published], [1, dia(1), 0]);
  const ve = async (s) => (await site({ request: new Request(`https://x.test/blog/${s}/`), env, next: async () => new Response("", { status: 404 }), waitUntil: () => {} })).status;
  assert.equal(await ve("lote-b"), 200); assert.equal(await ve("lote-a"), 404, "la programada todavía no se ve");
  x = await sc(pub, "blog_publicar_entradas", { ids: [e], fecha: dia(5), solo_ver: true }); assert.ok(/evento que ya pasó/.test(x.no_publicadas[0].motivos.join()), "el evento ya pasó para esa fecha");
  x = await sc(pub, "blog_publicar_entradas", { ids: [c, b], con_problemas: true }); assert.deepEqual([x.notas[0].id, x.no_publicadas[0].motivos[0]], [c, "Ya estaba publicada."]);

  await env.DB.prepare("UPDATE packages SET meta=? WHERE slug='festa'").bind(JSON.stringify({ facts: [["Data exclusiva", dmy(dia(-1))]] })).run();
  assert.ok((await sc(url, "blog_revisar_entradas", { ids: [e] })).notas[0].importantes.some((i) => /evento que ya pasó: “Festa única”/.test(i)));

  // El mismo cambio en varias: respeta permisos, informa las que no lo tienen, guarda copia y se puede deshacer
  const cambios = [{ buscar: "R$ 10", reemplazar: 'R$ 12<script>alert(1)</script>' }];
  x = await sc(url, "blog_reemplazar_en_varias", { ids: [a, b, d], cambios }); assert.deepEqual([x.hecho, x.sin_cambiar.length], [false, 3], "con solo borradores no toca publicadas");
  x = await sc(pub, "blog_reemplazar_en_varias", { ids: [a, b, d], cambios, solo_ver: true }); assert.equal(x.cambiadas.length, 2); assert.ok((await post(b)).content.includes("R$ 10"), "solo_ver no cambia nada");
  x = await sc(pub, "blog_reemplazar_en_varias", { ids: [a, b, d], cambios }); assert.deepEqual([x.cambiadas.map((n) => n.id), x.sin_cambiar.map((n) => n.id)], [[a, b], [d]]);
  const cb = (await post(b)).content; assert.ok(cb.includes("R$ 12") && !/script/i.test(cb), cb); assert.ok((await post(a)).content.includes('href="/blog/lote-b/"'));
  const ver = (await sc(pub, "blog_versiones_entrada", { id: b })).versiones[0].version; await tool(pub, "blog_restaurar_version", { id: b, version: ver }); assert.ok((await post(b)).content.includes("R$ 10"));

  await env.DB.prepare("DELETE FROM page_views").run(); // las visitas de las pruebas de arriba
  const pv = (p, n, k) => env.DB.prepare("INSERT OR REPLACE INTO page_views (path,variant,day,n) VALUES (?,'',date('now',?),?)").bind(p, `-${k} days`, n).run();
  await pv("/blog/lote-b/", 50, 3); await pv("/blog/lote-b/", 80, 40); await pv("/blog/lote-c/", 70, 3); await pv("/blog/lote-b/", 999, 100);
  await env.DB.prepare("INSERT INTO leads (source,page) VALUES ('whatsapp','/blog/lote-b/')").run();
  x = await sc(url, "blog_resultados", { buscar: "lote" }); assert.deepEqual(x.notas.map((n) => [n.id, n.visitas, n.visitas_periodo_anterior, n.toques_whatsapp]), [[c, 70, 0, 0], [b, 50, 80, 1]], JSON.stringify(x));
  assert.equal((await sc(url, "blog_resultados", { buscar: "lote", orden: "bajan" })).notas[0].id, b); assert.equal((await sc(url, "blog_resultados", { orden: "whatsapp" })).notas[0].id, b);

  // Cloudflare permite 50 consultas por pedido: el lote más grande tiene que entrar
  const ids = []; const L3 = (i) => String.fromCharCode(98 + (i % 20)) + "aeiou"[i % 5] + String.fromCharCode(98 + Math.floor(i / 20)) + "ux"; for (let i = 0; i < 60; i++) ids.push(await ins("tope-" + i, "<p>R$ 77</p>", { t: L3(i) }));
  let n = 0; const real = env.DB.prepare, lote = env.DB.batch; let enLote = false;
  const cuenta = (q) => ({ ...q, bind: (...v) => cuenta(q.bind(...v)), run: () => { if (!enLote) n++; return q.run(); }, first: () => { n++; return q.first(); }, all: () => { n++; return q.all(); } });
  env.DB.prepare = (q) => cuenta(real(q)); env.DB.batch = async (l) => { n++; enLote = true; try { return await lote(l); } finally { enLote = false; } };
  for (const [h, a2] of [["blog_publicar_entradas", { ids }], ["blog_reemplazar_en_varias", { ids: ids.slice(0, 20), cambios: [{ buscar: "77", reemplazar: "78" }] }], ["blog_revisar_entradas", { limite: 60 }], ["blog_resultados", {}]]) { n = 0; const z = await tool(pub, h, a2); assert.ok(!z.isError, JSON.stringify(z)); assert.ok(n < 25, `${h}: ${n} consultas`); }
  env.DB.prepare = real; env.DB.batch = lote;
  assert.equal((await one("SELECT COUNT(*) n FROM posts WHERE slug LIKE 'tope-%' AND published=1")).n, 60); assert.equal((await one("SELECT COUNT(*) n FROM posts WHERE content LIKE '%78%'")).n, 20);
}
console.log("✓ varias notas: publicar y programar con control previo, el mismo cambio en varias con copia, eventos pasados, resultados y tope de consultas");

// 7a-ter) Canibalización: con títulos reales del blog y búsquedas reales de Search Console
{
  const sc = async (u, n, a) => (await tool(u, n, a)).structuredContent, N = { melhoresp: ["melhores-parrillas-de-buenos-aires", "Melhores parrillas de Buenos Aires: onde comer e preços"], epoca: ["melhor-epoca-para-ir-a-buenos-aires", "Melhor época para ir a Buenos Aires: guia completo"], cambio: ["cambio-na-argentina-real-ou-dolar", "Câmbio em Buenos Aires: levar real ou dólar?"],
    chile: ["cambio-no-chile-real-ou-dolar", "Câmbio no Chile: levar real ou dólar para Santiago?"], ficar: ["onde-ficar-em-buenos-aires-melhores-bairros", "Onde ficar em Buenos Aires: os 6 melhores bairros"], seguro: ["buenos-aires-e-perigoso-seguranca", "Buenos Aires é perigoso? Guia de segurança 2027"], chip: ["chip-ou-esim-na-argentina", "Chip ou eSIM na Argentina: qual vale mais a pena?"],
    inverno: ["roupa-para-buenos-aires-no-inverno", "Roupa para Buenos Aires no inverno: o que levar na mala"], jan: ["buenos-aires-em-janeiro", "Buenos Aires em janeiro: clima e o que fazer"], colonia: ["bate-volta-colonia-del-sacramento-vale-a-pena", "Bate-volta a Colonia del Sacramento: vale a pena?"], tigre: ["como-ir-a-tigre-saindo-de-buenos-aires", "Como ir a Tigre saindo de Buenos Aires: 5 jeitos"],
    trazer: ["o-que-trazer-de-buenos-aires-para-o-brasil", "O que trazer de Buenos Aires para o Brasil (regras 2027)"], vinho: ["como-levar-vinho-da-argentina-para-o-brasil", "Como levar vinho da Argentina para o Brasil na mala"], r4: ["roteiro-4-dias-em-buenos-aires", "Roteiro de 4 dias em Buenos Aires: o que fazer dia a dia"], r5: ["roteiro-5-dias-em-buenos-aires", "Roteiro de 5 dias em Buenos Aires: dia a dia com preços"], bari: ["bariloche-com-criancas", "Bariloche com crianças: roteiro de 4 dias por idade"] };
  const html = { trazer: "<h2>Alfajor e doce de leite</h2><p>x</p><h2>Quantas garrafas de vinho posso trazer?</h2><p>y</p>" }, id = {};
  for (const [k, [slug, title]] of Object.entries(N)) id[k] = (await env.DB.prepare("INSERT INTO posts (slug,title,content,category,published,image,seo_description) VALUES (?,?,?,?,?,?,?)").bind(slug, title, html[k] || "<p>x</p>", "dicas-de-viagem", k === "bari" ? 0 : 1, "/media/a.jpg", "d".repeat(100)).run()).meta.last_row_id;
  for (const [tema, k] of [["Onde comer carne em Buenos Aires", "melhoresp"], ["Qual a melhor época para visitar Buenos Aires?", "epoca"], ["Levar dólar ou real para a Argentina?", "cambio"], ["Bairros para se hospedar em Buenos Aires", "ficar"], ["É seguro viajar para Buenos Aires?", "seguro"], ["Internet no celular na Argentina", "chip"], ["O que levar na mala para Buenos Aires no inverno", "inverno"]]) {
    const x = await sc(url, "blog_canibalizacion", { tema }); assert.ok(x.notas[0]?.id === id[k] && x.notas[0].nivel === "misma búsqueda", `${tema}: ${JSON.stringify(x.notas.slice(0, 2))}`); assert.ok(/Ya hay una nota/.test(x.conclusion));
    const antes = (await one("SELECT COUNT(*) n FROM posts")).n; t = await tool(url, "blog_crear_entrada", { titulo: tema, contenido: "<p>x</p>" }); assert.ok(t.isError && t.content[0].text.includes("#" + id[k])); assert.equal((await one("SELECT COUNT(*) n FROM posts")).n, antes, "no crea la segunda");
  }
  for (const [tema, k] of [["Como chegar a Tigre de trem", "tigre"], ["Passeio de um dia a Colonia saindo de Buenos Aires", "colonia"]]) assert.equal((await sc(url, "blog_canibalizacion", { tema })).notas[0]?.id, id[k], tema);
  // El título para Google también compite: el caso real del 2/1/2027 (vino y "o que trazer")
  await env.DB.prepare("UPDATE posts SET seo_title='Quantas garrafas de vinho posso trazer da Argentina?' WHERE id=?").bind(id.vinho).run();
  assert.equal((await sc(url, "blog_canibalizacion", { tema: "Quantas garrafas de vinho posso trazer da Argentina" })).notas[0].nivel, "misma búsqueda");
  assert.ok((await sc(url, "blog_canibalizacion", { id: id.vinho })).notas.find((n) => n.id === id.trazer)?.secciones_que_ya_lo_responden.length);
  let x = await sc(url, "blog_canibalizacion", { tema: "Quantas garrafas de vinho posso trazer da Argentina" }); assert.deepEqual(x.notas.find((n) => n.id === id.trazer)?.secciones_que_ya_lo_responden, ["Quantas garrafas de vinho posso trazer?"], JSON.stringify(x.notas)); assert.ok(/Ya hay una nota/.test(x.conclusion));
  x = await sc(url, "blog_canibalizacion", { tema: "Observação de baleias em Puerto Madryn" }); assert.ok(/Libre/.test(x.conclusion) && !x.notas.length, JSON.stringify(x));
  assert.ok((await sc(url, "blog_canibalizacion", { tema: "City Tour em Buenos Aires" })).productos_del_tema.some((p) => p.enlace_interno === "/paquetes/city-tour/"));
  // Otro país, otra cantidad de días u otro mes no es la misma búsqueda
  x = await sc(url, "blog_canibalizacion", { limite: 100 }); const pares = x.lista.map((p) => p.notas.map((n) => n.id).sort().join()), par = (a, b) => pares.includes([id[a], id[b]].sort().join());
  assert.ok(!par("cambio", "chile") && !par("r4", "r5") && !par("r4", "bari"), JSON.stringify(x.lista.slice(0, 5))); assert.ok(x.lista[0].notas.every((n) => "visitas_30_dias" in n));
  assert.ok(!(await sc(url, "blog_canibalizacion", { id: id.jan })).notas.some((n) => n.nivel === "misma búsqueda")); assert.ok((await tool(url, "blog_canibalizacion", { id: 999999 })).isError);
  // Con la explicación se crea igual y queda el aviso; al publicar en lote vuelve a frenarse
  t = await tool(url, "blog_crear_entrada", { titulo: "Onde comer carne em Buenos Aires", contenido: "<p>x</p>", imagen: "/media/a.jpg", seo_descripcion: "d".repeat(100), es_distinta: "Compara o rodízio com a parrilla à la carte" });
  assert.ok(!t.isError && /misma búsqueda que #/.test(t.content[0].text), t.content[0].text);
  await env.DB.prepare("UPDATE posts SET title='As melhores parrillas de Buenos Aires', slug='as-melhores-parrillas-de-buenos-aires' WHERE id=?").bind(t.structuredContent.id).run();
  x = await sc(pub, "blog_publicar_entradas", { ids: [t.structuredContent.id], solo_ver: true }); assert.ok(x.notas.length === 0 && /misma búsqueda/.test(x.no_publicadas[0].motivos[0]), JSON.stringify(x));
}
console.log("✓ canibalización: reconoce la misma búsqueda con otras palabras, separa destinos, días y meses, mira las secciones y frena la nota repetida");

// 7b) Paquetes y servicios: crear en borrador (precios con R$, opciones, incluye, datos), ver, editar, permisos
t = await tool(url, "paquetes_listar_categorias");
const pcat = t.structuredContent.categorias[0].clave; assert.ok(pcat, "hay categorías de paquetes");
t = await tool(url, "paquete_crear", { titulo: "Tango com Jantar", tipo: "servicio", categoria: pcat, resumen: "Jantar e show no centro.", contenido: "Uma noite **inesquecível**.",
  opciones: [{ nombre: "Somente show", precio: "R 210" }, { nombre: "Jantar e show", precio: "R$ 475", precio_anterior: "R$ 500", detalle: "Jantar de 3 etapas" }],
  incluye: ["Traslado ida e volta", "Bebidas"], no_incluye: ["Gorjetas"], datos: [{ etiqueta: "Duração", valor: "3h" }], horarios: ["20:30"], mejor_precio: true, precio_boleteria: "R 600",
  politicas: [{ tipo: "cancelacion", texto: "Sem custo até 48h antes." }], publicar: true });
assert.ok(t.isError && /no puede publicar/.test(t.content[0].text), "clave de borradores no publica paquetes");
t = await tool(url, "paquete_crear", { titulo: "Tango com Jantar", tipo: "servicio", categoria: pcat, resumen: "Jantar e show no centro.", contenido: "Uma noite **inesquecível**.",
  opciones: [{ nombre: "Somente show", precio: "R 210" }, { nombre: "Jantar e show", precio: "R$ 475", precio_anterior: "R$ 500", detalle: "Jantar de 3 etapas" }],
  incluye: ["Traslado ida e volta", "Bebidas"], no_incluye: ["Gorjetas"], datos: [{ etiqueta: "Duração", valor: "3h" }], horarios: ["20:30"], mejor_precio: true, precio_boleteria: "R 600",
  politicas: [{ tipo: "cancelacion", texto: "Sem custo até 48h antes." }] });
assert.ok(!t.isError, JSON.stringify(t)); const pid = t.structuredContent.id;
assert.equal(t.structuredContent.estado, "borrador"); assert.ok(/#packages\/\d+$/.test(t.structuredContent.editar_en_el_panel));
let pk = await one("SELECT * FROM packages WHERE id=?", pid);
assert.equal(pk.published, 0); assert.equal(pk.price, "R$ 210", "precio desde = opción más barata, con R$"); assert.equal(pk.details, "Traslado ida e volta\nBebidas");
assert.ok(pk.content.includes("<strong>inesquecível</strong>"), "Markdown → HTML");
let pm = JSON.parse(pk.meta); assert.equal(pm.kind, "servicio"); assert.equal(pm.best, 1); assert.equal(pm.box, "R$ 600"); assert.deepEqual(pm.times, [["20:30", ""]]); assert.equal(pm.options[1][2], "R$ 500"); assert.equal(pm.policies[0][0], "cancelacion");
t = await tool(url, "paquete_ver", { id: pid }); assert.equal(t.structuredContent.opciones.length, 2); assert.equal(t.structuredContent.datos[0].valor, "3h");
t = await tool(url, "paquete_editar", { id: pid, resumen: "Show de tango com jantar e traslado." });
pk = await one("SELECT * FROM packages WHERE id=?", pid); pm = JSON.parse(pk.meta);
assert.equal(pk.excerpt, "Show de tango com jantar e traslado."); assert.equal(pm.options.length, 2, "editar no borra lo que no se manda"); assert.equal(pk.details, "Traslado ida e volta\nBebidas");
t = await tool(url, "paquete_crear", { titulo: "Pacote Tango + City", tipo: "paquete", categoria: pcat, servicios_incluidos: [{ servicio: "city-tour", dia: 1 }, { servicio: "tango-com-jantar", dia: 2 }], precio: "R$ 600" });
assert.ok(!t.isError, JSON.stringify(t)); assert.deepEqual(JSON.parse((await one("SELECT meta FROM packages WHERE id=?", t.structuredContent.id)).meta).parts, ["city-tour", "tango-com-jantar"]);
t = await tool(url, "paquete_editar", { id: 1, precio: "R$ 1" });
assert.ok(t.isError && /publicado/.test(t.content[0].text), "clave de borradores no toca productos publicados");
assert.equal((await one("SELECT price FROM packages WHERE id=1")).price, "R$ 180");
t = await tool(url, "paquetes_listar", { estado: "borradores" }); assert.equal(t.structuredContent.productos.length, 2);
t = await tool(pub, "paquete_editar", { id: pid, publicar: true }); assert.equal(t.structuredContent.estado, "publicado");
t = await tool(url, "paquete_crear", { titulo: "Sem categoria", categoria: "no-existe" }); assert.ok(t.isError && /Categorías disponibles/.test(t.content[0].text));
console.log("✓ paquetes: crea y edita en borrador (R$, opciones, incluye, políticas, paquetes con servicios), no publica ni toca lo publicado sin permiso");

// 8) Revocar corta el acceso en el acto; el sitio deja pasar /mcp a la función
await call("DELETE", "claude-keys/" + row.id, null, admin);
r = await mcp(url, "tools/list", null, { ip: "10.4.0.2" }); assert.equal(r.status, 401);
const passed = await site({ request: new Request("https://x.test/mcp/" + token, { method: "POST" }), env, next: async () => new Response("next"), waitUntil: () => {} });
assert.equal(await passed.text(), "next", "el middleware no intercepta /mcp");
assert.ok(mdToHtml("# Título\nlinha").startsWith("<h2>"), "un # de Markdown no genera un segundo H1");
console.log("✓ revocar: la dirección deja de funcionar al instante");

console.log("\nTodo OK");
