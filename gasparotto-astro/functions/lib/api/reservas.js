// Reservas: disponibilidad, alta y pago (público) y su gestión en el panel.

import { voucherPage } from "../voucher.js";
import { BOOKING_STATUS, addDays, bookingConfig, createBooking, expireHolds, holdMinutes, isDay, isMonth, monthState, parseWeekdays, setBookingStatus, moveBooking, todayBA } from "../booking.js";
import { timesOf, baseTimes, optionsOf, normTime, normTimes, parseMeta } from "../ficha.js";
import { bookingItin, bundleItems, bundleMonth, bundleStart, createBundleBooking, isBundle, loadParts } from "../bundle.js";
import { canPayPix, cancelPix, createPix, pixPayee, pixProvider, setPixPayee, syncPayment, verifyWebhook, wooviRefOf } from "../pix.js";
import { fxQuote, setFxCfg, refreshFx, curFor } from "../fx.js";
import { canPayMpar, cancelMpar, createMpar, mparCheck, mparEnabled, mparRate, mparManualRate, setMparRate, syncMparPayment, syncMparRef, toArsCents, verifyMparWebhook } from "../mpar.js";
import { ensureSchema } from "../schema.js";
import { anotarError } from "../errores.js";
import { leadLimited, lockedOut, noteFail } from "./guard.js";
import { cleanTxt, json, sameOrigin } from "./http.js";

// ---------- Disponibilidad (público): días reservables de un paquete en un mes ----------
async function publicAvail(url, env) {
  if (!env.DB) return json({ enabled: false });
  try { await ensureSchema(env.DB); } catch { return json({ enabled: false }); }
  const slug = cleanTxt(url.searchParams.get("slug"), 80);
  const p = slug && (await env.DB.prepare("SELECT * FROM packages WHERE slug=? AND published=1").bind(slug).first());
  if (!p || Number(p.booking_enabled) !== 1) return json({ enabled: false });
  const q = url.searchParams.get("month");
  let month = isMonth(q) ? q : todayBA().slice(0, 7);
  // Paquete que combina servicios: el calendario cruza las reglas del paquete con el cupo de cada servicio en su día.
  // Con ?start=YYYY-MM-DD devuelve el itinerario de esa fecha: qué día (y horario) puede ir cada servicio y cuántos lugares quedan.
  const bundle = isBundle(p), items = bundle ? bundleItems(p, await loadParts(env.DB, p)) : [];
  if (bundle && isDay(url.searchParams.get("start") || "")) return json({ enabled: true, ...(await bundleStart(env.DB, p, items, url.searchParams.get("start"))) });
  const st = bundle ? await bundleMonth(env.DB, p, items, month) : await monthState(env.DB, p, month);
  const days = {};
  const slots = {}; // por horario: { "YYYY-MM-DD": [{ t: "09:00", left: 4 }] }; los horarios ya pasados no se listan
  // Los horarios llenos van con left 0 (el formulario muestra "Sin lugar"); se omiten los ya pasados y los cerrados a mano.
  // Un horario al que le quedan menos lugares que el mínimo por reserva ("full") también va con 0: nadie puede reservarlo, y con left 1 el cliente lo veía habilitado.
  for (const d of st.days) if (d.st === "open") { days[d.day] = d.left; if (st.cfg.byTime) slots[d.day] = d.slots.filter((x) => x.st !== "past" && x.st !== "closed" && x.st !== "late").map((x) => ({ t: x.t, left: x.st === "full" ? 0 : x.left })); }
  return json({ enabled: true, min_pax: st.cfg.min_pax, max_pax: st.cfg.max_pax, today: st.today, month, from_month: st.today.slice(0, 7), to_month: st.lastOk.slice(0, 7), days, by_time: bundle ? false : st.cfg.byTime, times: !bundle && st.cfg.byTime ? st.cfg.times : [], slots: bundle ? {} : slots, bundle });
}


