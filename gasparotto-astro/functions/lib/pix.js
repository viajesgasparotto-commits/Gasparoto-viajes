// Fase 3 del ecommerce: cobro de reservas con Pix (Mercado Pago). Sin SDK: solo fetch contra la API REST.
// Flujo: la reserva pendiente (fase 2) → POST /api/book/pay crea el cobro Pix y devuelve QR + "copia e cola" →
// el cliente paga en su banco → Mercado Pago avisa a /api/pay/webhook (y la ficha consulta /api/book/status cada pocos segundos) →
// la reserva pasa a "pagada". El webhook NUNCA confía en lo que recibe: vuelve a pedir el pago a Mercado Pago con el token del servidor
// y compara referencia, estado y monto contra la reserva.
// Configuración (secrets de Cloudflare, no van en wrangler.jsonc): MP_ACCESS_TOKEN (obligatorio para activar Pix) y MP_WEBHOOK_SECRET (firma del webhook).
//
// Woovi (OpenPix): si está el secret WOOVI_APP_ID, el Pix se cobra con Woovi en vez de Mercado Pago (la plata queda en la cuenta Woovi
// y se retira a la cuenta del banco). Mismo circuito: POST /api/book/pay crea el cobro → Woovi avisa a /api/pay/woovi (evento
// OPENPIX:CHARGE_COMPLETED) y la ficha consulta /api/book/status → la reserva pasa a "pagada". Igual que con Mercado Pago, el aviso
// no se cree: se vuelve a pedir el cobro a Woovi con el AppID del servidor y se compara referencia, estado y monto.
// WOOVI_API (opcional): https://api.woovi-sandbox.com para probar en el ambiente de pruebas de Woovi.
import { setBookingStatus } from "./booking.js";
import { anotarError } from "./errores.js";
import { cancelMpar, mparEnabled, syncMparRef } from "./mpar.js"; // se importan entre sí: solo se usan dentro de funciones, nunca al cargar

const MP = "https://api.mercadopago.com";
const enc = new TextEncoder();
export const PIX_MINUTES = 35; // vigencia del código Pix y retención de cupo mientras se paga (Mercado Pago pide al menos 30 min)

const wooviId = (env) => String((env && env.WOOVI_APP_ID) || "").trim();
const WOOVI = (env) => String((env && env.WOOVI_API) || "https://api.woovi.com").replace(/\/+$/, "");
export const pixProvider = (env) => (wooviId(env) ? "woovi" : String((env && env.MP_ACCESS_TOKEN) || "").trim() ? "mp" : "");
export const pixEnabled = (env) => !!pixProvider(env);
// Pix solo cobra en reales y necesita un monto: si el paquete está en otra moneda o sin precio numérico, la reserva se confirma por WhatsApp como en la fase 2.
export const canPayPix = (env, b) => pixEnabled(env) && String(b.currency || "").toUpperCase() === "BRL" && Number(b.total) >= 100;

const auth = (env) => ({ authorization: `Bearer ${String(env.MP_ACCESS_TOKEN).trim()}`, "content-type": "application/json" });
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
const safeEq = (a, b) => a.length === b.length && [...a].reduce((x, c, i) => x | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
const iso = (ms) => new Date(ms).toISOString().replace("Z", "-00:00"); // Mercado Pago exige desfase explícito

// Firma del webhook: cabecera x-signature "ts=...,v1=..." y x-request-id. Plantilla firmada: id:<data.id>;request-id:<x-request-id>;ts:<ts>;
export async function verifyWebhook(env, request, dataId) {
  const secret = String(env.MP_WEBHOOK_SECRET || "").trim();
  if (!secret) return true; // sin secreto configurado no se exige firma; igual se revalida cada pago contra la API
  const parts = Object.fromEntries(String(request.headers.get("x-signature") || "").split(",").map((s) => s.trim().split("=")).filter((x) => x.length === 2));
  if (!parts.ts || !parts.v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? String(dataId).toLowerCase() : String(dataId);
  const manifest = `id:${id};request-id:${request.headers.get("x-request-id") || ""};ts:${parts.ts};`;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return safeEq(hex(await crypto.subtle.sign("HMAC", key, enc.encode(manifest))), String(parts.v1));
}

// Woovi rechaza el cobro entero si la descripción lleva un emoji ("Emoji não é permitido no comentário", 24/12/2026): se quitan del título.
export const sinEmojis = (s) => String(s).replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f\u20e3]/gu, "").replace(/\s+/g, " ").trim();
const host = (env) => { try { return new URL(env.SITE_URL).hostname.replace(/^www\./, ""); } catch { return "reservas.invalid"; } };

