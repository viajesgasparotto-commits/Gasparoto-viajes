// Fallos encontrados en la revisión del 2/1/2027: cada bloque reproduce uno. Uso: npm run test:revision
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ensureSchema } from "../functions/lib/schema.js";
import { addDays, bookingConfig, createBooking, todayBA } from "../functions/lib/booking.js";
import { conciliarPix, createPix, syncPayment } from "../functions/lib/pix.js";
import { createMpar, syncMparRef } from "../functions/lib/mpar.js";
import { itemForLang, textoDePrecio } from "../functions/lib/translations.js";
import { overlayPkgs } from "../functions/lib/sitio-es.js";
import { metaCatalog, sitemap } from "../functions/lib/feeds.js";
import { restoreExpired } from "../functions/lib/ofertas.js";
import { sanitizeHtml } from "../functions/lib/seo.js";
import { resetCatalogo, systemPrompt } from "../functions/lib/asistente.js";
import { reservar } from "../functions/lib/herramientas.js";
import { onRequest as api } from "../functions/api/[[path]].js";
import { onRequest as pages } from "../functions/_middleware.js";

const db = new DatabaseSync(":memory:");
// Igual que D1: más de 100 valores en una consulta es un error.
const mk = (sql, a = []) => {
  const ok = () => { if (a.length > 100) throw new Error("D1_ERROR: too many SQL variables"); };
  const run = () => { ok(); const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; };
  const all = () => { ok(); return { results: db.prepare(sql).all(...a) }; };
  return { bind: (...x) => mk(sql, x), _r: () => (/^\s*(SELECT|WITH)/i.test(sql) ? all() : run()), run: async () => run(), all: async () => all(), first: async () => { ok(); return db.prepare(sql).get(...a) ?? null; } };
};
const DB = { prepare: (s) => mk(s), batch: async (l) => l.map((x) => x._r()) };
await ensureSchema(DB);
const env = { DB, WOOVI_APP_ID: "app", MPAR_ACCESS_TOKEN: "AR", SITE_URL: "https://x.test", SITE_LANG: "pt-BR", ADMIN_PASSWORD: "clave-general-123", GEMINI_API_KEY: "g" };
let cookie = "", ip = 0;
const pedir = (method, path, body) => api({ request: new Request("https://x.test/api/" + path, { method, headers: { "content-type": "application/json", cookie, "cf-connecting-ip": "10.3.0." + (ip++ % 250) }, body: body && JSON.stringify(body) }), env, params: { path: path.split("?")[0].split("/") } });
const call = async (...a) => { const r = await pedir(...a), c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0]; return { s: r.status, ...(await r.json().catch(() => ({}))) }; };
await call("POST", "login", { password: "clave-general-123" }); await call("GET", "categories"); await call("POST", "categories", { kind: "packages", slug: "buenos-aires", label: "Buenos Aires" });
const nueva = (slug, o = {}) => { const k = { slug, title: slug, category: "buenos-aires", price: "R$ 100", image: "/media/a.jpg", content: "<p>Texto</p>", published: 1, meta: "{}", booking_enabled: 1, min_pax: 1, max_pax: 8, daily_capacity: 90, weekdays: "0,1,2,3,4,5,6", min_advance_days: 1, horizon_days: 90, pay_mode: "pix", ...o }; return Number(db.prepare(`INSERT INTO packages (${Object.keys(k)}) VALUES (${Object.keys(k).map(() => "?")})`).run(...Object.values(k)).lastInsertRowid); };
const fila = (t, id) => db.prepare(`SELECT * FROM ${t} WHERE id=?`).get(id), dia = addDays(todayBA(), 3), fallos = [];
const caso = async (n, f) => { try { await f(); console.log("✓ " + n); } catch (e) { fallos.push(n); console.log("✗ " + n + "\n    " + e.stack.slice(0, 900)); } };
const pagina = (path) => pages({ request: new Request("https://x.test" + path), env, next: async () => new Response("<html><head></head><body></body></html>", { headers: { "content-type": "text/html" } }), waitUntil() {}, params: {} });

