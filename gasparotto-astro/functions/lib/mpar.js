// Cobro con Mercado Pago Argentina (Checkout Pro), en pesos y solo en el sitio en español (/es/): para clientes de Argentina.
// El precio de los paquetes está en reales: se cobra el total de la reserva × la cotización que se carga en el panel
// (Disponibilidad → Mercado Pago Argentina: "1 real = X pesos"), redondeado hacia arriba al peso. Sin cotización no se ofrece.
// Flujo: reserva pendiente → POST /api/book/mp crea la orden (API de Orders, /v1/orders) y devuelve el enlace de pago (se abre en
// otra pestaña) → el cliente paga con tarjeta, dinero en cuenta, etc. → Mercado Pago avisa a /api/pay/mpar y la ficha consulta
// /api/book/status cada pocos segundos → la reserva pasa a "pagada". El aviso no se cree: se vuelve a pedir la orden a Mercado Pago
// con el token del servidor y se comparan referencia, estado, moneda y monto.
// Los avisos de órdenes se activan solo en el panel de Mercado Pago (Webhooks → evento "Order"): no se pueden pedir desde acá.
// Respaldo: si Mercado Pago rechaza la orden, se cobra con la API anterior (preferencias) y queda anotado el motivo en el panel.
// Configuración (secrets de Cloudflare): MPAR_ACCESS_TOKEN (Access Token de producción de la cuenta argentina) y, opcional,
// MPAR_WEBHOOK_SECRET (clave secreta de los webhooks de la aplicación, para verificar la firma de los avisos).
import { holdKids, markPaid } from "./pix.js";
import { fxArsRate } from "./fx.js";

const MP = "https://api.mercadopago.com";
const MPAR_MINUTES = 35; // retención del cupo mientras paga (igual que el Pix); la preferencia vence al mismo tiempo
const RATE_KEY = "mpar_rate"; // settings: pesos por 1 real