// Paquete que combina servicios: al alargar la retención del paquete mientras se paga, los servicios (reservas hijas) se alargan igual.
// Antes quedaban con los 20 min de la reserva y soltaban su cupo a mitad de los 35 min del pago (otro cliente podía tomarlo).
export const holdKids = (db, id) => db.prepare("UPDATE bookings SET hold_until=(SELECT hold_until FROM bookings WHERE id=?), updated_at=CURRENT_TIMESTAMP WHERE parent_id=? AND status='pendiente'").bind(id, id).run().catch(() => {});

// Crea (o devuelve, si ya existe) el cobro Pix de una reserva pendiente. b = fila de bookings, p = fila de packages.
// Devuelve { ok, code, qr, qr_base64, expires_in } o { error, status }.
export async function createPix(db, env, b, p) {
  if (b.payment_ref && b.pix_code) return { ok: true, code: b.pix_code, qr_base64: b.pix_qr || "", ref: b.payment_ref, expires_in: Math.max(0, Number(b.hold_left) || 0) };
  if (pixProvider(env) === "woovi") return createWoovi(db, env, b, p);
  const expiry = Date.now() + PIX_MINUTES * 60e3;
  const body = {
    transaction_amount: Math.round(Number(b.total)) / 100,
    description: `${p.title} · ${b.day}${b.time ? " " + b.time : ""} · ${b.pax} p.`.slice(0, 120),
    payment_method_id: "pix",
    external_reference: String(b.id),
    date_of_expiration: iso(expiry),
    notification_url: `${String(env.SITE_URL || "").replace(/\/+$/, "")}/api/pay/webhook`,
    payer: { email: `reserva-${b.id}@${host(env)}`, first_name: String(b.name || "").split(/\s+/)[0] || "Cliente" },
  };
  let r, j;
  try {
    r = await fetch(`${MP}/v1/payments`, { method: "POST", headers: { ...auth(env), "X-Idempotency-Key": `gv-booking-${b.id}-${b.token.slice(0, 8)}` }, body: JSON.stringify(body) });
    j = await r.json().catch(() => ({}));
  } catch { return { error: "No pudimos conectar con el medio de pago.", status: 502 }; }
  const tx = j && j.point_of_interaction && j.point_of_interaction.transaction_data;
  if (!r.ok || !j.id || !tx || !tx.qr_code) return { error: "No pudimos generar el código Pix.", status: 502, detail: j && (j.message || j.error) };
  // El cupo se retiene mientras el código esté vigente (pisa la retención corta de la fase 2, una sola vez por reserva).
  await db.prepare("UPDATE bookings SET payment_ref=?, pix_code=?, pix_qr=?, hold_until=datetime('now', ?), updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pendiente'")
    .bind(String(j.id), tx.qr_code, tx.qr_code_base64 || "", `+${PIX_MINUTES} minutes`, b.id).run();
  await holdKids(db, b.id);
  return { ok: true, code: tx.qr_code, qr_base64: tx.qr_code_base64 || "", ref: String(j.id), expires_in: PIX_MINUTES * 60 };
}

// Cancela el cobro en Mercado Pago (cliente liberó la reserva): evita que pague un código que ya no sirve. Mejor esfuerzo.
export async function cancelPix(env, ref) {
  if (!pixEnabled(env) || !ref) return;
  if (WOOVI_REF.test(String(ref))) { if (wooviId(env)) { try { await fetch(`${WOOVI(env)}/api/v1/charge/${encodeURIComponent(ref)}`, { method: "DELETE", headers: wauth(env) }); } catch {} } return; }
  try { await fetch(`${MP}/v1/payments/${encodeURIComponent(ref)}`, { method: "PUT", headers: auth(env), body: JSON.stringify({ status: "cancelled" }) }); } catch {}
}