// Woovi y Mercado Pago simulados
const pix = new Map(), pref = new Map(); let pagosMp = [], mpCaido = 0, pixCaido = 0;
globalThis.fetch = async (url, init = {}) => {
  const u = String(url), m = init.method || "GET";
  if (u.includes("woovi")) {
    if (pixCaido) return new Response("{}", { status: pixCaido });
    const ref = decodeURIComponent((u.match(/charge\/(gv-[^/?]+)/) || [])[1] || "");
    if (m === "POST") { const b = JSON.parse(init.body); pix.set(b.correlationID, { correlationID: b.correlationID, status: "ACTIVE", value: b.value, brCode: "000201" + b.correlationID }); return Response.json({ charge: pix.get(b.correlationID), brCode: "000201" + b.correlationID }); }
    if (m === "DELETE") { pix.delete(ref); return Response.json({}); }
    return pix.has(ref) ? Response.json({ charge: pix.get(ref) }) : new Response("{}", { status: 404 });
  }
  if (u.includes("mercadopago")) {
    if (mpCaido) return new Response("{}", { status: mpCaido });
    if (m === "POST") { const id = "pref-" + (pref.size + 1); pref.set(id, { ...JSON.parse(init.body) }); return Response.json({ id, init_point: "https://www.mercadopago.com.ar/x?" + id }, { status: 201 }); }
    if (m === "PUT") { pref.get(u.split("/").pop()).vencida = true; return Response.json({}); }
    const q = u.match(/external_reference=([^&]+)/); if (q) return Response.json({ results: pagosMp.filter((x) => x.external_reference === decodeURIComponent(q[1])) });
    const g = u.match(/payments\/(\d+)$/), x = g && pagosMp.find((y) => y.id === +g[1]); return x ? Response.json(x) : new Response("{}", { status: 404 });
  }
  return new Response("{}", { status: 404 });
};
let tel = 5511940000000, pid = 9000;
const city = nueva("city"), P = () => fila("packages", city);
const reserva = async (o = {}) => { const r = await createBooking(DB, env, P(), { day: dia, pax: 2, adults: 2, name: "Ana", phone: String(tel++), ...o }); assert.ok(r.ok, r.error); return fila("bookings", r.id); };
const conPix = async () => { const b = await reserva(); await createPix(DB, env, { ...b, hold_left: 900 }, P()); return fila("bookings", b.id); };
const conMp = async (b0) => { const b = b0 || (await reserva()); const r = await createMpar(DB, env, { ...b, hold_left: 900 }, P(), 200); assert.ok(r.ok, r.detail); return fila("bookings", b.id); };
const pagarMp = (b) => { const x = { id: pid++, status: "approved", currency_id: "ARS", transaction_amount: b.mpar_amount / 100, external_reference: b.mpar_ref }; pagosMp.push(x); return x.id; };
const pagarPix = (b) => { pix.get(b.payment_ref).status = "COMPLETED"; };
const estado = (b) => call("GET", `book/status?id=${b.id}&token=${b.token}`);

