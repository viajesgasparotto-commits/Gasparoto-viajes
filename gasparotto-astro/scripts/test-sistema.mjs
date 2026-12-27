// Backend: avisos de pago que no se pierden, conciliación, papelera, versiones, ediciones simultáneas, fallas registradas y arranque liviano.
// Uso: npm run test:sistema
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest as api } from "../functions/api/[[path]].js";
import { conciliarPix } from "../functions/lib/pix.js";
import { addDays, todayBA } from "../functions/lib/booking.js";

let consultas = 0;
const mkDb = (db) => { const mk = (sql, args = []) => ({ sql, bind: (...a) => mk(sql, a), run: async () => { consultas++; const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => { consultas++; return db.prepare(sql).get(...args) ?? null; }, all: async () => { consultas++; return { results: db.prepare(sql).all(...args) }; } }); return { prepare: (s) => mk(s), batch: async (l) => { for (const x of l) await x.run(); return []; } }; };
const raw = new DatabaseSync(":memory:"), DB = mkDb(raw);
const env = { DB, SITE_URL: "https://x.test", ADMIN_PASSWORD: "clave-general-123", MP_ACCESS_TOKEN: "T", IA_CRON_KEY: "cron-123456" };
let caido = false; const pagos = new Map(); let nid = 7000;
globalThis.fetch = async (u, o = {}) => { u = String(u);
  if (u.endsWith("/v1/payments") && o.method === "POST") { const b = JSON.parse(o.body), id = nid++; pagos.set(String(id), { id, status: "pending", transaction_amount: b.transaction_amount, currency_id: "BRL", external_reference: b.external_reference }); return Response.json({ id, point_of_interaction: { transaction_data: { qr_code: "PIX" + id } } }); }
  const m = u.match(/\/v1\/payments\/(\d+)$/); if (caido) { if (caido === "red") throw new Error("sin red"); return new Response("{}", { status: caido }); }
  return m && pagos.has(m[1]) ? Response.json(pagos.get(m[1])) : new Response("{}", { status: 404 }); };
let cookie = "", ip = 0;
const call = async (method, path, body, h = {}) => { const r = await api({ request: new Request("https://x.test/api/" + path, { method, headers: { "content-type": "application/json", cookie, "cf-connecting-ip": "10.2.0." + (ip++ % 250), ...h }, body: body && JSON.stringify(body) }), env, params: { path: path.split("?")[0].split("/") } }); const c = (r.headers.get("set-cookie") || "").match(/gv_admin=[\w.]+/); if (c) cookie = c[0]; return { s: r.status, d: await r.json().catch(() => null) }; };
await call("POST", "login", { password: "clave-general-123" }); await call("GET", "categories"); await call("POST", "categories", { kind: "packages", slug: "paseos", label: "Paseos" });
const cat = raw.prepare("SELECT slug FROM categories WHERE kind='packages' LIMIT 1").get().slug;
const pk = (await call("POST", "packages", { title: "Tigre", category: cat, price: "R$ 200", published: 1, content: "<p>Hola</p>", seo_title: "Tigre original", details: "Barco", meta: JSON.stringify({ kind: "servicio", facts: [["Duración", "4 h"]] }) })).d.id;
await call("PUT", "booking-config/" + pk, { booking_enabled: 1, min_pax: 1, max_pax: 9, daily_capacity: 30, weekdays: [0, 1, 2, 3, 4, 5, 6], min_advance_days: 1, horizon_days: 90, pay_mode: "pix" });
const q = (s, ...a) => raw.prepare(s).get(...a);

// 1) Aviso de pago con el proveedor caído: se pide que lo repita; cuando vuelve, la reserva queda pagada
const reservar = async (phone) => { const b = (await call("POST", "book", { slug: "tigre", date: addDays(todayBA(), 5), pax: 2, name: "Ana", phone })).d; await call("POST", "book/pay", { id: b.id, token: b.token }); return { id: b.id, ref: q("SELECT payment_ref r FROM bookings WHERE id=?", b.id).r }; };
const aviso = (ref) => call("POST", "pay/webhook?type=payment&data.id=" + ref, { type: "payment", data: { id: ref } });
const a = await reservar("+55 11 91111-1111"); pagos.get(a.ref).status = "approved";
for (const f of [500, 429, "red"]) { caido = f; const r = await aviso(a.ref); assert.equal(r.s, 503, "con el proveedor caído (" + f + ") el aviso se repite"); assert.equal(q("SELECT status s FROM bookings WHERE id=?", a.id).s, "pendiente"); }
caido = false; assert.equal((await aviso(a.ref)).s, 200); assert.equal(q("SELECT status s FROM bookings WHERE id=?", a.id).s, "pagada");
assert.equal((await aviso("999999")).s, 200, "un pago que no existe no se reintenta para siempre");
console.log("✓ aviso de pago: si la verificación falla se pide de nuevo, no se da por recibido");

// 2) Aviso que nunca llegó: la conciliación lo encuentra, aunque la reserva ya figure vencida; uno sin pagar no se toca
const b = await reservar("+55 11 92222-2222"), c = await reservar("+55 11 93333-3333");
raw.prepare("UPDATE bookings SET status='vencida', hold_until='', created_at=datetime('now','-2 hours') WHERE id IN (?,?)").run(b.id, c.id); pagos.get(b.ref).status = "approved";
let r = await call("POST", "ia-seguimiento", {}, { "x-cron-key": "cron-123456" });
assert.equal(r.d.conciliados, 1); assert.equal(q("SELECT status s FROM bookings WHERE id=?", b.id).s, "pagada"); assert.ok(q("SELECT paid_at p FROM bookings WHERE id=?", b.id).p);
assert.equal(q("SELECT status s FROM bookings WHERE id=?", c.id).s, "vencida"); assert.equal((await conciliarPix(DB, env)).revisados, 0, "no vuelve a preguntar antes de 30 min");
raw.prepare("UPDATE bookings SET pay_checked_at='' WHERE id=?").run(c.id); caido = 503; await conciliarPix(DB, env); assert.equal(q("SELECT pay_checked_at p FROM bookings WHERE id=?", c.id).p, "", "si no contestó, queda para la próxima"); caido = false;
assert.equal((await call("POST", "ia-seguimiento", {}, { "x-cron-key": "otra" })).s, 401);
console.log("✓ conciliación: un Pix pagado cuyo aviso se perdió queda pagado solo, sin depender de WhatsApp ni de la IA");

// 3) Editar: lo que no se manda no se borra; dos personas a la vez; versiones
r = await call("PUT", "packages/" + pk, { price: "R$ 250" }); assert.equal(r.s, 200);
let p = q("SELECT * FROM packages WHERE id=?", pk); assert.equal(p.price, "R$ 250"); assert.equal(p.title, "Tigre"); assert.equal(p.seo_title, "Tigre original"); assert.equal(p.content, "<p>Hola</p>"); assert.equal(p.published, 1); assert.equal(p.details, "Barco"); assert.ok(p.meta.includes("4 h")); assert.equal(p.booking_enabled, 1);
raw.prepare("UPDATE packages SET updated_at='2026-01-01 10:00:00' WHERE id=?").run(pk);
r = await call("PUT", "packages/" + pk, { seo_title: "Pisado", base_updated_at: "2026-01-01 09:00:00" }); assert.equal(r.s, 409); assert.equal(r.d.code, "stale"); assert.equal(q("SELECT seo_title s FROM packages WHERE id=?", pk).s, "Tigre original");
r = await call("PUT", "packages/" + pk, { seo_title: "Nuevo", base_updated_at: "2026-01-01 10:00:00" }); assert.equal(r.s, 200); assert.ok(r.d.updated_at);
r = await call("PUT", "packages/" + pk, { seo_title: "Forzado", base_updated_at: "vieja", force: 1 }); assert.equal(r.s, 200);
let v = (await call("GET", `versiones?kind=packages&id=${pk}`)).d; assert.equal(v.length, 3); assert.deepEqual(v[0].cambio, ["seo_title"]); assert.equal(v[0].antes.seo_title, "Nuevo"); assert.equal(v[2].antes.price, "R$ 200");
const antes = v.length; await call("PUT", "packages/" + pk, { seo_title: "Forzado" }); assert.equal((await call("GET", `versiones?kind=packages&id=${pk}`)).d.length, antes, "guardar sin cambios no gasta una copia");
raw.prepare("UPDATE packages SET daily_capacity=7 WHERE id=?").run(pk);
r = await call("POST", "versiones/" + v[2].id, {}); assert.equal(r.s, 200); p = q("SELECT * FROM packages WHERE id=?", pk); assert.equal(p.price, "R$ 200"); assert.equal(p.seo_title, "Tigre original"); assert.equal(p.daily_capacity, 7, "restaurar no toca el cupo");
assert.equal((await call("GET", "versiones?kind=users&id=1")).s, 400);
console.log("✓ edición: cambios parciales, aviso si otro guardó antes y vuelta a una versión anterior");

// 4) Borrar: con reservas por delante o dentro de un paquete no se puede; si no, va a la papelera y se recupera como borrador
r = await call("DELETE", "packages/" + pk); assert.equal(r.s, 409); assert.match(r.d.error, /2 reservas por delante/);
const s1 = (await call("POST", "packages", { title: "Show", category: cat, price: "R$ 100", published: 1, meta: '{"kind":"servicio"}' })).d;
const combo = (await call("POST", "packages", { title: "Combo", category: cat, price: "R$ 300", published: 1, meta: JSON.stringify({ kind: "paquete", parts: ["show", "tigre"] }) })).d;
r = await call("DELETE", "packages/" + s1.id); assert.equal(r.s, 409); assert.match(r.d.error, /Combo/);
assert.equal((await call("DELETE", "packages/" + combo.id)).s, 200); assert.equal((await call("DELETE", "packages/" + s1.id)).s, 200); assert.equal((await call("DELETE", "packages/" + s1.id)).s, 404);
let pap = (await call("GET", "versiones?papelera=1")).d; assert.deepEqual(pap.map((x) => x.title), ["Show", "Combo"]);
r = await call("POST", "versiones/" + pap[0].id, {}); assert.ok(r.d.borrador); p = q("SELECT * FROM packages WHERE id=?", s1.id); assert.equal(p.title, "Show"); assert.equal(p.published, 0); assert.equal(p.price, "R$ 100");
assert.equal((await call("GET", "versiones?papelera=1")).d.length, 1);
console.log("✓ borrado: no deja reservas huérfanas y lo borrado se recupera");

// 5) Una falla inesperada responde en claro y queda anotada, sin datos personales
raw.exec("ALTER TABLE leads RENAME TO leads_x"); r = await call("GET", "leads"); assert.equal(r.s, 500); assert.equal(r.d.code, "server"); raw.exec("ALTER TABLE leads_x RENAME TO leads");
const { anotarError } = await import("../functions/lib/errores.js"); await anotarError(DB, "prueba", "falló ana@mail.com +55 11 91234-5678 token=abc123"); await anotarError(DB, "prueba", "falló ana@mail.com +55 11 91234-5678 token=abc123");
const e = q("SELECT msg, n FROM errores WHERE donde='prueba'"); assert.equal(e.n, 2); assert.ok(!/ana@|91234|abc123/.test(e.msg), e.msg);
let sal = (await call("GET", "salud")).d; assert.ok(sal.cron_ok && sal.errores.some((x) => x.donde === "GET /api/leads")); await call("PUT", "salud", {}); assert.equal((await call("GET", "salud")).d.errores.length, 0);
cookie = ""; assert.equal((await call("GET", "salud")).s, 401); assert.equal((await call("GET", "versiones?papelera=1")).s, 401);
console.log("✓ fallas: se anotan una vez, sin datos de clientes, y solo se ven con sesión");

// 6) Arranque: una instancia nueva con la base al día hace una sola lectura; si falta algo, lo repone
const fresh = async (n) => { const m = await import("../functions/lib/schema.js?i=" + n); consultas = 0; await m.ensureSchema(DB); return consultas; };
assert.equal(await fresh(1), 1); raw.exec("UPDATE settings SET value='vieja' WHERE key='schema_huella'"); raw.exec("DROP TABLE wa_fotos"); const n = await fresh(2); assert.ok(n > 40); assert.ok(q("SELECT name FROM sqlite_master WHERE name='wa_fotos'")); assert.equal(await fresh(3), 1);
console.log(`✓ arranque: 1 lectura en vez de ${n} sentencias`);