// El medio de pago no contestó (caído, saturado o la clave no anda): no se sabe si pagó. retry = hay que volver a preguntar.
// Con 404 u otro rechazo claro no se insiste.
export const sinRespuesta = (status) => ({ paid: false, ...(!status || status >= 500 || [401, 403, 408, 429].includes(status) ? { retry: true, status: "sin respuesta " + (status || "de red") } : {}) });

// Red de seguridad: los Pix y los pagos de Mercado Pago que figuran sin pagar se vuelven a preguntar por si el aviso se perdió (cliente que pagó y cerró la página).
// Lo corre el cron. Cada reserva se consulta como mucho cada 30 min, durante 48 h, y solo si ya pasaron 3 min desde que se creó.
// También las canceladas sin pago anotado: si el cliente pagó y después tocó "liberar", esa plata no puede quedar sin que nadie la vea.
export async function conciliarPix(db, env, max = 4) {
  const pix = pixEnabled(env), pagadas = []; let revisados = 0;
  const conPix = "COALESCE(payment_ref,'') <> ''", conMp = "COALESCE(mpar_ref,'') <> ''";
  // Por separado: si uno de los dos medios no contesta, no frena la revisión del otro.
  for (const [on, medio, cual] of [[pix, "Pix", conPix], [mparEnabled(env), "Mercado Pago", pix ? `${conMp} AND NOT (${conPix})` : conMp]]) {
    if (!on) continue;
    const rows = (await db.prepare(`SELECT id, payment_ref, mpar_ref FROM bookings WHERE status IN ('pendiente','vencida','cancelada') AND COALESCE(paid_at,'') = '' AND ${cual} AND COALESCE(parent_id,0)=0
      AND created_at >= datetime('now','-48 hours') AND created_at <= datetime('now','-3 minutes') AND COALESCE(pay_checked_at,'') <= datetime('now','-30 minutes')
      ORDER BY COALESCE(pay_checked_at,''), id DESC LIMIT ?`).bind(max).all()).results || [];
    revisados += rows.length;
    for (const b of rows) {
      let r = medio === "Pix" ? await syncPayment(db, env, b.payment_ref) : await syncMparRef(db, env, b.mpar_ref);
      if (medio === "Pix" && !r.paid && !r.retry && b.mpar_ref) { const m = await syncMparRef(db, env, b.mpar_ref); if (m.paid || m.status === "amount_mismatch") r = m; } // abrió los dos
      if (r.paid) pagadas.push(b.id);
      else if (r.status === "amount_mismatch") await anotarError(db, medio, `La reserva #${b.id} tiene un pago por un monto distinto: revisala`);
      // Si el medio de pago no contesta no se marca: se reintenta en la próxima pasada.
      if (r.retry) { await anotarError(db, medio, `El medio de pago no responde (${r.status})`); break; }
      await db.prepare("UPDATE bookings SET pay_checked_at=CURRENT_TIMESTAMP WHERE id=?").bind(b.id).run();
    }
  }
  return { conciliados: pagadas.length, revisados, ...(pagadas.length ? { pagadas } : {}) };
}

// Consulta un pago y, si está aprobado y coincide con la reserva, la deja "pagada". Lo usan el webhook y la consulta de estado.
// Devuelve { paid:boolean, status?:string, id? }.
export async function syncPayment(db, env, paymentId) {
  if (WOOVI_REF.test(String(paymentId))) return syncWoovi(db, env, String(paymentId));
  if (!pixEnabled(env) || !/^\d{3,20}$/.test(String(paymentId))) return { paid: false };
  let pay;
  try {
    const r = await fetch(`${MP}/v1/payments/${paymentId}`, { headers: auth(env) });
    if (!r.ok) return sinRespuesta(r.status);
    pay = await r.json();
  } catch { return sinRespuesta(0); }
  const bid = Number(pay.external_reference);
  if (!Number.isInteger(bid) || bid < 1) return { paid: false };
  const b = await db.prepare("SELECT id, status, total, payment_ref, paid_at FROM bookings WHERE id=?").bind(bid).first();
  if (!b || String(b.payment_ref) !== String(pay.id)) return { paid: false }; // el pago no es el que creó este servidor para esa reserva
  if (pay.status !== "approved") return { paid: false, status: pay.status, id: bid };
  if (Math.round(Number(pay.transaction_amount) * 100) !== Number(b.total) || String(pay.currency_id || "BRL") !== "BRL") return { paid: false, status: "amount_mismatch", id: bid };
  return markPaid(db, env, b);
}