await caso("panel: se pueden borrar más de 100 consultas juntas", async () => {
  const ids = Array.from({ length: 260 }, () => Number(db.prepare("INSERT INTO leads (name, source) VALUES ('x','form')").run().lastInsertRowid));
  const r = await call("POST", "leads/borrar", { ids }); assert.equal(r.deleted, 260, JSON.stringify(r)); assert.equal(db.prepare("SELECT COUNT(*) n FROM leads").get().n, 0);
});
await caso("el precio en español e inglés es siempre el del panel, no el que quedó en la traducción", async () => {
  const id = nueva("puerto", { price: "R$ 883,34", price_old: "R$ 950" }), sin = nueva("a-medida", { price: "Consultar" });
  const tr = (ref, lang, slug, d) => db.prepare("INSERT INTO translations (kind, ref_id, lang, slug, data, status) VALUES ('packages',?,?,?,?,'publicada')").run(ref, lang, slug, JSON.stringify(d));
  for (const l of ["es", "en"]) { tr(id, l, "puerto-" + l, { title: "T " + l, price: "R$ 443,34", price_old: "R$ 500" }); tr(sin, l, "medida-" + l, { title: "M", price: l === "en" ? "Ask us" : "Consultar" }); }
  for (const l of ["es", "en"]) {
    const { p } = await itemForLang(DB, "packages", "packages", "puerto-" + l, l); assert.equal(p.price, "R$ 883,34"); assert.equal(p.price_old, "R$ 950"); assert.equal(p.title, "T " + l);
    const [o] = overlayPkgs([fila("packages", id)], { pkgTr: { [l]: new Map([[id, { slug: "puerto-" + l, data: { title: "T", price: "R$ 443,34", price_old: "R$ 500" } }]]) } }, l); assert.equal(o.price, "R$ 883,34");
  }
  assert.equal((await itemForLang(DB, "packages", "packages", "medida-en", "en")).p.price, "Ask us", "un texto sin número sí se traduce");
  assert.deepEqual(textoDePrecio({ price: "" }, { title: "a", price: "R$ 10" }), { title: "a" }, "un precio que el panel no tiene no se inventa");
});
await caso("un evento que ya pasó no se vende, no va a Meta ni a Google y su página lleva a la categoría", async () => {
  const facts = (d) => JSON.stringify({ facts: [["Data exclusiva", d]] }), [y, m, d] = addDays(todayBA(), 9).split("-");
  nueva("reveillon-viejo", { meta: facts("31/12/2020") }); nueva("fiesta-nueva", { meta: facts(`${d}/${m}/${y}`) });
  const csv = await (await metaCatalog(env)).text(), xml = await (await sitemap(env)).text();
  for (const t of [csv, xml]) { assert.ok(!t.includes("reveillon-viejo")); assert.ok(t.includes("fiesta-nueva")); assert.ok(t.includes("/city/")); }
  assert.equal(bookingConfig(db.prepare("SELECT * FROM packages WHERE slug='reveillon-viejo'").get()).enabled, false); assert.equal(bookingConfig(db.prepare("SELECT * FROM packages WHERE slug='fiesta-nueva'").get()).enabled, true);
  const r = await pagina("/paquetes/reveillon-viejo/"); assert.equal(r.status, 302); assert.match(r.headers.get("location"), /\/paquetes\/categoria\/buenos-aires\/$/);
  assert.equal((await pagina("/paquetes/fiesta-nueva/")).status, 200);
});
await caso("oferta vencida: el paquete con precio automático también vuelve al precio normal", async () => {
  nueva("tigre", { price: "R$ 80", meta: JSON.stringify({ flash: "2020-01-01T10:00", snap: { price: "R$ 200", price_old: "", options: [], qty: [], unit_lbl: "" } }) });
  const k = nueva("combo", { price: "R$ 80", meta: JSON.stringify({ kind: "paquete", auto: 1, parts: ["tigre"], plan: [["tigre", 1, "", ""]] }) });
  await restoreExpired(DB); assert.match(fila("packages", k).price, /200/);
});

