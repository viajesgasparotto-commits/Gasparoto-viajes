// Prueba del cobro con Pix (fase 3) contra SQLite real y una API de Mercado Pago simulada. No usa la red.
// Uso: npm run test:pix   (Node 22+)
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { ensureSchema } from "../functions/lib/schema.js";
import { createBooking, addDays, todayBA, bookingConfig } from "../functions/lib/booking.js";
import { createPix, syncPayment, verifyWebhook, canPayPix, PIX_MINUTES, pixProvider, wooviRefOf, cancelPix } from "../functions/lib/pix.js";

function d1() {
  const db = new DatabaseSync(":memory:");
  const mk = (sql, args = []) => ({
    bind: (...a) => mk(sql, a),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return { prepare: (s) => mk(s), batch: async (l) => { for (const x of l) await x.run(); return []; } };
}

// Mercado Pago simulado
const payments = new Map(); let nextId = 5550001;
globalThis.fetch = async (url, init = {}) => {
  const u = String(url), m = init.method || "GET";
  const res = (o, s = 200) => ({ ok: s < 300, status: s, json: async () => o });
  if (u.endsWith("/v1/payments") && m === "POST") {
    assert.equal(init.headers.authorization, "Bearer TEST-TOKEN");
    assert.ok(init.headers["X-Idempotency-Key"]);
    const b = JSON.parse(init.body), id = nextId++;
    assert.equal(b.payment_method_id, "pix");
    payments.set(id, { id, status: "pending", transaction_amount: b.transaction_amount, currency_id: "BRL", external_reference: b.external_reference });
    return res({ id, status: "pending", point_of_interaction: { transaction_data: { qr_code: "00020126PIXCODE" + id, qr_code_base64: "QkFTRTY0" } } }, 201);
  }
  const g = u.match(/\/v1\/payments\/(\d+)$/);
  if (g && m === "GET") return payments.has(+g[1]) ? res(payments.get(+g[1])) : res({ message: "not found" }, 404);
  if (g && m === "PUT") { payments.get(+g[1]).status = "cancelled"; return res({}); }
  return res({}, 500);
};

const db = d1(); await ensureSchema(db);
await db.prepare("INSERT INTO packages (slug,title,category,price,booking_enabled,min_pax,max_pax,daily_capacity,weekdays,min_advance_days,horizon_days,published) VALUES ('tango','Tango','tangos','R$ 250,00',1,1,6,10,'0,1,2,3,4,5,6',0,180,1)").run();
const p = await db.prepare("SELECT * FROM packages WHERE slug='tango'").first();
const env = { MP_ACCESS_TOKEN: "TEST-TOKEN", SITE_URL: "https://gasparottoviajes.com" };
const day = addDays(todayBA(), 5), who = { day, name: "Ana Souza", phone: "+55 11 99999 0000", message: "" };
const row = async (id) => ({ ...(await db.prepare("SELECT *, 600 AS hold_left FROM bookings WHERE id=?").bind(id).first()) });

// 1) Pix solo con token, en reales y con monto
assert.equal(canPayPix({}, { currency: "BRL", total: 25000 }), false);
assert.equal(canPayPix(env, { currency: "BRL", total: 25000 }), true);
assert.equal(canPayPix(env, { currency: "ARS", total: 25000 }), false);
assert.equal(canPayPix(env, { currency: "BRL", total: 0 }), false);
console.log("✓ Pix solo se ofrece con token, moneda BRL y monto");

// 2) crea el cobro, guarda código y alarga la retención; segunda llamada es idempotente (no cobra dos veces)
const bk = await createBooking(db, env, p, { ...who, pax: 2 });
assert.ok(bk.ok); assert.equal(bk.total, 50000);
let x = await createPix(db, env, await row(bk.id), p);
assert.ok(x.ok); assert.match(x.code, /^00020126PIXCODE/); assert.equal(x.expires_in, PIX_MINUTES * 60);
const after = await db.prepare("SELECT payment_ref, pix_code, CAST(ROUND((julianday(hold_until)-julianday('now'))*1440) AS INTEGER) m FROM bookings WHERE id=?").bind(bk.id).first();
assert.ok(after.payment_ref && after.pix_code); assert.ok(after.m >= PIX_MINUTES - 1);
const y = await createPix(db, env, await row(bk.id), p);
assert.equal(y.code, x.code); assert.equal(payments.size, 1);
assert.equal(payments.get(+after.payment_ref).transaction_amount, 500);
console.log("✓ crea cobro de R$ 500,00, retención", after.m, "min, segunda llamada reutiliza el mismo código");

// 3) pago pendiente no confirma
let s = await syncPayment(db, env, after.payment_ref);
assert.equal(s.paid, false); assert.equal((await db.prepare("SELECT status FROM bookings WHERE id=?").bind(bk.id).first()).status, "pendiente");
console.log("✓ mientras Mercado Pago dice \"pending\" la reserva sigue pendiente");

// 4) monto distinto o pago ajeno: no confirma
payments.get(+after.payment_ref).status = "approved"; payments.get(+after.payment_ref).transaction_amount = 1;
s = await syncPayment(db, env, after.payment_ref); assert.equal(s.paid, false); assert.equal(s.status, "amount_mismatch");
payments.set(999, { id: 999, status: "approved", transaction_amount: 500, currency_id: "BRL", external_reference: String(bk.id) });
assert.equal((await syncPayment(db, env, 999)).paid, false);
assert.equal((await db.prepare("SELECT status FROM bookings WHERE id=?").bind(bk.id).first()).status, "pendiente");
console.log("✓ monto incorrecto o pago que no creó este servidor no confirman la reserva");

// 5) aprobado y correcto: pagada, con fecha de pago; repetir el aviso no rompe nada
payments.get(+after.payment_ref).transaction_amount = 500;
s = await syncPayment(db, env, after.payment_ref); assert.equal(s.paid, true);
const paid = await db.prepare("SELECT status, paid_at, hold_until FROM bookings WHERE id=?").bind(bk.id).first();
assert.equal(paid.status, "pagada"); assert.ok(paid.paid_at); assert.equal(paid.hold_until, "");
assert.equal((await syncPayment(db, env, after.payment_ref)).paid, true);
console.log("✓ pago aprobado → pagada (con paid_at); el aviso repetido es inofensivo");

// 6) pago tardío con el día lleno: se registra igual (ya entró la plata) y queda marcado para revisar
const full = await createBooking(db, env, p, { ...who, phone: "5511888", pax: 6 });
await createPix(db, env, await row(full.id), p);
const ref2 = (await db.prepare("SELECT payment_ref FROM bookings WHERE id=?").bind(full.id).first()).payment_ref;
await db.prepare("UPDATE bookings SET status='vencida', hold_until='' WHERE id=?").bind(full.id).run();
const other = await createBooking(db, env, p, { ...who, phone: "5511777", pax: 6 }); assert.ok(other.ok, JSON.stringify(other));
await db.prepare("UPDATE bookings SET status='pagada' WHERE id=?").bind(other.id).run();
payments.get(+ref2).status = "approved";
assert.equal((await syncPayment(db, env, ref2)).paid, true);
const late = await db.prepare("SELECT status, message FROM bookings WHERE id=?").bind(full.id).first();
assert.equal(late.status, "pagada"); assert.match(late.message, /sin cupo/);
console.log("✓ pago tardío sin cupo: queda pagada y marcada \"revisar o reembolsar\"");

// 7) firma del webhook
const secret = "whsec_test", e2 = { MP_WEBHOOK_SECRET: secret };
const sig = (id, rid, ts) => `ts=${ts},v1=${createHmac("sha256", secret).update(`id:${String(id).toLowerCase()};request-id:${rid};ts:${ts};`).digest("hex")}`;
const req = (h) => ({ headers: new Headers(h) });
assert.equal(await verifyWebhook(e2, req({ "x-signature": sig("ABC123", "r-1", "1700000000"), "x-request-id": "r-1" }), "ABC123"), true);
assert.equal(await verifyWebhook(e2, req({ "x-signature": sig("ABC123", "r-1", "1700000000"), "x-request-id": "r-2" }), "ABC123"), false);
assert.equal(await verifyWebhook(e2, req({ "x-signature": "ts=1,v1=00", "x-request-id": "r-1" }), "ABC123"), false);
assert.equal(await verifyWebhook(e2, req({}), "1"), false);
assert.equal(await verifyWebhook({}, req({}), "1"), true);
console.log("✓ firma del webhook: válida pasa; request-id cambiado, firma falsa o ausente se rechazan");
// 8) modo de reserva por paquete: solo "pix" cobra; todo lo demás (incluido lo viejo sin la columna) confirma por WhatsApp
assert.equal(bookingConfig({ booking_enabled: 1, pay_mode: "pix" }).pay, "pix");
assert.equal(bookingConfig({ booking_enabled: 1, pay_mode: "whatsapp" }).pay, "whatsapp");
assert.equal(bookingConfig({ booking_enabled: 1 }).pay, "whatsapp");
assert.equal(bookingConfig({ booking_enabled: 1, pay_mode: "otro" }).pay, "whatsapp");
assert.equal((await db.prepare("SELECT pay_mode FROM packages WHERE slug='tango'").first()).pay_mode, "whatsapp");
console.log("✓ modo de reserva: por defecto WhatsApp; Pix solo si el paquete lo elige");

// 9) Woovi: con WOOVI_APP_ID el cobro va por Woovi; el aviso solo dispara la consulta y se confirma con estado, referencia y monto
{
  const charges = new Map(), mpFetch = globalThis.fetch;
  let imgOk = true;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), m = init.method || "GET";
    const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, arrayBuffer: async () => new TextEncoder().encode("PNG").buffer });
    if (!u.startsWith("https://api.woovi.com")) return mpFetch(url, init);
    if (u.includes("/brcode/image/")) return imgOk ? res({}) : res({}, 500); // imagen pública del QR
    assert.equal(init.headers?.authorization, "WOOVI-APP"); // el AppID va tal cual, sin "Bearer"
    if (u.endsWith("/api/v1/charge") && m === "POST") {
      const b = JSON.parse(init.body);
      assert.ok(Number.isInteger(b.value)); assert.equal(b.expiresIn, PIX_MINUTES * 60);
      charges.set(b.correlationID, { correlationID: b.correlationID, value: b.value, status: "ACTIVE" });
      return res({ brCode: "00020126WOOVI" + b.correlationID, charge: { correlationID: b.correlationID, status: "ACTIVE", value: b.value, qrCodeImage: "https://api.woovi.com/openpix/charge/brcode/image/x.png" } });
    }
    const g = u.match(/\/api\/v1\/charge\/([^/?]+)$/);
    if (g && m === "GET") return charges.has(decodeURIComponent(g[1])) ? res({ charge: charges.get(decodeURIComponent(g[1])) }) : res({ error: "not found" }, 404);
    if (g && m === "DELETE") { charges.delete(decodeURIComponent(g[1])); return res({ status: "OK" }); }
    return res({}, 500);
  };
  const ew = { WOOVI_APP_ID: "WOOVI-APP", MP_ACCESS_TOKEN: "TEST-TOKEN", SITE_URL: "https://gasparottoviajes.com" };
  assert.equal(pixProvider(ew), "woovi"); assert.equal(pixProvider({ MP_ACCESS_TOKEN: "x" }), "mp"); assert.equal(pixProvider({}), "");
  await db.prepare("UPDATE bookings SET status='cancelada'").run(); // libera cupo de las pruebas anteriores
  const wb = await createBooking(db, ew, p, { ...who, pax: 2 });
  const wx = await createPix(db, ew, await row(wb.id), p);
  assert.ok(wx.ok); assert.match(wx.ref, /^gv-\d+-/); assert.match(wx.code, /^00020126WOOVI/); assert.ok(wx.qr_base64, "QR en base64 para la ficha");
  assert.equal(charges.get(wx.ref).value, 50000, "monto en centavos");
  assert.equal((await createPix(db, ew, await row(wb.id), p)).code, wx.code); assert.equal(charges.size, 1);
  // pendiente: no confirma
  assert.equal((await syncPayment(db, ew, wx.ref)).paid, false);
  // aviso con monto distinto: no confirma
  charges.get(wx.ref).status = "COMPLETED"; charges.get(wx.ref).value = 1;
  assert.equal((await syncPayment(db, ew, wx.ref)).status, "amount_mismatch");
  // referencia inventada para otra reserva: no confirma
  assert.equal((await syncPayment(db, ew, `gv-${wb.id}-otrotoke`)).paid, false);
  // el aviso del webhook: solo eventos de cobro pagado con nuestra referencia
  assert.equal(wooviRefOf({ event: "OPENPIX:CHARGE_COMPLETED", charge: { correlationID: wx.ref } }), wx.ref);
  assert.equal(wooviRefOf({ event: "OPENPIX:CHARGE_EXPIRED", charge: { correlationID: wx.ref } }), "");
  assert.equal(wooviRefOf({ evento: "teste_webhook" }), "");
  assert.equal(wooviRefOf({ event: "OPENPIX:CHARGE_COMPLETED", charge: { correlationID: "x; DROP" } }), "");
  // pagado y correcto: pagada
  charges.get(wx.ref).value = 50000;
  assert.equal((await syncPayment(db, ew, wx.ref)).paid, true);
  const wr = await db.prepare("SELECT status, paid_at FROM bookings WHERE id=?").bind(wb.id).first();
  assert.equal(wr.status, "pagada"); assert.ok(wr.paid_at);
  assert.equal((await syncPayment(db, ew, wx.ref)).paid, true, "repetir el aviso no rompe nada");
  // sin QR de Woovi igual hay copia e cola; cancelar borra el cobro en Woovi
  imgOk = false;
  const wb2 = await createBooking(db, ew, p, { ...who, pax: 1 });
  const wx2 = await createPix(db, ew, await row(wb2.id), p);
  assert.ok(wx2.ok && wx2.code && wx2.qr_base64 === "");
  await cancelPix(ew, wx2.ref); assert.equal(charges.has(wx2.ref), false);
  globalThis.fetch = mpFetch;
  console.log("✓ Woovi: cobro en centavos con QR y copia e cola; solo confirma COMPLETED, con la referencia y el monto de la reserva");
  // Nombre que se ve en el banco (ventana de pago): se limpia y se recorta; vacío = no se muestra
  const { pixPayee, setPixPayee } = await import("../functions/lib/pix.js");
  assert.equal(await pixPayee(db), "");
  assert.equal(await setPixPayee(db, "  EMPRESA <b>X</b>\n LTDA  "), "EMPRESA  b X /b  LTDA".replace(/\s+/g, " "));
  assert.equal(await pixPayee(db), "EMPRESA b X /b LTDA");
  assert.equal((await setPixPayee(db, "x".repeat(200))).length, 80);
  await setPixPayee(db, "");
  assert.equal(await pixPayee(db), "");
  console.log("✓ Pix: el nombre que ve el cliente en el banco se guarda limpio (sin etiquetas, máx. 80)");
}