const online0 = (p) => bookingConfig(p).pay === "pix";
// ---------- Reserva (público, fase 2): crea una reserva pendiente y retiene el cupo unos minutos ----------
// La respuesta trae id + token: con el token el cliente puede liberar su propia retención (POST /api/book/cancel).
async function publicBook(request, env) {
  if (!env.DB) return json({ error: "sin base", code: "down" }, 503);
  const ip = request.headers.get("cf-connecting-ip") || "x";
  if (leadLimited(ip + "|book", 6)) return json({ error: "Demasiados intentos. Probá en unos minutos.", code: "rate" }, 429);
  const b = await request.json().catch(() => ({}));
  if (b.website) return json({ ok: true }); // honeypot
  try { await ensureSchema(env.DB); } catch { return json({ error: "base no disponible", code: "down" }, 503); }
  // Tope por IP guardado en la base (vale para todas las instancias del servidor): 10 reservas por IP cada 15 minutos.
  const bk = [[`book:${ip}`, 10]];
  if (await lockedOut(env.DB, bk)) return json({ error: "Demasiados intentos. Probá en unos minutos.", code: "rate" }, 429);
  await noteFail(env.DB, bk);
  const slug = cleanTxt(b.slug, 80);
  const p = slug && (await env.DB.prepare("SELECT * FROM packages WHERE slug=? AND published=1").bind(slug).first());
  if (!p) return json({ error: "No existe el paquete.", code: "off" }, 404);
  const pax = Number(b.pax);
  const args = { day: String(b.date || ""), time: cleanTxt(b.time, 10), pax: Number.isInteger(pax) ? pax : 0, adults: Number(b.adults), children: Number(b.children), ages: Array.isArray(b.ages) ? b.ages.slice(0, 20) : [], name: cleanTxt(b.name, 80), phone: cleanTxt(b.phone, 40), message: cleanTxt(b.message, 300), option: cleanTxt(b.option, 60) };
  // Paquete que combina servicios: además de la reserva del paquete, cada servicio reservable ocupa su cupo en su día (plan = elección del cliente).
  const r = isBundle(p)
    ? await createBundleBooking(env.DB, env, p, { ...args, plan: Array.isArray(b.plan) ? b.plan.slice(0, 12).map((x) => ({ slug: cleanTxt(x && x.slug, 120), day: cleanTxt(x && x.day, 10), time: cleanTxt(x && x.time, 10) })) : [] })
    : await createBooking(env.DB, env, p, args);
  if (!r.ok) return json({ error: r.error, code: r.code, left: r.left, item: r.item, day: r.day, time: r.time }, r.status || 400);
  const bLang = b.lang === "es" || b.lang === "en" ? b.lang : "pt-BR";
  await env.DB.prepare("UPDATE bookings SET lang=? WHERE id=? OR parent_id=?").bind(bLang, r.id, r.id).run().catch(() => {});
  const itinTxt = (r.itin || []).map((x) => `${x.day.slice(8, 10)}/${x.day.slice(5, 7)}${x.time ? " " + x.time : ""} ${x.title}${x.option ? " (" + x.option + ")" : ""}`).join(" · ");
  // También queda como consulta (formulario) para que Medición y Consultas sigan contando las ventas en curso.
  try {
    await env.DB.prepare("INSERT INTO leads (name, phone, travel_date, pax, message, package_title, package_slug, page, source) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(cleanTxt(b.name, 80), cleanTxt(b.phone, 40), String(b.date), pax, `Reserva #${r.id} (pendiente)${r.option ? ` · ${r.option}` : ""}${r.time ? ` · ${r.time} h` : ""}${itinTxt ? ` · Itinerario: ${itinTxt}` : ""}${r.children ? ` · ${r.adults} adultos + ${r.children} niños${r.ages && r.ages.length ? ` (${r.ages.join(", ")} años)` : ""}` : ""}`, p.title, p.slug, cleanTxt(b.page, 200), "form").run();
  } catch {}
  // Mercado Pago Argentina: solo desde el sitio en español y en paquetes con pago online.
  // Con las monedas por país encendidas, también a quien entra desde Argentina en cualquier idioma (cobra con la cotización de pantalla).
  const pais = String(request.headers.get("cf-ipcountry") || "").toUpperCase();
  // También a quien eligió ver pesos o dólares (cur): el Pix es solo para quien paga en reales.
  const curV = String(b.cur || "").toUpperCase();
  const mpPais = online0(p) && (pais === "AR" || curV === "ARS" || curV === "USD") && b.lang !== "es" && mparEnabled(env) ? (await fxQuote(env).catch(() => ({ on: false }))).on : false;
  const online = bookingConfig(p).pay === "pix", rate = online && (b.lang === "es" || mpPais) ? await mparRate(env.DB, env) : 0;
  const mp = rate && canPayMpar(env, { currency: r.currency, total: r.total }, rate) ? toArsCents(r.total, rate) / 100 : 0;
  return json({ ok: true, id: r.id, token: r.token, total: r.total / 100, currency: r.currency, hold_minutes: r.hold_minutes, expires_in: r.expires_in, pay: online && canPayPix(env, { currency: r.currency, total: r.total }) ? "pix" : "", mp, package: p.title, option: r.option || "", date: String(b.date), time: r.time || "", pax, itin: r.itin || [] });
}

// ¿Entró un pago por cualquiera de los dos medios? Se pregunta antes de cancelar, borrar o dar por vencida una reserva.
async function yaPago(env, b) {
  for (const [ref, mirar] of [[b.payment_ref, syncPayment], [b.mpar_ref, syncMparRef]]) if (ref) { const r = await mirar(env.DB, env, ref); if (r.paid) return r; }
  return { paid: false };
}

// El cliente libera su retención (se arrepintió o se equivocó de fecha): solo con el token que recibió al reservar y solo si sigue pendiente.
async function publicBookCancel(request, env) {
  if (!env.DB) return json({ error: "sin base" }, 503);
  const ip = request.headers.get("cf-connecting-ip") || "x";
  if (leadLimited(ip + "|bookc", 20)) return json({ error: "Demasiados intentos. Probá en unos minutos." }, 429);
  const b = await request.json().catch(() => ({}));
  const id = Number(b.id), token = String(b.token || "");
  if (!Number.isInteger(id) || id < 1 || token.length < 16) return json({ error: "Datos inválidos" }, 400);
  try { await ensureSchema(env.DB); } catch { return json({ error: "base no disponible" }, 503); }
  const cur = await env.DB.prepare("SELECT status, payment_ref, mpar_ref, mpar_pref FROM bookings WHERE id=? AND token=? AND status IN ('pendiente','pagada')").bind(id, token).first();
  // Pagó y enseguida tocó "liberar": la reserva queda pagada, no se cancela.
  if (cur && (cur.status === "pagada" || (await yaPago(env, cur)).paid)) return json({ ok: true, released: false, paid: true });
  const r = await env.DB.prepare("UPDATE bookings SET status='cancelada', hold_until='', updated_at=CURRENT_TIMESTAMP WHERE id=? AND token=? AND status='pendiente'").bind(id, token).run();
  if (r.meta && r.meta.changes) await env.DB.prepare("UPDATE bookings SET status='cancelada', hold_until='', updated_at=CURRENT_TIMESTAMP WHERE parent_id=? AND status='pendiente'").bind(id).run();
  if (r.meta && r.meta.changes && cur && cur.payment_ref) await cancelPix(env, cur.payment_ref); // que no pueda pagar un código de una reserva ya liberada
  if (r.meta && r.meta.changes && cur && cur.mpar_pref) await cancelMpar(env, cur.mpar_pref);
  return json({ ok: true, released: !!(r.meta && r.meta.changes) });
}

// ---------- Fase 3: cobro con Pix ----------
// Fila de la reserva del cliente (id + token) con los segundos de retención que le quedan.
const ownBooking = (env, id, token) => env.DB.prepare(
  `SELECT b.*, MAX(0, CAST(ROUND((julianday(b.hold_until) - julianday('now')) * 86400) AS INTEGER)) AS hold_left FROM bookings b WHERE b.id=? AND b.token=?`).bind(id, token).first();

// Lo que revisan los dos cobros (Pix y Mercado Pago) antes de generar nada: intentos, datos, y que la reserva sea de quien pide y siga vigente.
// Devuelve { row } o { stop: respuesta }.
async function payableBooking(request, env, key) {
  if (!env.DB) return { stop: json({ error: "sin base", code: "down" }, 503) };
  const ip = request.headers.get("cf-connecting-ip") || "x";
  if (leadLimited(`${ip}|${key}`, 10)) return { stop: json({ error: "Demasiados intentos. Probá en unos minutos.", code: "rate" }, 429) };
  const b = await request.json().catch(() => ({}));
  const id = Number(b.id), token = String(b.token || "");
  if (!Number.isInteger(id) || id < 1 || token.length < 16) return { stop: json({ error: "Datos inválidos", code: "data" }, 400) };
  try { await ensureSchema(env.DB); } catch { return { stop: json({ error: "base no disponible", code: "down" }, 503) }; }
  const row = await ownBooking(env, id, token);
  if (!row || !row.id) return { stop: json({ error: "No existe la reserva.", code: "gone" }, 404) };
  if (row.status === "pagada") return { stop: json({ ok: true, paid: true }) };
  if (row.status !== "pendiente" || row.hold_left <= 0) return { stop: json({ error: "La reserva ya no está vigente.", code: "expired" }, 409) };
  return { row };
}
// El producto de la reserva, solo si se cobra en la web (los demás se confirman por WhatsApp).
async function payableProduct(env, row) {
  const p = await env.DB.prepare("SELECT title, pay_mode FROM packages WHERE id=?").bind(row.package_id).first();
  return p && bookingConfig(p).pay === "pix" ? p : null;
}

// POST /api/book/pay {id, token}: crea el cobro Pix de una reserva pendiente vigente y devuelve el código (copia e cola) y el QR. Es idempotente.
async function publicBookPay(request, env) {
  const { stop, row } = await payableBooking(request, env, "pay");
  if (stop) return stop;
  if (!canPayPix(env, row)) return json({ error: "El pago online no está disponible para esta reserva.", code: "off" }, 409);
  const p = await payableProduct(env, row);
  if (!p) return json({ error: "Este paquete se confirma por WhatsApp.", code: "off" }, 409);
  const r = await createPix(env.DB, env, row, p);
  if (!r.ok) { await payErr(env, "pix", r); return json({ error: r.error, code: "mp" }, failStatus(r)); }
  return json({ ok: true, code: r.code, qr: r.qr_base64, expires_in: r.expires_in || 0, total: row.total / 100, currency: row.currency, payee: await pixPayee(env.DB) });
}

// Falla del proveedor de pago: 424 (no 502, que Cloudflare tapa con su propia página de error) y el motivo queda guardado
// para el panel (pay-config → pay_errors), sin mostrárselo al cliente.
const failStatus = (r) => (!r.status || r.status >= 500 ? 424 : r.status);
async function payErr(env, who, r) {
  try {
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .bind(`pay_err_${who}`, JSON.stringify({ at: new Date().toISOString(), error: r.error || "", detail: String(r.detail || "").slice(0, 300) })).run();
  } catch {}
}

// POST /api/book/mp {id, token}: crea el pago con Mercado Pago Argentina (en pesos) y devuelve el enlace. Es idempotente mientras siga vigente.
async function publicBookMp(request, env) {
  const { stop, row } = await payableBooking(request, env, "mp");
  if (stop) return stop;
  const rate = await mparRate(env.DB, env);
  if (!canPayMpar(env, row, rate)) return json({ error: "El pago con Mercado Pago no está disponible para esta reserva.", code: "off" }, 409);
  const p = await payableProduct(env, row);
  if (!p) return json({ error: "Este paquete se confirma por WhatsApp.", code: "off" }, 409);
  const r = await createMpar(env.DB, env, row, p, rate);
  if (!r.ok) { await payErr(env, "mpar", r); return json({ error: r.error, code: "mp" }, failStatus(r)); }
  return json({ ok: true, url: r.url, amount: r.amount, currency: "ARS", expires_in: r.expires_in || 0 });
}

// GET /api/book/gracias?id=&token=: a donde vuelve el cliente desde Mercado Pago (otra pestaña). Revisa el pago y le dice cómo quedó.
async function publicThanks(url, env) {
  const id = Number(url.searchParams.get("id")), token = String(url.searchParams.get("token") || "");
  if (!env.DB || !Number.isInteger(id) || id < 1 || token.length < 16) return htmlRes(thanksPage("err"));
  if (leadLimited("thx|" + id, 60)) return htmlRes(thanksPage("wait", id, token));
  try { await ensureSchema(env.DB); } catch { return htmlRes(thanksPage("wait", id, token)); }
  let row = await ownBooking(env, id, token);
  if (!row || !row.id) return htmlRes(thanksPage("err"));
  if (["pendiente", "vencida"].includes(row.status) && row.mpar_ref) { const s = await syncMparRef(env.DB, env, row.mpar_ref); if (s.paid) row = await ownBooking(env, id, token); }
  const st = row.status === "pagada" ? "paid" : row.status === "pendiente" && row.hold_left > 0 ? "wait" : "gone";
  return htmlRes(thanksPage(st, id, token, row.lang));
}
// Página a la que vuelve el cliente desde Mercado Pago, en el idioma en que reservó (antes salía siempre en español).
const GRACIAS = {
  es: {
    lang: "es", home: "/es/", back: "Volver a Gasparotto Viajes", voucher: "Descargar voucher",
    paid: ["¡Pago recibido!", "Tu reserva está confirmada. Te escribimos por WhatsApp con los detalles del viaje."],
    wait: ["Estamos confirmando tu pago", "Si ya pagaste, en unos segundos se confirma solo. Si el pago no salió, volvé a la pestaña de la reserva y probá de nuevo."],
    gone: ["La reserva ya no está vigente", "Venció el tiempo para pagar o se canceló. Si ya pagaste, escribinos por WhatsApp y lo resolvemos."],
    err: ["No encontramos la reserva", "Escribinos por WhatsApp y lo vemos."],
  },
  pt: {
    lang: "pt-BR", home: "/", back: "Voltar para a Gasparotto Viajes", voucher: "Baixar voucher",
    paid: ["Pagamento recebido!", "Sua reserva está confirmada. Vamos escrever para você pelo WhatsApp com os detalhes do passeio."],
    wait: ["Estamos confirmando o seu pagamento", "Se você já pagou, ele se confirma sozinho em alguns segundos. Se o pagamento não deu certo, volte para a aba da reserva e tente de novo."],
    gone: ["A reserva não está mais ativa", "O prazo para pagar terminou ou ela foi cancelada. Se você já pagou, escreva para nós pelo WhatsApp e a gente resolve."],
    err: ["Não encontramos a reserva", "Escreva para nós pelo WhatsApp e a gente verifica."],
  },
  en: {
    lang: "en", home: "/en/", back: "Back to Gasparotto Viajes", voucher: "Download voucher",
    paid: ["Payment received!", "Your booking is confirmed. We'll message you on WhatsApp with the details."],
    wait: ["We're confirming your payment", "If you've already paid, it confirms by itself in a few seconds. If the payment didn't go through, go back to the booking tab and try again."],
    gone: ["This booking is no longer active", "The time to pay ran out or it was canceled. If you've already paid, message us on WhatsApp and we'll sort it out."],
    err: ["We couldn't find the booking", "Message us on WhatsApp and we'll look into it."],
  },
};
function thanksPage(st, id, token, lang = "es") {
  const L = GRACIAS[lang === "es" || lang === "en" ? lang : "pt"], T = L[st];
  const v = st === "paid" ? `<p><a class="b" href="/api/book/voucher?id=${id}&token=${encodeURIComponent(token)}">${L.voucher}</a></p>` : "";
  const refresh = st === "wait" ? '<meta http-equiv="refresh" content="6">' : "";
  return `<!doctype html><html lang="${L.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">${refresh}<title>${T[0]} · Gasparotto Viajes</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f4f6f9;color:#18212e;display:grid;place-items:center;min-height:100vh;padding:16px;box-sizing:border-box}main{max-width:440px;background:#fff;border-radius:16px;padding:28px 24px;box-shadow:0 8px 30px rgba(14,42,71,.08);text-align:center}h1{font-size:1.5rem;margin:0 0 10px}p{line-height:1.5;margin:0 0 14px;color:#3a4656}.b{display:inline-block;background:#0a5ca8;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px}a{color:#0a5ca8}</style></head>
<body><main><h1>${T[0]}</h1><p>${T[1]}</p>${v}<p><a href="${L.home}">${L.back}</a></p></main></body></html>`;
}

// ---------- Voucher de reserva pagada ----------
const htmlRes = (h) => new Response(h, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
async function withPkgTitle(env, row) {
  const p = await env.DB.prepare("SELECT title FROM packages WHERE id=?").bind(row.package_id).first();
  // Reserva hecha desde /es/ o /en/: el título de la ficha traducida (si está publicada).
  let title = p?.title || "";
  if (row.lang === "es" || row.lang === "en") {
    const t = await env.DB.prepare("SELECT data FROM translations WHERE kind='packages' AND ref_id=? AND lang=? AND status='publicada'").bind(row.package_id, row.lang).first().catch(() => null);
    try { title = (t && JSON.parse(t.data || "{}").title) || title; } catch { /* sin traducción */ }
  }
  return { ...row, package_title: title, itin: await bookingItin(env.DB, row).catch(() => []) };
}
// Cliente: GET /api/book/voucher?id=&token= (solo reservas pagadas)
async function publicVoucher(url, env) {
  if (!env.DB) return json({ error: "sin base" }, 503);
  const id = Number(url.searchParams.get("id")), token = String(url.searchParams.get("token") || "");
  if (leadLimited("vch|" + id, 60)) return json({ error: "Demasiadas consultas." }, 429);
  if (!Number.isInteger(id) || id < 1 || token.length < 16) return json({ error: "Datos inválidos" }, 400);
  try { await ensureSchema(env.DB); } catch { return json({ error: "base no disponible" }, 503); }
  const row = await ownBooking(env, id, token);
  if (!row || !row.id) return json({ error: "No existe la reserva." }, 404);
  if (row.status !== "pagada") return json({ error: "El voucher está disponible cuando la reserva está pagada." }, 409);
  return htmlRes(voucherPage(env, await withPkgTitle(env, row)));
}
// Panel: GET /api/bookings?voucher=ID (HTML) y ?link=ID (URL privada para enviar por WhatsApp)
async function adminVoucher(url, env, kind) {
  const id = Number(url.searchParams.get(kind));
  if (!Number.isInteger(id) || id < 1) return json({ error: "Reserva inválida" }, 400);
  const row = await env.DB.prepare("SELECT * FROM bookings WHERE id=?").bind(id).first();
  if (!row) return json({ error: "No existe la reserva." }, 404);
  if (row.status !== "pagada") return json({ error: "Solo se genera el voucher de reservas pagadas." }, 409);
  const full = await withPkgTitle(env, row);
  if (kind === "voucher") return htmlRes(voucherPage(env, full));
  return json({ url: `${url.origin}/api/book/voucher?id=${id}&token=${encodeURIComponent(row.token)}`, phone: row.phone || "", name: row.name || "", pkg: full.package_title + (row.option_name ? " · " + row.option_name : ""), day: row.day, time: row.time || "", pax: row.pax, itin: full.itin });
}

// Búsqueda de pagos de Mercado Pago Argentina: una vez cada 15 s por reserva (en esta instancia del servidor).
const mparSeen = new Map();
function mparDue(id) {
  const now = Date.now();
  if (now - (mparSeen.get(id) || 0) < 15e3) return false;
  if (mparSeen.size > 500) mparSeen.clear();
  mparSeen.set(id, now); return true;
}
// GET /api/book/status?id=&token=: estado de la reserva del cliente. Si hay un cobro Pix en curso, lo consulta a Mercado Pago (por si el webhook se demora).
async function publicBookStatus(url, request, env) {
  if (!env.DB) return json({ error: "sin base" }, 503);
  const id = Number(url.searchParams.get("id")), token = String(url.searchParams.get("token") || "");
  // Freno por reserva y no por IP: la ficha consulta cada 5 s (~120 en la ventana de 10 min) y varias personas pueden compartir IP (hotel, oficina).
  if (leadLimited("bst|" + id, 200)) return json({ error: "Demasiadas consultas." }, 429);
  if (!Number.isInteger(id) || id < 1 || token.length < 16) return json({ error: "Datos inválidos" }, 400);
  try { await ensureSchema(env.DB); } catch { return json({ error: "base no disponible" }, 503); }
  let row = await ownBooking(env, id, token);
  if (!row || !row.id) return json({ error: "No existe la reserva." }, 404);
  // También las vencidas: quien pagó justo al final y vuelve a la página tiene que ver su pago, no "venció".
  const abierta = row.status === "pendiente" || row.status === "vencida";
  if (abierta && row.payment_ref) {
    const s = await syncPayment(env.DB, env, row.payment_ref);
    if (s.paid) row = await ownBooking(env, id, token);
  }
  // Pago con Mercado Pago Argentina en curso: se busca cada 15 s como mucho (la ficha consulta cada 5 s; el aviso suele llegar antes). Al vencer, siempre: es la última pregunta.
  if (abierta && row.status !== "pagada" && row.mpar_ref && (row.hold_left <= 0 || mparDue(id))) {
    const s = await syncMparRef(env.DB, env, row.mpar_ref);
    if (s.paid) row = await ownBooking(env, id, token);
  }
  const status = row.status === "pendiente" && row.hold_left <= 0 ? "vencida" : row.status;
  return json({ status, paid: status === "pagada", left: status === "pendiente" ? row.hold_left : 0 });
}

// Llegó un aviso pero el medio de pago no contestó al verificarlo: se responde 503 para que lo mande de nuevo.
// Antes se respondía "recibido" y ese pago podía quedar sin confirmar.
async function avisoPendiente(env, r, medio = "Pix") { await anotarError(env.DB, medio, `El medio de pago no responde (${r.status})`); return json({ ok: false, retry: true }, 503); }

// POST /api/pay/webhook: aviso de Mercado Pago. Se responde 200 rápido siempre que la firma sea válida (si no, reintenta durante días).
async function payWebhook(request, url, env) {
  if (!env.DB) return json({ ok: false }, 503);
  const body = await request.json().catch(() => ({}));
  const dataId = String(url.searchParams.get("data.id") || (body.data && body.data.id) || "");
  const type = String(body.type || url.searchParams.get("type") || url.searchParams.get("topic") || "");
  if (!(await verifyWebhook(env, request, dataId))) return json({ error: "firma inválida" }, 401);
  if (type !== "payment" || !dataId) return json({ ok: true, ignored: true });
  try { await ensureSchema(env.DB); const r = await syncPayment(env.DB, env, dataId); if (r.retry) return avisoPendiente(env, r); } catch (e) { await anotarError(env.DB, "aviso de pago", e); return json({ ok: false }, 500); }
  return json({ ok: true });
}

// POST /api/pay/woovi: aviso de Woovi (OPENPIX:CHARGE_COMPLETED). No se cree el contenido: syncPayment vuelve a pedir el cobro
// a Woovi con el AppID del servidor y compara referencia, estado y monto. Cualquier otro aviso (incluida la prueba al registrar
// el webhook en Woovi) responde 200 y no hace nada.
async function wooviWebhook(request, env) {
  if (!env.DB) return json({ ok: false }, 503);
  const ref = wooviRefOf(await request.json().catch(() => ({})));
  if (!ref) return json({ ok: true, ignored: true });
  try { await ensureSchema(env.DB); const r = await syncPayment(env.DB, env, ref); if (r.retry) return avisoPendiente(env, r); } catch (e) { await anotarError(env.DB, "aviso de pago", e); return json({ ok: false }, 500); }
  return json({ ok: true });
}

// POST /api/pay/mpar: aviso de Mercado Pago Argentina. Firma (si hay clave) + se vuelve a pedir el pago a la API.
async function mparWebhook(request, url, env) {
  if (!env.DB) return json({ ok: false }, 503);
  const body = await request.json().catch(() => ({}));
  const dataId = String(url.searchParams.get("data.id") || (body.data && body.data.id) || url.searchParams.get("id") || "");
  const type = String(body.type || url.searchParams.get("type") || url.searchParams.get("topic") || "");
  if (!(await verifyMparWebhook(env, request, dataId))) return json({ error: "firma inválida" }, 401);
  if (type !== "payment" || !dataId) return json({ ok: true, ignored: true });
  try { await ensureSchema(env.DB); const r = await syncMparPayment(env.DB, env, dataId); if (r.retry) return avisoPendiente(env, r, "Mercado Pago"); } catch (e) { await anotarError(env.DB, "aviso de pago", e); return json({ ok: false }, 500); }
  return json({ ok: true });
}

// Rutas públicas de reservas: /api/avail, /api/book[/cancel|/pay|/mp|/status|/gracias], /api/pay/webhook (Mercado Pago Pix), /api/pay/mpar (Mercado Pago Argentina) y /api/pay/woovi.
export async function manejarReservasPublicas({ request, env, url, res, id, method }) {
  if (res === "avail" && method === "GET") return publicAvail(url, env);
  // Monedas por país (público): si está encendido, la cotización y la moneda sugerida para el país del visitante. Nunca se guarda en caché.
  if (res === "fx" && method === "GET") {
    if (!env.DB) return json({ on: false });
    try { await ensureSchema(env.DB); await refreshFx(env); } catch {}
    const q = await fxQuote(env).catch(() => ({ on: false }));
    if (!q.on) return json({ on: false }, 200, { "cache-control": "no-store" });
    // mp: hay cobro en pesos (Mercado Pago Argentina conectado). Sin eso, quien ve pesos igual paga con Pix en reales.
    const mp = mparEnabled(env) && (await mparRate(env.DB, env).catch(() => 0)) > 0;
    return json({ on: true, cur: curFor(String(request.headers.get("cf-ipcountry") || "").toUpperCase()), rates: q.rates, at: q.market.at, mp }, 200, { "cache-control": "no-store" });
  }
  if (res === "book" && method === "POST") {
    const origin = request.headers.get("origin");
    if (origin && sameOrigin(origin, url) === false) return json({ error: "Origen no permitido", code: "origin" }, 403);
    return id === "cancel" ? publicBookCancel(request, env) : id === "pay" ? publicBookPay(request, env) : id === "mp" ? publicBookMp(request, env) : publicBook(request, env);
  }
  if (res === "book" && id === "status" && method === "GET") return publicBookStatus(url, request, env);
  if (res === "book" && id === "voucher" && method === "GET") return publicVoucher(url, env);
  if (res === "book" && id === "gracias" && method === "GET") return publicThanks(url, env);
  if (res === "pay" && id === "mpar" && method === "POST") return mparWebhook(request, url, env); // lo llama Mercado Pago Argentina
  if (res === "pay" && id === "woovi" && method === "POST") return wooviWebhook(request, env); // lo llama Woovi; se valida consultando su API
  if (res === "pay" && id === "webhook" && method === "POST") return payWebhook(request, url, env); // lo llama Mercado Pago: sin origen ni sesión; se valida por firma + consulta a su API
  return null;
}

// Panel: /api/bookings (listado y estados), /api/slots (cupos por día) y /api/booking-config (reglas del paquete).
export async function manejarReservas({ request, env, url, res, id, method, user }) {
  // Mercado Pago Argentina: si está conectado y la cotización (pesos por real) con la que se cobra desde /es/.
  if (res === "pay-config") {
    try { await ensureSchema(env.DB); } catch { return json({ error: "base no disponible" }, 503); }
    // GET /api/pay-config?check=mp: prueba la clave de Mercado Pago contra su API (solo panel).
    if (method === "GET" && url.searchParams.get("check") === "mp") return json(await mparCheck(env));
    const cfg = async () => {
      const q = await fxQuote(env);
      return { mpar: mparEnabled(env), rate: await mparManualRate(env.DB), pix: pixProvider(env), payee: await pixPayee(env.DB),
        pay_errors: Object.fromEntries(((await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('pay_err_pix','pay_err_mpar')").all()).results || []).map((x) => { try { return [x.key.slice(8), JSON.parse(x.value)]; } catch { return [x.key.slice(8), null]; } })),
        fx: { on: q.cfg.on, active: q.on, margin: q.cfg.margin, manual: q.cfg.manual, market: q.market, rates: q.rates, off_env: String(env.FX_OFF || "") === "1" } };
    };
    if (method === "GET") return json(await cfg());
    if (method === "PUT") {
      // Lo que cambia cuánto y a quién se cobra (cotización, monedas, nombre de la cuenta Pix) lo toca solo un administrador.
      if (user && user.role !== "admin") return json({ error: "Solo un administrador puede cambiar la configuración de cobro." }, 403);
      const b = await request.json().catch(() => ({}));
      // Cada tarjeta del panel manda solo su dato: la cotización de Mercado Pago Argentina o el nombre que se ve en el banco al pagar con Pix.
      if (b.rate !== undefined && !(await setMparRate(env.DB, b.rate))) return json({ error: "Cotización inválida: poné cuántos pesos vale 1 real (ej. 210)." }, 400);
      if (b.payee !== undefined) await setPixPayee(env.DB, b.payee);
      // Monedas por país: encender/apagar, margen, cotización fija a mano y "actualizar ahora".
      if (b.fx !== undefined && !(await setFxCfg(env.DB, b.fx || {}))) return json({ error: "Datos de monedas inválidos: margen entre 0 y 30 %, pesos por real hasta 100000, dólares por real hasta 10." }, 400);
      if (b.fx_refresh) { const r = await refreshFx(env, true); if (!r.ok) return json({ error: "No se pudo actualizar la cotización: " + (r.error || "sin respuesta") }, 502); }
      return json({ ok: true, ...(await cfg()) });
    }
  }
  // Reservas (fase 2): listado con estados, y cambio de estado (pagada / cancelada / reactivar) desde el panel
  if (res === "bookings") {
    const rid = id && /^\d+$/.test(id) ? Number(id) : null;
    if (method === "GET") {
      if (url.searchParams.get("voucher")) return adminVoucher(url, env, "voucher");
      if (url.searchParams.get("link")) return adminVoucher(url, env, "link");
      await expireHolds(env.DB);
      const stats = (await env.DB.prepare("SELECT status, COUNT(*) n FROM bookings WHERE COALESCE(parent_id, 0)=0 GROUP BY status").all()).results;
      // Para el aviso del menú: pendientes + "sin confirmar" (vencidas con salida de hoy en adelante, que nadie atendió).
      if (url.searchParams.get("count")) {
        const unc = (await env.DB.prepare("SELECT COUNT(*) n FROM bookings WHERE status='vencida' AND day>=? AND COALESCE(parent_id, 0)=0").bind(todayBA()).first())?.n || 0;
        return json({ pending: (stats.find((x) => x.status === "pendiente")?.n || 0) + unc, unconfirmed: unc });
      }
      const rows = (await env.DB.prepare(
        `SELECT b.id, b.package_id, b.day, b.time, b.option_name, b.pax, b.name, b.phone, b.message, b.total, b.currency, b.status, b.adults, b.children, b.child_ages, b.created_at, b.updated_at, b.paid_at, (b.payment_ref <> '') AS pix, (b.mpar_ref <> '') AS mpar, b.paid_with,
                CASE WHEN b.status='pendiente' THEN MAX(0, CAST(ROUND((julianday(b.hold_until) - julianday('now')) * 86400) AS INTEGER)) END AS hold_left,
                COALESCE(k.title, '(paquete borrado)') AS package_title, k.slug AS package_slug
         FROM bookings b LEFT JOIN packages k ON k.id = b.package_id WHERE COALESCE(b.parent_id, 0)=0 ORDER BY b.id DESC LIMIT 500`).all()).results;
      // Reservas de paquetes que combinan servicios: el itinerario (las filas de cada servicio) va dentro de la reserva del paquete.
      const ids = rows.map((r) => r.id);
      if (ids.length) {
        const kids = (await env.DB.prepare(`SELECT b.parent_id, b.day, b.time, b.option_name, COALESCE(k.title, '(servicio borrado)') AS title FROM bookings b LEFT JOIN packages k ON k.id=b.package_id WHERE b.parent_id IN (SELECT id FROM bookings WHERE COALESCE(parent_id, 0)=0 ORDER BY id DESC LIMIT 500) ORDER BY b.day, b.time, b.id`).all()).results;
        const by = new Map();
        for (const k of kids) { if (!by.has(k.parent_id)) by.set(k.parent_id, []); by.get(k.parent_id).push({ title: k.title, option: k.option_name || "", day: k.day, time: k.time || "" }); }
        for (const r of rows) if (by.has(r.id)) r.itin = by.get(r.id);
        // Con los servicios que no se reservan por fecha (traslados, etc.): están en el plan del paquete, no tienen fila propia.
        for (const r of rows) if (r.itin) r.itin = await bookingItin(env.DB, r).catch(() => r.itin);
      }
      return json({ bookings: rows, stats, hold_minutes: holdMinutes(env) });
    }
    if (method === "PUT" && rid) {
      const b = await request.json().catch(() => ({}));
      // Corregir el titular (el nombre que sale en el voucher). No cambia el estado ni el cupo.
      if (b.status === undefined && b.name !== undefined) {
        const name = cleanTxt(b.name, 80);
        if (!name) return json({ error: "El titular no puede quedar vacío." }, 400);
        const r = await env.DB.prepare("UPDATE bookings SET name=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(name, rid).run();
        return r.meta?.changes ? json({ ok: true, name }) : json({ error: "No existe la reserva." }, 404);
      }
      // Cambiar la fecha u horario (el voucher se actualiza solo porque sale de la reserva).
      if (b.status === undefined && (b.day !== undefined || b.time !== undefined)) {
        const r = await moveBooking(env.DB, env, rid, { day: b.day !== undefined ? String(b.day) : undefined, time: b.time !== undefined ? String(b.time) : undefined });
        return r.ok ? json({ ok: true, day: r.day, time: r.time }) : json({ error: r.error, code: r.code }, r.status || 400);
      }
      if (!BOOKING_STATUS.includes(b.status) || b.status === "vencida") return json({ error: "Estado inválido" }, 400);
      // Cancelar o marcar a mano como pagada una que tiene un cobro generado (Pix o Mercado Pago) y sin pagar: primero se pregunta si justo pagó,
      // y después se anula el cobro (seguía sirviendo hasta 35 min: el cliente podía pagar una reserva cancelada, o pagar dos veces).
      let cobro = null;
      if (b.status !== "pendiente") {
        const cur = await env.DB.prepare("SELECT status, payment_ref, mpar_ref, mpar_pref, paid_at FROM bookings WHERE id=?").bind(rid).first();
        if (cur && (cur.payment_ref || cur.mpar_ref) && !cur.paid_at && cur.status !== "pagada") {
          if ((await yaPago(env, cur)).paid) return b.status === "pagada" ? json({ ok: true }) : json({ error: "Esta reserva acaba de figurar como pagada: el pago entró recién. Si igual querés cancelarla, tocá Cancelar de nuevo y devolvé el pago." }, 409);
          cobro = cur;
        }
      }
      const r = await setBookingStatus(env.DB, env, rid, b.status);
      if (r.ok && cobro) await Promise.all([cancelPix(env, cobro.payment_ref), cancelMpar(env, cobro.mpar_pref)]);
      // Marcada a mano: queda la fecha del pago (sale en el voucher) y que no entró por la web. Si fue un error y vuelve a pendiente, se borra.
      if (r.ok && b.status === "pagada") await env.DB.prepare("UPDATE bookings SET paid_at=CURRENT_TIMESTAMP, paid_with='manual' WHERE id=? AND COALESCE(paid_at,'')=''").bind(rid).run();
      if (r.ok && b.status === "pendiente") await env.DB.prepare("UPDATE bookings SET paid_at='', paid_with='' WHERE id=? AND paid_with='manual'").bind(rid).run();
      return r.ok ? json({ ok: true }) : json({ error: r.error }, r.status || 400);
    }
    if (method === "DELETE" && rid) {
      // Una reserva pagada no se borra desde el panel (es un registro de venta): primero hay que cancelarla.
      // Tampoco una que el cliente está pagando ahora: el pago entraría sin reserva a la que corresponda.
      const viva = await env.DB.prepare("SELECT 1 FROM bookings WHERE id=? AND status='pendiente' AND hold_until > datetime('now') AND (COALESCE(payment_ref,'')<>'' OR COALESCE(mpar_ref,'')<>'')").bind(rid).first();
      if (viva) return json({ error: "El cliente tiene un pago abierto en esta reserva. Cancelala primero (así se anula el cobro) y después borrala." }, 409);
      const r = await env.DB.prepare("DELETE FROM bookings WHERE id=? AND status<>'pagada'").bind(rid).run();
      if (r.meta?.changes) await env.DB.prepare("DELETE FROM bookings WHERE parent_id=?").bind(rid).run(); // los servicios de un paquete se van con él
      return r.meta?.changes ? json({ ok: true }) : json({ error: "No se puede borrar: no existe o está pagada (cancelala primero)." }, 409);
    }
    return json({ error: "Método no permitido" }, 405);
  }

  // Disponibilidad y cupos por paquete (calendario del panel)
  if (res === "slots") {
    const pid = Number(url.searchParams.get("package_id") || (await request.clone().json().catch(() => ({}))).package_id);
    const p = pid && (await env.DB.prepare("SELECT * FROM packages WHERE id=?").bind(pid).first());
    if (!p) return json({ error: "No existe el paquete" }, 404);
    if (method === "GET") {
      const q = url.searchParams.get("month"), month = isMonth(q) ? q : todayBA().slice(0, 7);
      const st = await monthState(env.DB, p, month);
      const c = st.cfg;
      // Reservas que hoy ocupan cupo (pagadas y pendientes con retención vigente), para el detalle por día del panel.
      const res = (await env.DB.prepare("SELECT id, day, time, pax, adults, children, child_ages, name, phone, status, COALESCE(parent_id, 0) AS parent_id, (SELECT k.title FROM bookings pb JOIN packages k ON k.id=pb.package_id WHERE pb.id=bookings.parent_id) AS via FROM bookings WHERE package_id=? AND day BETWEEN ? AND ? AND (status='pagada' OR (status='pendiente' AND hold_until > datetime('now'))) ORDER BY day, id").bind(p.id, `${month}-01`, `${month}-31`).all()).results;
      return json({ month, today: st.today, res, config: { enabled: c.enabled, min_pax: c.min_pax, max_pax: c.max_pax, capacity: c.capacity, weekdays: c.weekdays, advance: c.advance, advance_hours: c.advanceHours, horizon: c.horizon, pay: c.pay, time_flag: c.timeFlag, by_time: c.byTime, times: c.times, time_rows: baseTimes(p), opt_times: optionsOf(p).map((o) => ({ name: o.name, times: o.times.join(", ") })) }, days: st.days });
    }
    if (method === "PUT") {
      const b = await request.json().catch(() => ({}));
      const today = todayBA(), last = addDays(today, 900);
      const dates = [...new Set((Array.isArray(b.dates) ? b.dates : []).map(String).filter((d) => isDay(d) && d >= today && d <= last))].slice(0, 62);
      if (!dates.length) return json({ error: "Elegí al menos un día (no vale el pasado)." }, 400);
      // Cerrar o abrir un solo horario de esos días (tabla availability_slots). No toca las reservas que ya tiene.
      if (b.action === "close_time" || b.action === "open_time") {
        const t = normTime(b.time);
        if (!timesOf(p).some((r) => r[0] === t)) return json({ error: "Ese horario no está en la ficha del paquete." }, 400);
        const stmts = b.action === "close_time"
          ? dates.map((d) => env.DB.prepare("INSERT INTO availability_slots (package_id, day, time, closed) VALUES (?,?,?,1) ON CONFLICT(package_id, day, time) DO UPDATE SET closed=1").bind(p.id, d, t))
          : dates.map((d) => env.DB.prepare("DELETE FROM availability_slots WHERE package_id=? AND day=? AND time=?").bind(p.id, d, t));
        await env.DB.batch(stmts);
        return json({ ok: true, n: dates.length });
      }
      const cap = Math.round(Number(b.capacity));
      let sql, extra = [];
      if (b.action === "close") sql = "INSERT INTO availability (package_id, day, closed, capacity) VALUES (?,?,1,NULL) ON CONFLICT(package_id, day) DO UPDATE SET closed=1, capacity=NULL";
      else if (b.action === "open") sql = "INSERT INTO availability (package_id, day, closed, capacity) VALUES (?,?,0,NULL) ON CONFLICT(package_id, day) DO UPDATE SET closed=0";
      else if (b.action === "capacity") {
        if (!Number.isFinite(cap) || cap < 0 || cap > 9999) return json({ error: "El cupo debe estar entre 0 y 9999." }, 400);
        sql = "INSERT INTO availability (package_id, day, closed, capacity) VALUES (?,?,0,?) ON CONFLICT(package_id, day) DO UPDATE SET closed=0, capacity=excluded.capacity";
        extra = [cap];
      } else if (b.action === "clear") sql = "DELETE FROM availability WHERE package_id=? AND day=?";
      else return json({ error: "Acción inválida" }, 400);
      await env.DB.batch(dates.map((d) => env.DB.prepare(sql).bind(p.id, d, ...extra)));
      return json({ ok: true, n: dates.length });
    }
    return json({ error: "Método no permitido" }, 405);
  }

  // Reglas de reserva de un paquete (activar, personas por reserva, cupo diario, días de la semana, anticipación)
  if (res === "booking-config" && method === "PUT" && id && /^\d+$/.test(id)) {
    const b = await request.json().catch(() => ({}));
    const wd = parseWeekdays(Array.isArray(b.weekdays) ? b.weekdays.join(",") : b.weekdays);
    if (Number(b.booking_enabled) === 1 && !wd.length) return json({ error: "Marcá al menos un día de la semana." }, 400);
    const c = bookingConfig({ ...b, weekdays: wd.join(",") });
    if (Number(b.min_pax) > Number(b.max_pax)) return json({ error: "El mínimo de personas no puede superar al máximo." }, 400);
    // Horarios de salida (editor visual de Disponibilidad). Si el panel los manda, reemplazan meta.times; el resto de la ficha no se toca.
    // Si no manda "times" (panel viejo u otra pantalla), los horarios actuales se conservan.
    const pid = Number(id);
    const row = await env.DB.prepare("SELECT meta FROM packages WHERE id=?").bind(pid).first();
    if (!row) return json({ error: "No existe el paquete" }, 404);
    const sentTimes = Array.isArray(b.times);
    const times = sentTimes ? normTimes(b.times) : baseTimes(row);
    // Horario propio de cada opción (ej. Jantar 20:00, Somente Show 22:00): se guarda en la opción (meta.options[i][4]).
    const meta0 = parseMeta(row.meta), sentOpt = Array.isArray(b.opt_times) && Array.isArray(meta0.options);
    if (sentOpt) {
      const by = new Map(b.opt_times.map((x) => [String((x && x.name) || "").trim().toLowerCase(), String((x && x.times) || "")]));
      const bad = [];
      meta0.options = meta0.options.map((o) => {
        if (!Array.isArray(o) || !by.has(String(o[0] || "").trim().toLowerCase())) return o;
        const raw = by.get(String(o[0]).trim().toLowerCase()), parts = raw.split(/[,;\s]+/).filter(Boolean), ok = [...new Set(parts.map(normTime).filter(Boolean))].sort();
        if (parts.length !== parts.map(normTime).filter(Boolean).length) bad.push(o[0]);
        const n = o.slice(0, 4); while (n.length < 4) n.push("");
        return ok.length ? [...n, ok.join(", ")] : n;
      });
      if (bad.length) return json({ error: `Revisá el horario de ${bad.join(", ")}: usá el formato 20:00 (si son varios, separalos con coma).` }, 400);
    }
    const optT = (sentOpt ? meta0.options : Array.isArray(meta0.options) ? meta0.options : []).flatMap((o) => (Array.isArray(o) && o[4] ? String(o[4]).split(/,\s*/) : []));
    const allTimes = [...new Set([...times.map((t) => t[0]), ...optT])];
    if (sentTimes && b.times.length && !times.length) return json({ error: "Ningún horario es válido. Usá el formato 09:00 (de 00:00 a 23:59)." }, 400);
    // Reservar por horario: solo si el producto tiene horarios cargados (los que llegan ahora o los que ya tenía). Si el panel no manda el campo, se conserva el valor actual.
    const tb = b.time_booking === undefined ? null : Number(b.time_booking) === 1 ? 1 : 0;
    if (tb === 1 && !allTimes.length) return json({ error: "Para reservar por horario primero cargá los horarios de salida (sección “Horarios de salida”)." }, 400);
    // Si se apaga el modo por horario y los horarios se borran a la vez, no dejamos un "time_booking" prendido sin horarios: el motor lo ignora, pero el panel lo mostraría tildado.
    const tbSave = sentTimes && !allTimes.length && tb === null ? 0 : tb;
    // Horas de anticipación: si el panel no manda el campo (versión vieja en caché), se conserva el valor actual.
    const advH = b.min_advance_hours === undefined ? null : c.advanceHours;
    const stmts = [env.DB.prepare("UPDATE packages SET booking_enabled=?, min_pax=?, max_pax=?, daily_capacity=?, weekdays=?, min_advance_days=?, min_advance_hours=COALESCE(?, min_advance_hours), horizon_days=?, pay_mode=?, time_booking=COALESCE(?, time_booking), updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(c.enabled ? 1 : 0, c.min_pax, c.max_pax, c.capacity, c.weekdays.join(","), c.advance, advH, c.horizon, c.enabled ? c.pay : "whatsapp", tbSave, pid)];
    if (sentTimes || sentOpt) stmts.push(env.DB.prepare("UPDATE packages SET meta=? WHERE id=?").bind(JSON.stringify({ ...meta0, ...(sentTimes ? { times } : {}) }), pid));
    // Reservas futuras que quedaron en un horario que ya no existe: siguen valiendo, pero conviene avisar para moverlas desde Reservas.
    let orphans = 0;
    if (sentTimes) {
      const keep = allTimes;
      orphans = Number((await env.DB.prepare(`SELECT COUNT(*) n FROM bookings WHERE package_id=? AND day>=? AND time<>'' ${keep.length ? `AND time NOT IN (${keep.map(() => "?").join(",")})` : ""} AND (status='pagada' OR (status='pendiente' AND hold_until > datetime('now')))`).bind(pid, todayBA(), ...keep).first())?.n) || 0;
    }
    await env.DB.batch(stmts); // el paquete existe (se leyó arriba), así que el UPDATE siempre aplica
    return json({ ok: true, times: times.length, orphans });
  }
  return null;
}