// La reserva pasa a pagada comprobando el cupo; si el día se llenó mientras tanto (pago tardío) igual se registra: el dinero ya entró.
export async function markPaid(db, env, b, via = "pix") {
  const bid = b.id, x = (await db.prepare("SELECT paid_with, payment_ref, mpar_pref FROM bookings WHERE id=?").bind(bid).first().catch(() => null)) || {};
  if (b.status === "pagada") {
    // Ya estaba pagada por el otro medio: el cliente pagó dos veces. No se puede arreglar solo, pero tiene que quedar a la vista.
    if (x.paid_with === "manual") await db.prepare("UPDATE bookings SET paid_with=? WHERE id=?").bind(via, bid).run(); // la marcaron a mano antes de que llegara el aviso
    else if (x.paid_with && x.paid_with !== via) await anotarError(db, "Pago doble", `La reserva #${bid} se pagó con Pix y con Mercado Pago: devolvé uno`);
    return { paid: true, id: bid };
  }
  // Ya se había cobrado y el equipo la canceló (por ejemplo, con reembolso): un aviso repetido no la revive.
  if (b.status === "cancelada" && b.paid_at) return { paid: false, status: "cancelada", id: bid };
  await db.prepare("UPDATE bookings SET paid_with=? WHERE id=?").bind(via, bid).run().catch(() => {});
  const r = await setBookingStatus(db, env, bid, "pagada");
  if (!r.ok) await db.prepare("UPDATE bookings SET status='pagada', hold_until='', message=TRIM(COALESCE(message,'') || ' [Pago online recibido sin cupo: revisar o reembolsar]'), updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(bid).run();
  await db.prepare("UPDATE bookings SET paid_at=CURRENT_TIMESTAMP WHERE id=? AND (paid_at IS NULL OR paid_at='')").bind(bid).run();
  // El cobro por el otro medio se anula: que nadie pague dos veces la misma reserva.
  if (via === "pix" ? x.mpar_pref : x.payment_ref) await (via === "pix" ? cancelMpar(env, x.mpar_pref) : cancelPix(env, x.payment_ref));
  // Paquete que combina servicios: si no hubo cupo para alguno, la plata ya entró igual; los servicios quedan pagados para que el equipo lo resuelva.
  if (!r.ok) await db.prepare("UPDATE bookings SET status='pagada', hold_until='', updated_at=CURRENT_TIMESTAMP WHERE parent_id=?").bind(bid).run();
  return { paid: true, id: bid };
}

// Nombre que el cliente ve en la app del banco al pagar (razón social de la cuenta que cobra). Se muestra en la ventana de pago
// para que un nombre distinto al de la agencia no genere desconfianza. Vacío = no se muestra. Se carga en el panel → Disponibilidad.
const PAYEE_KEY = "pix_payee";
const cleanPayee = (s) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
export async function pixPayee(db) {
  const r = db ? await db.prepare("SELECT value FROM settings WHERE key=?").bind(PAYEE_KEY).first().catch(() => null) : null;
  return cleanPayee(r && r.value);
}
export async function setPixPayee(db, s) {
  const v = cleanPayee(s);
  await db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(PAYEE_KEY, v).run();
  return v;
}

// ---------- Woovi ----------
// Referencia del cobro = correlationID que elige este servidor: "gv-<id de la reserva>-<8 letras del token>".
const WOOVI_REF = /^gv-(\d{1,12})-[A-Za-z0-9_-]{4,16}$/;
const wauth = (env) => ({ authorization: wooviId(env), "content-type": "application/json" });
const b64 = (buf) => { let s = ""; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };

async function createWoovi(db, env, b, p) {
  const ref = `gv-${b.id}-${String(b.token || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "r"}`;
  const body = {
    correlationID: ref,
    value: Math.round(Number(b.total)), // centavos
    comment: sinEmojis(`${p.title} · ${b.day}${b.time ? " " + b.time : ""} · ${b.pax} p.`).slice(0, 140),
    expiresIn: PIX_MINUTES * 60,
  };
  let r, j;
  try {
    r = await fetch(`${WOOVI(env)}/api/v1/charge`, { method: "POST", headers: wauth(env), body: JSON.stringify(body) });
    j = await r.json().catch(() => ({}));
  } catch { return { error: "No pudimos conectar con el medio de pago.", status: 502 }; }
  let c = (j && j.charge) || {};
  const codeOf = (x, y = {}) => String((x && x.brCode) || y.brCode || (y.paymentMethods && y.paymentMethods.pix && y.paymentMethods.pix.brCode) || "");
  let code = codeOf(j, c);
  // Un intento anterior creó el cobro pero la respuesta no llegó: Woovi rechaza repetir la referencia. Se recupera ese mismo cobro.
  if (!r.ok || !code) {
    const y = await fetch(`${WOOVI(env)}/api/v1/charge/${encodeURIComponent(ref)}`, { headers: wauth(env) }).then((q) => (q.ok ? q.json() : null)).catch(() => null), k = (y && y.charge) || {};
    if (k.correlationID === ref && k.status === "ACTIVE" && Math.round(Number(k.value)) === body.value && codeOf(y, k)) { c = k; code = codeOf(y, k); r = { ok: true }; }
  }
  if (!r.ok || !code) return { error: "No pudimos generar el código Pix.", status: 502, detail: j && (j.error || j.message) };
  // La ficha muestra el QR como imagen en base64: se baja una vez la que arma Woovi (si falla, queda el copia e cola).
  let qr = "";
  if (c.qrCodeImage && /^https:\/\//.test(c.qrCodeImage)) {
    try { const q = await fetch(c.qrCodeImage); if (q.ok) qr = b64(await q.arrayBuffer()); } catch { qr = ""; }
  }
  await db.prepare("UPDATE bookings SET payment_ref=?, pix_code=?, pix_qr=?, hold_until=datetime('now', ?), updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pendiente'")
    .bind(ref, code, qr, `+${PIX_MINUTES} minutes`, b.id).run();
  await holdKids(db, b.id);
  return { ok: true, code, qr_base64: qr, ref, expires_in: PIX_MINUTES * 60 };
}

async function syncWoovi(db, env, ref) {
  const m = ref.match(WOOVI_REF);
  if (!m || !wooviId(env)) return { paid: false };
  const b = await db.prepare("SELECT id, status, total, currency, payment_ref, paid_at FROM bookings WHERE id=?").bind(Number(m[1])).first();
  if (!b || String(b.payment_ref) !== ref) return { paid: false }; // no es un cobro que este servidor creó para esa reserva
  let c;
  try {
    const r = await fetch(`${WOOVI(env)}/api/v1/charge/${encodeURIComponent(ref)}`, { headers: wauth(env) });
    if (!r.ok) return sinRespuesta(r.status);
    c = ((await r.json()) || {}).charge || {};
  } catch { return sinRespuesta(0); }
  if (String(c.correlationID || "") !== ref) return { paid: false };
  if (c.status !== "COMPLETED") return { paid: false, status: String(c.status || "").toLowerCase(), id: b.id };
  if (Math.round(Number(c.value)) !== Number(b.total) || String(b.currency || "BRL").toUpperCase() !== "BRL") return { paid: false, status: "amount_mismatch", id: b.id };
  return markPaid(db, env, b);
}

// Aviso de Woovi (webhook): solo dice "mirá este cobro". Devuelve la referencia a revisar, o "" si el aviso no es de un cobro pagado.
export function wooviRefOf(body) {
  const ev = String((body && body.event) || "");
  const c = (body && (body.charge || (body.pix && body.pix.charge))) || {};
  const ref = String(c.correlationID || "");
  return /CHARGE_COMPLETED/.test(ev) && WOOVI_REF.test(ref) ? ref : "";
}