await caso("Mercado Pago no contesta al verificar: el aviso se pide de nuevo, no se da por recibido", async () => {
  const b = await conMp(), id = pagarMp(b), aviso = () => call("POST", "pay/mpar?type=payment&data.id=" + id, { type: "payment", data: { id } });
  mpCaido = 500; assert.equal((await aviso()).s, 503); assert.equal(fila("bookings", b.id).status, "pendiente");
  mpCaido = 0; assert.equal((await aviso()).s, 200); assert.equal(fila("bookings", b.id).status, "pagada");
  assert.equal((await call("POST", "pay/mpar?type=payment&data.id=1234567", { type: "payment" })).s, 200, "un pago que no existe no se reintenta para siempre");
});
await caso("un pago de Mercado Pago cuyo aviso se perdió lo encuentra la pasada automática, aunque el Pix esté caído", async () => {
  const a = await conPix(), b = await conMp(), c = await conMp(); pagarMp(b);
  db.prepare("UPDATE bookings SET created_at=datetime('now','-20 minutes'), status='vencida', hold_until='' WHERE id IN (?,?,?)").run(a.id, b.id, c.id);
  pixCaido = 503; const r = await conciliarPix(DB, env); pixCaido = 0;
  assert.deepEqual(r.pagadas, [b.id]); assert.equal(fila("bookings", b.id).paid_with, "mercadopago"); assert.equal(fila("bookings", c.id).status, "vencida"); assert.equal(fila("bookings", a.id).pay_checked_at, "");
  const d = await conMp(await conPix()); pagarMp(d); db.prepare("UPDATE bookings SET created_at=datetime('now','-20 minutes') WHERE id=?").run(d.id);
  await conciliarPix(DB, env); assert.equal(fila("bookings", d.id).status, "pagada", "abrió los dos y pagó con Mercado Pago");
});
await caso("cancelar (cliente o panel) pregunta antes si entró el pago de Mercado Pago y, si no, anula el cobro", async () => {
  const a = await conMp(); pagarMp(a); assert.equal((await call("POST", "book/cancel", { id: a.id, token: a.token })).paid, true); assert.equal(fila("bookings", a.id).status, "pagada");
  const b = await conMp(); pagarMp(b); assert.equal((await call("PUT", "bookings/" + b.id, { status: "cancelada" })).s, 409); assert.equal(fila("bookings", b.id).status, "pagada");
  const c = await conMp(); assert.equal((await call("PUT", "bookings/" + c.id, { status: "cancelada" })).s, 200); assert.ok(pref.get(c.mpar_pref).vencida);
});
await caso("quien paga por un medio ya no puede pagar por el otro, y un pago doble queda avisado", async () => {
  const a = await conMp(await conPix()); pagarPix(a); await syncPayment(DB, env, a.payment_ref); assert.ok(pref.get(a.mpar_pref).vencida);
  const b = await conMp(await conPix()); pagarMp(b); await syncMparRef(DB, env, b.mpar_ref); assert.ok(!pix.has(b.payment_ref));
  pagarMp(a); await syncMparRef(DB, env, a.mpar_ref); assert.equal(fila("bookings", a.id).paid_with, "pix"); assert.equal(db.prepare("SELECT COUNT(*) n FROM errores WHERE donde='Pago doble'").get().n, 1);
});
await caso("marcar como pagada a mano: queda la fecha, anula el cobro abierto y se puede deshacer", async () => {
  const a = await conPix(); assert.equal((await call("PUT", "bookings/" + a.id, { status: "pagada" })).s, 200);
  let f = fila("bookings", a.id); assert.ok(f.paid_at); assert.equal(f.paid_with, "manual"); assert.ok(!pix.has(a.payment_ref));
  await call("PUT", "bookings/" + a.id, { status: "pendiente" }); f = fila("bookings", a.id); assert.equal(f.paid_at, ""); assert.equal(f.paid_with, "");
  const b = await conPix(); pagarPix(b); assert.equal((await call("PUT", "bookings/" + b.id, { status: "pagada" })).s, 200); assert.equal(fila("bookings", b.id).paid_with, "pix", "si el pago había entrado, queda como Pix");
});
await caso("no se borra una reserva con un pago abierto", async () => {
  const a = await conPix(); assert.equal((await call("DELETE", "bookings/" + a.id)).s, 409); await call("PUT", "bookings/" + a.id, { status: "cancelada" }); assert.equal((await call("DELETE", "bookings/" + a.id)).s, 200);
  const b = await reserva(); assert.equal((await call("DELETE", "bookings/" + b.id)).s, 200, "sin cobro generado se borra como siempre");
});
await caso("pagó justo al vencer: al volver a la página ve su pago, no 'venció'", async () => {
  for (const [hacer, pagar] of [[conPix, pagarPix], [conMp, pagarMp]]) {
    const b = await hacer(); db.prepare("UPDATE bookings SET status='vencida', hold_until=datetime('now','-5 minutes') WHERE id=?").run(b.id);
    assert.equal((await estado(b)).status, "vencida"); pagar(b); const r = await estado(b); assert.equal(r.paid, true, JSON.stringify(r)); assert.equal(fila("bookings", b.id).status, "pagada");
  }
});
await caso("la página de regreso de Mercado Pago sale en el idioma de la reserva", async () => {
  for (const [lang, txt, casa] of [["pt-BR", "Pagamento recebido!", 'href="/"'], ["es", "¡Pago recibido!", 'href="/es/"'], ["en", "Payment received!", 'href="/en/"']]) {
    const b = await conMp(); db.prepare("UPDATE bookings SET lang=? WHERE id=?").run(lang, b.id); pagarMp(b);
    const h = await (await pedir("GET", `book/gracias?id=${b.id}&token=${b.token}`)).text(); assert.ok(h.includes(txt), lang); assert.ok(h.includes(casa)); assert.ok(h.includes(`lang="${lang}"`));
  }
});

