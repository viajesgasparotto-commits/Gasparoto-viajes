// Monedas por país (functions/lib/fx.js + public/assets/moneda.js): apagado no cambia nada; encendido, cotización con margen,
// moneda por país, Mercado Pago para visitas desde Argentina y la conversión en pantalla. Sin red: fetch simulado.
// Uso: npm run test:fx   (Node 22+)
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { onRequest as api } from "../functions/api/[[path]].js";
import { fxQuote, refreshFx, curFor, FX_SRC } from "../functions/lib/fx.js";
import { mparRate } from "../functions/lib/mpar.js";
import { addDays, todayBA } from "../functions/lib/booking.js";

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
const env = { DB: d1(), ADMIN_PASSWORD: "clave-general-123", SITE_URL: "https://gasparottoviajes.com", MPAR_ACCESS_TOKEN: "AR-TOKEN" };
let market = { ARS: 300, USD: 0.18 }, srcCalls = 0, srcFail = false, prefs = 0;
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.endsWith("/checkout/preferences")) { prefs++; return Response.json({ id: "pref-" + prefs, init_point: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-" + prefs }); }
  if (u === FX_SRC) { srcCalls++; if (srcFail) throw new Error("sin red"); return Response.json({ result: "success", base_code: "BRL", rates: { BRL: 1, ...market } }); }
  return new Response("{}", { status: 500 });
};
let ip = 0;
async function call(method, path, body, { cookie, headers = {} } = {}) {
  const h = { "content-type": "application/json", "cf-connecting-ip": "10.7." + (ip++ % 250) + ".1", ...headers };
  if (cookie) h.cookie = cookie;
  const r = await api({ request: new Request("https://gasparottoviajes.com/api/" + path, { method, headers: h, body: body && JSON.stringify(body) }), env, params: { path: path.split("?")[0].split("/") }, waitUntil: () => {} });
  const ck = (r.headers.get("set-cookie") || "").match(/gv_admin=([\w.]+)/)?.[1];
  const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, cookie: ck ? "gv_admin=" + ck : "" };
}
const admin = (await call("POST", "login", { password: "clave-general-123" })).cookie;
await call("GET", "categories", null, { cookie: admin });

// 1) Apagado por defecto: /api/fx dice off y Mercado Pago sigue con la cotización manual (solo en español)
let r = await call("GET", "fx", null, { headers: { "cf-ipcountry": "AR" } });
assert.deepEqual(r.data, { on: false });
assert.equal((await fxQuote(env)).on, false);
assert.equal(await mparRate(env.DB, env), 0, "sin cotización manual ni monedas: 0, como siempre");
console.log("✓ apagado por defecto: la web no cambia");

// 2) Panel: encender con margen 4%; la cotización se baja sola y se aplica el margen
r = await call("PUT", "pay-config", { fx: { on: true, margin: 4 } }, { cookie: admin });
assert.equal(r.status, 200);
r = await call("GET", "fx", null, { headers: { "cf-ipcountry": "AR" } });
assert.equal(r.data.on, true); assert.equal(r.data.cur, "ARS");
assert.equal(r.data.rates.ARS, 312); assert.equal(r.data.rates.USD, 0.1872);
assert.equal((await call("GET", "fx", null, { headers: { "cf-ipcountry": "BR" } })).data.cur, "BRL");
assert.equal((await call("GET", "fx", null, { headers: { "cf-ipcountry": "CL" } })).data.cur, "USD");
assert.equal(curFor(""), "USD");
assert.equal(srcCalls, 1, "la cotización se pide una vez y se guarda 12 h");
assert.equal(await mparRate(env.DB, env), 312, "Mercado Pago cobra con la misma cotización que se ve");
assert.equal(await mparRate(env.DB), 0, "sin env: la manual de siempre");
console.log("✓ encendido: margen 4% sobre el mercado (300 → 312 pesos, 0,18 → 0,1872 dólares) y moneda por país");

// 3) Cotización a mano, errores y saltos sospechosos
assert.equal((await call("PUT", "pay-config", { fx: { margin: 50 } }, { cookie: admin })).status, 400);
r = await call("PUT", "pay-config", { fx: { manual: { ARS: 330 } } }, { cookie: admin });
assert.equal(r.data.fx.rates.ARS, 330); assert.equal(r.data.fx.rates.USD, 0.1872);
await call("PUT", "pay-config", { fx: { manual: { ARS: 0 } } }, { cookie: admin });
market = { ARS: 900, USD: 0.18 };
assert.equal((await call("PUT", "pay-config", { fx_refresh: 1 }, { cookie: admin })).status, 502, "un salto de 3x no se toma");
assert.equal((await fxQuote(env)).market.ARS, 300);
market = { ARS: 305, USD: 0.181 }; srcFail = true;
assert.equal((await refreshFx(env, true)).ok, false); assert.equal((await fxQuote(env)).market.ARS, 300, "si la fuente falla, queda la anterior");
srcFail = false;
assert.equal((await call("PUT", "pay-config", { fx_refresh: 1 }, { cookie: admin })).data.fx.market.ARS, 305);
assert.equal((await call("GET", "pay-config", null)).status, 401, "el panel pide sesión");
console.log("✓ cotización a mano, límites, saltos sospechosos y fuente caída");

// 4) Reserva: quien entra desde Argentina en portugués recibe Mercado Pago en pesos; desde Brasil, no
await env.DB.prepare("INSERT INTO packages (slug,title,category,price,published,booking_enabled,pay_mode,min_pax,max_pax,daily_capacity,weekdays,min_advance_days,horizon_days) VALUES ('tango','Tango','show','R$ 250',1,1,'pix',1,6,20,'0,1,2,3,4,5,6',1,90)").run();
const pid = (await env.DB.prepare("SELECT id FROM packages WHERE slug='tango'").first()).id;
const day = addDays(todayBA(), 5);
const book = (pais, lang, phone) => call("POST", "book", { package_id: pid, slug: "tango", date: day, pax: 2, name: "Ana", phone, lang }, { headers: { "cf-ipcountry": pais, origin: "https://gasparottoviajes.com" } });
r = await book("AR", "pt-BR", "+54 11 5555 0001");
assert.equal(r.status, 200, JSON.stringify(r.data));
const ars = Math.ceil(500 * (await fxQuote(env)).rates.ARS);
assert.equal(r.data.mp, ars, "R$ 500 en pesos con la cotización de pantalla");
r = await book("BR", "pt-BR", "+55 11 5555 0002");
assert.equal(r.data.mp, 0, "desde Brasil: solo Pix");
r = await call("POST", "book", { package_id: pid, slug: "tango", date: day, pax: 2, name: "Ana", phone: "+55 11 5555 0004", lang: "pt-BR", cur: "ARS" }, { headers: { "cf-ipcountry": "BR", origin: "https://gasparottoviajes.com" } });
assert.equal(r.data.mp, ars, "eligió ver pesos: se le ofrece Mercado Pago aunque entre desde Brasil");
assert.equal((await call("GET", "fx", null, { headers: { "cf-ipcountry": "AR" } })).data.mp, true, "/api/fx avisa que hay cobro en pesos");
await call("PUT", "pay-config", { fx: { on: false } }, { cookie: admin });
r = await book("AR", "pt-BR", "+54 11 5555 0003");
assert.equal(r.data.mp, 0, "apagado: Mercado Pago solo desde el sitio en español, como antes");
assert.deepEqual((await call("GET", "fx")).data, { on: false });
env.FX_OFF = "1"; await call("PUT", "pay-config", { fx: { on: true } }, { cookie: admin });
assert.deepEqual((await call("GET", "fx")).data, { on: false }, "FX_OFF=1 apaga todo sin tocar el panel");
delete env.FX_OFF;
console.log("✓ Mercado Pago para visitas desde Argentina en cualquier idioma, solo con monedas encendidas");

// 5) Conversión en pantalla (public/assets/moneda.js) con un DOM mínimo
{
  const code = readFileSync(new URL("../public/assets/moneda.js", import.meta.url), "utf8");
  const mkText = (v, parent) => ({ nodeType: 3, nodeValue: v, parentElement: parent });
  const el = (sel = "") => ({ closest: (s) => (sel && s.split(",").includes(sel) ? {} : null) });
  const card = el(), form = el("form");
  const nodes = [mkText("A partir de R$ 1.250,00 por pessoa", card), mkText("Total R$ 500", form), mkText("Sem preço", card), mkText("De R$ 200 por R$ 150", card)];
  const body = { appendChild() {} };
  const ctx = {
    window: { __GV: { lang: "es" } }, location: { pathname: "/paquetes/tango/" }, sessionStorage: { getItem: () => null, setItem() {} },
    localStorage: { getItem: () => null, setItem() {} }, NodeFilter: { SHOW_TEXT: 4 }, Intl, Math, Number, String, JSON, Date, setTimeout, clearTimeout,
    MutationObserver: class { observe() {} },
    document: { readyState: "complete", body, createElement: () => ({ setAttribute() {}, appendChild() {}, addEventListener() {} }),
      createTreeWalker: () => { let i = 0; return { nextNode: () => nodes[i++] || null }; } },
    fetch: async () => ({ ok: true, json: async () => ({ on: true, cur: "ARS", rates: { BRL: 1, ARS: 312, USD: 0.1872 } }) }),
  };
  // En portugués arranca en reales aunque la visita entre desde Argentina
  for (const lang of ["pt-BR", "pt"]) { const w = { __GV: { lang } }; vm.runInNewContext(code, { ...ctx, window: w }); await new Promise((ok) => setTimeout(ok, 20)); assert.equal(w.__GVFX.cur, "BRL"); assert.equal(nodes[0].nodeValue, "A partir de R$ 1.250,00 por pessoa"); }
  vm.runInNewContext(code, ctx);
  await new Promise((ok) => setTimeout(ok, 20));
  assert.equal(nodes[0].nodeValue, "A partir de $ 390.000 por pessoa");
  assert.equal(nodes[1].nodeValue, "Total R$ 500", "el formulario de reserva no se toca");
  assert.equal(nodes[3].nodeValue, "De $ 62.400 por $ 46.800");
  console.log("✓ en pantalla: R$ 1.250,00 → $ 390.000, el formulario de reserva queda en reales");
}

// 6) Gaspi: con monedas encendidas sabe la cotización y en qué moneda hablarle a cada país; reservando para un número de
// Argentina manda el enlace de Mercado Pago (no el Pix). Apagado, el prompt no menciona monedas.
{
  const { systemPrompt } = await import("../functions/lib/asistente.js");
  const { reservar } = await import("../functions/lib/herramientas.js");
  await call("PUT", "pay-config", { fx: { on: false } }, { cookie: admin });
  const sinMp = { ...env, MPAR_ACCESS_TOKEN: "" };
  let sp = await systemPrompt(sinMp, { contact: "5491155550001" });
  assert.ok(!/MONEDAS|MERCADO PAGO|PAÍS del número/.test(sp), "apagado y sin Mercado Pago: nada de monedas");
  await call("PUT", "pay-config", { fx: { on: true } }, { cookie: admin });
  sp = await systemPrompt(sinMp, { contact: "5491155550001" });
  assert.ok(/NO se puede cobrar en pesos/.test(sp) && !/MERCADO PAGO \(/.test(sp), "monedas encendidas sin Mercado Pago: no promete pesos");
  await call("PUT", "pay-config", { fx: { on: false } }, { cookie: admin });
  await call("PUT", "pay-config", { fx: { on: true } }, { cookie: admin });
  const A = (await fxQuote(env)).rates.ARS;
  sp = await systemPrompt(env, { contact: "5491155550001" });
  assert.ok(sp.includes(`1 real = ${A} pesos argentinos`) && /MERCADO PAGO/.test(sp));
  assert.ok(/PAÍS del número de WhatsApp: Argentina/.test(sp));
  assert.ok(/PAÍS del número de WhatsApp: Brasil/.test(await systemPrompt(env, { contact: "5511999990000" })));
  assert.ok(/PAÍS del número de WhatsApp: otro país/.test(await systemPrompt(env, { contact: "56912345678" })));
  // Reserva por chat de un argentino: enlace de Mercado Pago en pesos
  await env.DB.prepare("INSERT INTO ia_chats (channel, contact, name) VALUES ('whatsapp','5491155550001','Lu')").run();
  const chatId = (await env.DB.prepare("SELECT id FROM ia_chats WHERE contact='5491155550001'").first()).id;
  const M = `producto: tango | fecha: ${day} | adultos: 2 | nombre: Lu Pérez`;
  let x = await reservar(env, M, { contact: "5491155550001", chatId });
  assert.match(x.texto, /PROPUESTA/);
  await new Promise((ok) => setTimeout(ok, 5));
  x = await reservar(env, M, { contact: "5491155550001", chatId, inicio: Date.now(), ultimo: "sí, dale", previo: "Tango el lunes para 2, total R$ 500. ¿Confirmás?" });
  assert.ok(x.id && /^https:\/\/www\.mercadopago\.com\.ar\//.test(x.mp), x.texto);
  assert.ok(!x.pix && /ENLACE DE PAGO de Mercado Pago/.test(x.texto));
  assert.ok(x.texto.includes(Math.ceil(500 * A).toLocaleString("es-AR")), "monto en pesos con la cotización de hoy");
  console.log("✓ Gaspi: cotización y moneda por país en el prompt; a un número de Argentina le manda el enlace de Mercado Pago");
}

// 7) Fuente caída o saltos grandes: sin pedir la cotización en cada visita, la devaluación real se confirma sola y un dato viejo no se usa
{
  const put = (k, v) => env.DB.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(k, v).run();
  const get = async (k) => (await env.DB.prepare("SELECT value FROM settings WHERE key=?").bind(k).first())?.value;
  await call("PUT", "pay-config", { fx: { on: true, margin: 0, manual: { ARS: 0, USD: 0 } } }, { cookie: admin });
  await put("fx_rates", JSON.stringify({ ARS: 300, USD: 0.18, at: Date.now() - 13 * 3600e3 })); // vencida (más de 12 h)
  await put("fx_try", "0"); await put("fx_cand", "{}");
  srcFail = true; let n0 = srcCalls;
  await refreshFx(env); await refreshFx(env); await refreshFx(env);
  assert.equal(srcCalls - n0, 1, "con la fuente caída se intenta una vez cada 30 min, no en cada visita");
  srcFail = false;
  // Devaluación: 300 → 450 (+50%). El primer intento la guarda como candidata; el segundo, 30 min después, la confirma.
  market = { ARS: 450, USD: 0.18 }; await put("fx_try", "0");
  let x = await refreshFx(env); assert.equal(x.ok, false); assert.equal((await fxQuote(env)).market.ARS, 300);
  const cand = JSON.parse(await get("fx_cand")); assert.equal(cand.ARS, 450);
  await put("fx_cand", JSON.stringify({ ...cand, at: Date.now() - 31 * 60e3 })); await put("fx_try", "0");
  market = { ARS: 452, USD: 0.18 }; x = await refreshFx(env);
  assert.equal(x.ok, true); assert.equal((await fxQuote(env)).market.ARS, 452, "la devaluación confirmada entra sola");
  // Un dato roto que no se repite no entra: 452 → 2000, y en el intento siguiente vuelve a 455.
  await put("fx_rates", JSON.stringify({ ARS: 452, USD: 0.18, at: Date.now() - 13 * 3600e3 })); await put("fx_try", "0");
  market = { ARS: 2000, USD: 0.18 }; await refreshFx(env);
  await put("fx_try", "0"); market = { ARS: 455, USD: 0.18 }; x = await refreshFx(env);
  assert.equal(x.ok, true); assert.equal((await fxQuote(env)).market.ARS, 455);
  // Cotización de más de 3 días: no se muestra ni se cobra en pesos (salvo cotización a mano)
  await put("fx_rates", JSON.stringify({ ARS: 455, USD: 0.18, at: Date.now() - 4 * 864e5 })); await put("fx_try", String(Date.now()));
  assert.equal((await fxQuote(env)).on, false, "dato viejo: la web vuelve a reales");
  assert.equal(await mparRate(env.DB, env), 0, "y Mercado Pago no cobra con un dato viejo");
  await call("PUT", "pay-config", { fx: { manual: { ARS: 460, USD: 0.2 } } }, { cookie: admin });
  assert.equal((await fxQuote(env)).rates.ARS, 460, "con cotización a mano sigue andando");
  console.log("✓ fuente caída: un intento cada 30 min; devaluación confirmada entra sola; dato roto no; dato de más de 3 días no se usa");
}