// 10) Mercado Pago Argentina (pesos, desde /es/): preferencia con el total × cotización; confirma solo con referencia, ARS y monto
{
  const mpar = await import("../functions/lib/mpar.js");
  const prefs = new Map(), orders = new Map(), pays = [], prev = globalThis.fetch;
  let rejectOrders = false;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), m = init.method || "GET";
    const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o });
    if (!u.startsWith("https://api.mercadopago.com") || init.headers?.authorization !== "Bearer AR-TOKEN") return prev(url, init);
    if (u.endsWith("/v1/orders") && m === "POST") {
      const b = JSON.parse(init.body);
      assert.ok(init.headers["X-Idempotency-Key"]);
      if (rejectOrders) return res({ errors: [{ code: "forbidden", message: "No permission" }] }, 403);
      assert.equal(b.type, "online"); assert.equal(b.processing_mode, "manual"); assert.equal(b.capture_mode, "automatic");
      assert.equal(b.total_amount, b.items[0].unit_price); assert.ok(b.payer.email.includes("@") && b.expiration_time === "PT35M");
      assert.ok(b.config.online.success_url.includes("/api/book/gracias?id="));
      const id = "ORDTEST000000000" + (orders.size + 1);
      orders.set(id, { id, status: "created", status_detail: "created", external_reference: b.external_reference, currency: "ARS", total_paid_amount: "0.00", sent: b });
      return res({ id, checkout_url: "https://www.mercadopago.com.ar/checkout/v1/redirect?order_id=" + id }, 201);
    }
    const oc = u.match(/\/v1\/orders\/(ORD\w+)\/cancel$/);
    if (oc && m === "POST") { orders.get(oc[1]).status = "canceled"; return res({}); }
    const og = u.match(/\/v1\/orders\/(ORD\w+)$/);
    if (og && m === "GET") { const x = orders.get(og[1]); return x ? res(x) : res({}, 404); }
    if (u.endsWith("/checkout/preferences") && m === "POST") {
      const b = JSON.parse(init.body), id = "pref-" + (prefs.size + 1);
      assert.equal(b.items[0].currency_id, "ARS"); assert.equal(b.binary_mode, true); assert.ok(b.expires && b.expiration_date_to);
      assert.ok(b.notification_url.endsWith("/api/pay/mpar") && b.back_urls.success.includes("/api/book/gracias?id="));
      prefs.set(id, b); return res({ id, init_point: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=" + id }, 201);
    }
    const pu = u.match(/\/checkout\/preferences\/([^/?]+)$/);
    if (pu && m === "PUT") { prefs.get(decodeURIComponent(pu[1])).expired = true; return res({}); }
    const g = u.match(/\/v1\/payments\/(\d+)$/);
    if (g && m === "GET") { const x = pays.find((q) => q.id === +g[1]); return x ? res(x) : res({}, 404); }
    const q = u.match(/\/v1\/payments\/search\?external_reference=([^&]+)/);
    if (q) return res({ results: pays.filter((x) => x.external_reference === decodeURIComponent(q[1])) });
    return res({}, 500);
  };
  const ea = { MPAR_ACCESS_TOKEN: "AR-TOKEN", SITE_URL: "https://gasparottoviajes.com" };
  assert.equal(mpar.canPayMpar({}, { currency: "BRL", total: 50000 }, 200), false, "sin token no se ofrece");
  assert.equal(mpar.canPayMpar(ea, { currency: "BRL", total: 50000 }, 0), false, "sin cotización no se ofrece");
  assert.equal(await mpar.mparRate(db), 0);
  assert.equal(await mpar.setMparRate(db, "abc"), false);
  assert.equal(await mpar.setMparRate(db, 210.5), true); assert.equal(await mpar.mparRate(db), 210.5);
  assert.equal(mpar.toArsCents(15000, 210.5), 3157500, "R$ 150 × 210,5 = $ 31.575");
  await db.prepare("UPDATE bookings SET status='cancelada'").run();
  const ab = await createBooking(db, ea, p, { ...who, pax: 2 }); // R$ 500
  const st = async (id) => (await db.prepare("SELECT status FROM bookings WHERE id=?").bind(id).first()).status;
  const ax = await mpar.createMpar(db, ea, await row(ab.id), p, 210.5);
  assert.ok(ax.ok && !ax.fallback && /^https:\/\/www\.mercadopago\.com\.ar\//.test(ax.url)); assert.equal(ax.amount, 105250);
  const o1 = [...orders.values()][0];
  assert.equal(o1.sent.total_amount, "105250.00");
  const ar = await db.prepare("SELECT mpar_ref, mpar_pref, mpar_amount FROM bookings WHERE id=?").bind(ab.id).first();
  assert.match(ar.mpar_ref, /^gvar-\d+-/); assert.equal(ar.mpar_pref, o1.id); assert.equal(ar.mpar_amount, 10525000);
  assert.equal((await mpar.createMpar(db, ea, await row(ab.id), p, 210.5)).url, ax.url, "segunda llamada reutiliza la orden"); assert.equal(orders.size, 1);
  // orden rechazada o vencida: se crea otra
  o1.status = "failed";
  const ax2 = await mpar.createMpar(db, ea, await row(ab.id), p, 210.5);
  assert.notEqual(ax2.url, ax.url); assert.equal(orders.size, 2);
  const o2 = [...orders.values()][1];
  // sin pago, sin acreditar, en otra moneda, por menos plata o de otra reserva: no confirma
  assert.equal((await mpar.syncMparRef(db, ea, ar.mpar_ref)).paid, false);
  Object.assign(o2, { status: "processed", status_detail: "partially_refunded", total_paid_amount: "105250.00" });
  assert.equal((await mpar.syncMparOrder(db, ea, o2.id)).paid, false);
  Object.assign(o2, { status_detail: "accredited", currency: "BRL" });
  assert.equal((await mpar.syncMparOrder(db, ea, o2.id)).status, "amount_mismatch");
  Object.assign(o2, { currency: "ARS", total_paid_amount: "100.00" });
  assert.equal((await mpar.syncMparOrder(db, ea, o2.id)).status, "amount_mismatch");
  Object.assign(o2, { total_paid_amount: "105250.00", external_reference: `gvar-${ab.id}-otrotoke` });
  assert.equal((await mpar.syncMparOrder(db, ea, o2.id)).paid, false);
  assert.equal(await st(ab.id), "pendiente");
  // aprobada y correcta (la encuentra la consulta de estado): pagada con Mercado Pago
  o2.external_reference = ar.mpar_ref;
  assert.equal((await mpar.syncMparRef(db, ea, ar.mpar_ref)).paid, true);
  const ad = await db.prepare("SELECT status, paid_at, paid_with FROM bookings WHERE id=?").bind(ab.id).first();
  assert.equal(ad.status, "pagada"); assert.ok(ad.paid_at); assert.equal(ad.paid_with, "mercadopago");
  // Orders rechazada: cobra con la API anterior y avisa el motivo; se confirma por los pagos, como antes
  rejectOrders = true;
  await db.prepare("UPDATE bookings SET status='cancelada'").run();
  const bb = await createBooking(db, ea, p, { ...who, pax: 2 });
  const bx = await mpar.createMpar(db, ea, await row(bb.id), p, 210.5);
  assert.ok(bx.ok && /orders: HTTP 403.*No permission/.test(bx.fallback), bx.fallback);
  assert.equal([...prefs.values()][0].items[0].unit_price, 105250);
  const br = (await db.prepare("SELECT mpar_ref FROM bookings WHERE id=?").bind(bb.id).first()).mpar_ref;
  pays.push({ id: 9002, status: "approved", currency_id: "BRL", transaction_amount: 105250, external_reference: br });
  assert.equal((await mpar.syncMparPayment(db, ea, 9002)).status, "amount_mismatch");
  pays.length = 0; pays.push({ id: 9005, status: "approved", currency_id: "ARS", transaction_amount: 105250, external_reference: br });
  assert.equal((await mpar.syncMparRef(db, ea, br)).paid, true); assert.equal(await st(bb.id), "pagada");
  // firma del aviso
  const ew2 = { ...ea, MPAR_WEBHOOK_SECRET: "sek" }, ts = "1700000000";
  const sig = createHmac("sha256", "sek").update(`id:9005;request-id:rq1;ts:${ts};`).digest("hex");
  const req = (v) => ({ headers: { get: (k) => ({ "x-signature": `ts=${ts},v1=${v}`, "x-request-id": "rq1" })[k] || null } });
  assert.equal(await mpar.verifyMparWebhook(ew2, req(sig), "9005"), true);
  assert.equal(await mpar.verifyMparWebhook(ew2, req("00" + sig.slice(2)), "9005"), false);
  // liberar la reserva anula la orden o vence la preferencia
  const last = [...orders.keys()][1];
  await mpar.cancelMpar(ea, last); assert.equal(orders.get(last).status, "canceled");
  await mpar.cancelMpar(ea, "pref-1"); assert.ok(prefs.get("pref-1").expired);
  await mpar.setMparRate(db, 0);
  globalThis.fetch = prev;
  console.log("✓ Mercado Pago Argentina: total × cotización en pesos, orden reutilizable y respaldo por preferencias; solo confirma acreditado, en ARS, por el monto y con la referencia de la reserva");
}

console.log("\nTodo OK");

// 11) El aviso de una orden entra por /api/pay/mpar y confirma la reserva
{
  const { manejarReservasPublicas } = await import("../functions/lib/api/reservas.js");
  const mpar = await import("../functions/lib/mpar.js");
  const env = { DB: db, MPAR_ACCESS_TOKEN: "AR-TOKEN", SITE_URL: "https://gasparottoviajes.com" }, prev = globalThis.fetch;
  let order;
  globalThis.fetch = async (url, init = {}) => {
    const res = (o, s = 200) => ({ ok: s < 300, status: s, json: async () => o });
    if (String(url).endsWith("/v1/orders")) { order = { id: "ORDAVISO0000000001", status: "created", external_reference: JSON.parse(init.body).external_reference }; return res({ id: order.id, checkout_url: "https://www.mercadopago.com.ar/x" }, 201); }
    if (String(url).endsWith("/v1/orders/" + order.id)) return res(order);
    return res({}, 500);
  };
  await db.prepare("UPDATE bookings SET status='cancelada'").run();
  const b = await createBooking(db, env, p, { ...who, pax: 1 });
  await mpar.createMpar(db, env, await row(b.id), p, 200);
  const amount = (await db.prepare("SELECT mpar_amount FROM bookings WHERE id=?").bind(b.id).first()).mpar_amount;
  Object.assign(order, { status: "processed", status_detail: "accredited", currency: "ARS", total_paid_amount: (amount / 100).toFixed(2) });
  const url = new URL(`https://gasparottoviajes.com/api/pay/mpar?data.id=${order.id}&type=order`);
  const r = await manejarReservasPublicas({ request: new Request(url, { method: "POST", body: "{}" }), env, url, res: "pay", id: "mpar", method: "POST" });
  assert.equal(r.status, 200);
  assert.equal((await db.prepare("SELECT status FROM bookings WHERE id=?").bind(b.id).first()).status, "pagada");
  globalThis.fetch = prev;
  console.log("✓ aviso de orden (type=order) confirma la reserva");
}