await caso("Gaspi no recomienda notas programadas que todavía no salieron", async () => {
  const nota = (slug, d) => db.prepare("INSERT INTO posts (slug, title, content, published, publish_date) VALUES (?,?,'x',1,?)").run(slug, slug, d);
  nota("nota-de-hoy", todayBA()); nota("nota-futura", addDays(todayBA(), 20)); resetCatalogo(); const s = await systemPrompt(env, {}); assert.ok(s.includes("nota-de-hoy")); assert.ok(!s.includes("nota-futura"));
});
await caso("Gaspi pide la edad de cada niño antes de decir el total", async () => {
  nueva("con-ninos", { accepts_children: 1, kids_policy: JSON.stringify({ tiers: [{ from: 0, to: 3, pct: 0 }, { from: 4, to: 11, pct: 50 }] }) });
  const pedido = (x) => reservar(env, `producto: con-ninos | fecha: ${dia} | ${x} | nombre: Bia Souza`, { contact: "5511933330000", channel: "whatsapp" });
  assert.match((await pedido("adultos: 2 | ninos: 2 | edades: 5")).texto, /falta la edad de cada niño/); assert.match((await pedido("adultos: 0 | ninos: 1 | edades: 5")).texto, /al menos 1 adulto/);
  assert.doesNotMatch((await pedido("adultos: 2 | ninos: 1 | edades: 5")).texto, /falta la edad/);
});
await caso("un carácter imposible en un enlace pegado no tira la página", async () => {
  assert.ok(sanitizeHtml('<p><a href="/a&#99999999;b">hola</a> <a href="/a&#xFFFFFFF;b">chau</a></p>').includes("hola"));
});
await caso("video: pedir 'los últimos N bytes' responde el tamaño correcto", async () => {
  env.IMAGES = { get: async (k, o) => ({ size: 1000, body: "x".repeat(200), httpMetadata: { contentType: "video/mp4" }, ...(o ? { range: { suffix: 200 } } : {}) }) };
  const r = await pages({ request: new Request("https://x.test/media/a.mp4", { headers: { range: "bytes=-200" } }), env, next: async () => new Response(""), waitUntil() {}, params: {} });
  assert.equal(r.status, 206); assert.equal(r.headers.get("content-range"), "bytes 800-999/1000"); assert.equal(r.headers.get("content-length"), "200");
});

if (fallos.length) { console.log(`\nFallaron ${fallos.length}: ${fallos.join(" · ")}`); process.exit(1); }
console.log("\nTodo OK");
process.exit(0);