const token = (env) => String((env && env.MPAR_ACCESS_TOKEN) || "").trim();
export const mparEnabled = (env) => !!token(env);
const auth = (env) => ({ authorization: `Bearer ${token(env)}`, "content-type": "application/json" });
const site = (env) => String((env && env.SITE_URL) || "").replace(/\/+$/, "");
const iso = (ms) => new Date(ms).toISOString().replace("Z", "-00:00"); // Mercado Pago pide el desfase explícito
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
const safeEq = (a, b) => a.length === b.length && [...a].reduce((x, c, i) => x | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

// Cotización con la que se cobra (pesos por real). Con las monedas por país encendidas (functions/lib/fx.js) y env pasado,
// es la misma que ve el cliente en pantalla; si no, la que se cargó a mano en el panel. 0 = sin cargar.
export async function mparRate(db, env = null) {
  if (env) { const fx = await fxArsRate(env).catch(() => 0); if (fx > 0) return fx; }
  return mparManualRate(db);
}
export async function mparManualRate(db) {
  const r = await db.prepare("SELECT value FROM settings WHERE key=?").bind(RATE_KEY).first().catch(() => null);
  const n = Number(r && r.value);
  return Number.isFinite(n) && n > 0 && n < 100000 ? n : 0;
}
export async function setMparRate(db, rate) {
  const n = Number(rate);
  if (!(Number.isFinite(n) && n >= 0 && n < 100000)) return false;
  await db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(RATE_KEY, String(Math.round(n * 100) / 100)).run();
  return true;
}
// Total en pesos (centavos) para un total en reales (centavos): redondeado hacia arriba al peso entero.
export const toArsCents = (brlCents, rate) => Math.ceil((Number(brlCents) / 100) * rate) * 100;
// ¿Se puede pagar esta reserva con Mercado Pago Argentina? Paquete con pago online, total en reales y cotización cargada.
export const canPayMpar = (env, b, rate) => mparEnabled(env) && rate > 0 && String(b.currency || "").toUpperCase() === "BRL" && Number(b.total) >= 100;

const host = (env) => { try { return new URL(env.SITE_URL).hostname.replace(/^www\./, ""); } catch { return "reservas.invalid"; } };
const isOrder = (id) => /^ORD[A-Za-z0-9]{10,60}$/.test(String(id || ""));
const CLOSED = ["failed", "canceled", "expired"]; // una orden así ya no se puede pagar: hay que crear otra
const whyOf = (j) => j && [j.message, j.error, ...(Array.isArray(j.errors) ? j.errors.map((e) => e && [e.code, e.message, ...(Array.isArray(e.details) ? e.details : [])].filter(Boolean).join(" ")) : []), ...(Array.isArray(j.cause) ? j.cause.map((c) => c && (c.description || c.code)) : [])].filter(Boolean).join(" · ");
const refOf = (b) => `gvar-${b.id}-${String(b.token || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "r"}`;
const MPAR_REF = /^gvar-(\d{1,12})-[A-Za-z0-9]{1,16}$/;

async function getOrder(env, id) {
  if (!isOrder(id)) return null;
  try {
    const r = await fetch(`${MP}/v1/orders/${id}`, { headers: auth(env) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

// Pide el enlace de pago a Mercado Pago. api = "orders" (actual) o "preferences" (respaldo). Devuelve { id, url }, { rejected } o { offline }.
async function requestLink(env, api, body, key) {
  let r, j;
  try {
    r = await fetch(`${MP}${api === "orders" ? "/v1/orders" : "/checkout/preferences"}`, { method: "POST", headers: { ...auth(env), "X-Idempotency-Key": key }, body: JSON.stringify(body) });
    j = await r.json().catch(() => ({}));
  } catch (e) { return { offline: String((e && e.message) || e) }; }
  const url = api === "orders" ? j.checkout_url : j.init_point;
  if (!r.ok || !j.id || !url) { const why = whyOf(j); return { rejected: `${api}: HTTP ${r.status}${why ? " · " + why : ""}` }; }
  return { id: String(j.id), url };
}

// Crea (o devuelve, si ya existe y sigue vigente) el pago de una reserva pendiente. b = fila de bookings (con hold_left), p = paquete.
// En bookings: mpar_pref = id de la orden (o de la preferencia de respaldo) y mpar_url = enlace de pago.
// Devuelve { ok, url, amount (pesos), expires_in, fallback? }, { ok, paid } o { error, status }.
export async function createMpar(db, env, b, p, rate) {
  const old = await getOrder(env, b.mpar_pref);
  if (old && old.status === "processed" && (await checkOrder(db, env, old)).paid) return { ok: true, paid: true };
  const closed = !!old && CLOSED.includes(old.status);
  if (!closed && b.mpar_url && b.mpar_ref && Number(b.hold_left) > 60) return { ok: true, url: b.mpar_url, amount: Number(b.mpar_amount) / 100, expires_in: Number(b.hold_left) };
  if (!closed && b.mpar_pref) await cancelMpar(env, b.mpar_pref); // que no queden dos enlaces pagables
  const amount = toArsCents(b.total, rate);
  const ref = refOf(b), back = `${site(env)}/api/book/gracias?id=${b.id}&token=${encodeURIComponent(b.token)}`;
  const title = `${p.title}${b.option_name ? " · " + b.option_name : ""} · ${b.day}${b.time ? " " + b.time : ""} · ${b.pax} p.`.slice(0, 250);
  const first = String(b.name || "").split(/\s+/)[0] || "Cliente";
  const price = (amount / 100).toFixed(2);
  const key = `${ref}-${String(b.mpar_pref || "").slice(-12) || "1"}-${Math.floor(Date.now() / 60e3)}`; // doble clic = mismo pedido
  let x = await requestLink(env, "orders", {
    type: "online", processing_mode: "manual",
    capture_mode: "automatic", // aprobado o rechazado al momento: sin pagos "pendientes" que llegarían después de vencer el cupo
    external_reference: ref, total_amount: price,
    expiration_time: `PT${MPAR_MINUTES}M`,
    payer: { email: `reserva-${b.id}@${host(env)}`, first_name: first }, // la API exige un email y la reserva no lo pide
    items: [{ title, quantity: 1, unit_price: price }],
    config: {
      statement_descriptor: "GASPAROTTO VIAJES",
      payment_method: { not_allowed_types: ["ticket"], max_installments: 12 },
      online: { success_url: back, pending_url: back, failure_url: back, auto_return: "approved" },
    },
  }, key);
  let fallback = "";
  if (x.rejected) {
    fallback = x.rejected;
    x = await requestLink(env, "preferences", {
      items: [{ id: String(b.package_id || ""), title, quantity: 1, unit_price: amount / 100, currency_id: "ARS" }],
      payer: { name: first },
      external_reference: ref,
      notification_url: `${site(env)}/api/pay/mpar`,
      back_urls: { success: back, pending: back, failure: back },
      auto_return: "approved",
      binary_mode: true,
      payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }], installments: 12 },
      expires: true, expiration_date_from: iso(Date.now() - 60e3), expiration_date_to: iso(Date.now() + MPAR_MINUTES * 60e3),
      statement_descriptor: "GASPAROTTO VIAJES",
    }, key);
  }
  if (x.offline) return { error: "No pudimos conectar con Mercado Pago.", status: 502, detail: x.offline };
  if (x.rejected) return { error: "No pudimos generar el pago con Mercado Pago.", status: 502, detail: `${fallback} | ${x.rejected}` };
  // El cupo se retiene mientras el enlace esté vigente.
  await db.prepare("UPDATE bookings SET mpar_ref=?, mpar_pref=?, mpar_amount=?, mpar_url=?, hold_until=MAX(hold_until, datetime('now', ?)), updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pendiente'")
    .bind(ref, x.id, amount, x.url, `+${MPAR_MINUTES} minutes`, b.id).run();
  await holdKids(db, b.id);
  return { ok: true, url: x.url, amount: amount / 100, expires_in: MPAR_MINUTES * 60, ...(fallback ? { fallback } : {}) };
}

// Diagnóstico para el panel: ¿la clave cargada es válida y de qué cuenta es? Nunca devuelve la clave, solo su forma.
export async function mparCheck(env) {
  const t = token(env);
  if (!t) return { ok: false, why: "sin clave (MPAR_ACCESS_TOKEN)" };
  const shape = { prefix: t.slice(0, 8), length: t.length, spaces: /\s/.test(t), looks_ok: /^APP_USR-\d+-\d{6}-[0-9a-f]{32}-\d+$/.test(t) };
  try {
    const r = await fetch(`${MP}/users/me`, { headers: auth(env) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, http: r.status, why: j.message || j.error || "", shape };
    return { ok: true, http: r.status, shape, account: { id: j.id, nickname: j.nickname, site: j.site_id, country: j.country_id, test: !!(j.tags || []).includes("test_user"), status: j.status && (j.status.site_status || j.status) } };
  } catch (e) { return { ok: false, why: String((e && e.message) || e), shape }; }
}

// La reserva se liberó: el enlace deja de servir, para que no se pueda pagar un cupo que ya no existe. Mejor esfuerzo.
export async function cancelMpar(env, id) {
  if (!mparEnabled(env) || !id) return;
  try {
    if (isOrder(id)) await fetch(`${MP}/v1/orders/${id}/cancel`, { method: "POST", headers: { ...auth(env), "X-Idempotency-Key": `cancel-${id}` } });
    else await fetch(`${MP}/checkout/preferences/${encodeURIComponent(id)}`, { method: "PUT", headers: auth(env), body: JSON.stringify({ expires: true, expiration_date_to: iso(Date.now()) }) });
  } catch {}
}

// La reserva a la que pertenece una referencia, solo si este servidor pidió un pago con esa referencia.
async function bookingOfRef(db, ref) {
  const m = String(ref || "").match(MPAR_REF);
  if (!m) return null;
  const b = await db.prepare("SELECT id, status, total, mpar_ref, mpar_pref, mpar_amount FROM bookings WHERE id=?").bind(Number(m[1])).first();
  return b && b.mpar_ref === ref ? b : null;
}
// Con un cobro aprobado que coincide en referencia, moneda y monto, la reserva queda pagada. Devuelve { paid, status?, id? }.
async function settle(db, env, b, approved, currency, amount, status) {
  if (!approved) return { paid: false, status, id: b.id };
  if (String(currency || "") !== "ARS" || !(Math.round(Number(amount) * 100) >= Number(b.mpar_amount))) return { paid: false, status: "amount_mismatch", id: b.id };
  return markPaid(db, env, b, "mercadopago");
}
async function checkOrder(db, env, o) {
  const b = await bookingOfRef(db, o.external_reference);
  return b ? settle(db, env, b, o.status === "processed" && o.status_detail === "accredited", o.currency, o.total_paid_amount, o.status) : { paid: false };
}
async function checkPay(db, env, pay) {
  const b = await bookingOfRef(db, pay.external_reference);
  return b ? settle(db, env, b, pay.status === "approved", pay.currency_id, pay.transaction_amount, pay.status) : { paid: false };
}
// Aviso de una orden.
export async function syncMparOrder(db, env, orderId) {
  if (!mparEnabled(env)) return { paid: false };
  const o = await getOrder(env, orderId);
  return o ? checkOrder(db, env, o) : { paid: false };
}
// Aviso de un pago (preferencias de respaldo y pagos iniciados antes del cambio).
export async function syncMparPayment(db, env, paymentId) {
  if (!mparEnabled(env) || !/^\d{3,20}$/.test(String(paymentId))) return { paid: false };
  try {
    const r = await fetch(`${MP}/v1/payments/${paymentId}`, { headers: auth(env) });
    if (!r.ok) return { paid: false };
    return checkPay(db, env, await r.json());
  } catch { return { paid: false }; }
}
// Sin aviso (consulta de estado): se pregunta por la orden de la reserva o, si no es una orden, se buscan los pagos por referencia.
export async function syncMparRef(db, env, ref) {
  if (!mparEnabled(env) || !MPAR_REF.test(String(ref))) return { paid: false };
  try {
    const b = await bookingOfRef(db, String(ref));
    if (b && isOrder(b.mpar_pref)) return syncMparOrder(db, env, b.mpar_pref);
    const r = await fetch(`${MP}/v1/payments/search?external_reference=${encodeURIComponent(ref)}&sort=date_created&criteria=desc&limit=10`, { headers: auth(env) });
    if (!r.ok) return { paid: false };
    const list = ((await r.json()) || {}).results || [];
    const ok = list.find((p) => p.status === "approved") || list[0];
    return ok ? checkPay(db, env, ok) : { paid: false };
  } catch { return { paid: false }; }
}

// Firma del aviso (si se cargó MPAR_WEBHOOK_SECRET): cabecera x-signature "ts=...,v1=..." sobre "id:<data.id>;request-id:<x-request-id>;ts:<ts>;".
export async function verifyMparWebhook(env, request, dataId) {
  const secret = String(env.MPAR_WEBHOOK_SECRET || "").trim();
  if (!secret) return true; // sin clave no se exige firma; igual cada pago se revalida contra la API
  const parts = Object.fromEntries(String(request.headers.get("x-signature") || "").split(",").map((s) => s.trim().split("=")).filter((x) => x.length === 2));
  if (!parts.ts || !parts.v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? String(dataId).toLowerCase() : String(dataId);
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return safeEq(hex(await crypto.subtle.sign("HMAC", key, enc.encode(`id:${id};request-id:${request.headers.get("x-request-id") || ""};ts:${parts.ts};`))), String(parts.v1));
}
