// Fallos encontrados en la revisión del 29/12/2026: cada bloque reproduce uno. Uso: npm run test:solido
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ensureSchema } from "../functions/lib/schema.js";
import { cheapestOption, optionsOf, parseMeta } from "../functions/lib/ficha.js";
import { addDays, createBooking, monthState, todayBA } from "../functions/lib/booking.js";
import { bundleItems, bundleStart, loadParts } from "../functions/lib/bundle.js";
import { conciliarPix, createPix, syncPayment } from "../functions/lib/pix.js";
import { reintentos, seguimientos, systemPrompt, recibir, resetCatalogo } from "../functions/lib/asistente.js";
import { onRequest as api } from "../functions/api/[[path]].js";

let consultas = 0; // Cloudflare (plan gratis) corta a las 50 consultas por pedido; un batch cuenta como una
const db = new DatabaseSync(":memory:");
const mk = (sql, a = []) => ({ bind: (...x) => mk(sql, x), _r: () => { if (/^\s*SELECT/i.test(sql)) return { results: db.prepare(sql).all(...a) }; const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }, run: async function () { consultas++; return this._r(); }, first: async () => { consultas++; return db.prepare(sql).get(...a) ?? null; }, all: async () => { consultas++; return { results: db.prepare(sql).all(...a) }; } });
const DB = { prepare: (s) => mk(s), batch: async (l) => { consultas++; return l.map((x) => x._r()); } };
await ensureSchema(DB);
const env = { DB, GEMINI_API_KEY: "g", WOOVI_APP_ID: "app", SITE_URL: "https://x.test", SITE_LANG: "pt-BR", ADMIN_PASSWORD: "clave-general-123", IA_ESPERA_MS: "0", GEMINI_MODELO_RESPALDO: "" };
let cookie = "";
const okr = (r) => { assert.ok(r.status < 300, JSON.stringify(r)); return r; };
const call = async (method, path, body) => { const r = await api({ request: new Request("https://x.test/api/" + path, { method, headers: { "content-type": "application/json", cookie, "cf-connecting-ip": "10.1.1.1" }, body: body && JSON.stringify(body) }), env, params: { path: path.split("?")[0].split("/") } }); const c = r.headers.get("set-cookie"); if (c) cookie = c.split(";")[0]; return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
await call("POST", "login", { password: "clave-general-123" });
await call("GET", "categories"); await call("POST", "categories", { kind: "packages", slug: "buenos-aires", label: "Buenos Aires" });
const nueva = (slug, o = {}) => { const k = { slug, title: slug, category: "buenos-aires", price: "R$ 100", published: 1, meta: "{}", booking_enabled: 1, min_pax: 1, max_pax: 8, daily_capacity: 20, weekdays: "0,1,2,3,4,5,6", min_advance_days: 1, horizon_days: 90, pay_mode: "pix", ...o }; return Number(db.prepare(`INSERT INTO packages (${Object.keys(k)}) VALUES (${Object.keys(k).map(() => "?")})`).run(...Object.values(k)).lastInsertRowid); };
const fila = (t, id) => db.prepare(`SELECT * FROM ${t} WHERE id=?`).get(id);
const dia = addDays(todayBA(), 3), fallos = [];
const caso = async (n, f) => { try { await f(); console.log("✓ " + n); } catch (e) { fallos.push(n); console.log("✗ " + n + "\n    " + e.stack.slice(0, 900)); } };

// Woovi simulado
const cobros = new Map(); let AI = [], dichoIA = "";
globalThis.fetch = async (url, init = {}) => {
  const u = String(url), m = init.method || "GET";
  if (u.includes("woovi")) {
    const ref = decodeURIComponent((u.match(/charge\/(gv-[^/?]+)/) || [])[1] || "");
    if (m === "POST") { const b = JSON.parse(init.body); if (cobros.has(b.correlationID)) return Response.json({ error: "correlationID já existe" }, { status: 400 }); cobros.set(b.correlationID, { correlationID: b.correlationID, status: "ACTIVE", value: b.value, brCode: "00020126" + b.correlationID }); return Response.json({ charge: cobros.get(b.correlationID), brCode: "00020126" + b.correlationID }); }
    if (m === "DELETE") { cobros.delete(ref); return Response.json({ status: "OK" }); }
    return cobros.has(ref) ? Response.json({ charge: cobros.get(ref) }) : new Response("{}", { status: 404 });
  }
  if (u.includes("generativelanguage")) { dichoIA = init.body; return Response.json({ candidates: [{ content: { parts: [{ text: AI.shift() || "Tudo bem! Para qual dia?" }] }, finishReason: "STOP" }] }); }
  return new Response("{}", { status: 404 });
};
const reservaDe = async (slug, tel, o = {}) => { const p = db.prepare("SELECT * FROM packages WHERE slug=?").get(slug); const r = await createBooking(DB, env, p, { day: dia, pax: 2, adults: 2, name: "Ana", phone: tel, ...o }); assert.ok(r.ok, r.error); return fila("bookings", r.id); };

await caso("la tarifa de niño nunca es la opción de entrada ni el precio 'desde'", async () => {
  const o = (l) => optionsOf({ meta: JSON.stringify({ options: l }) });
  assert.equal(cheapestOption(o([["Adulto – navegação", "R$ 883,34"], ["Criança – navegação", "R$ 443,34"]])).name, "Adulto – navegação");
  assert.equal(cheapestOption(o([["Regular adulto – por pessoa", "R$ 363,34"], ["Regular criança (2–8) – por pessoa", "R$ 293,34"]])).name, "Regular adulto – por pessoa");
  assert.equal(cheapestOption(o([["Adulto", "R$ 50"], ["Niño", "R$ 20"]])).name, "Adulto");
  assert.equal(cheapestOption(o([["2 adultos + 1 criança", "R$ 300"], ["Família", "R$ 400"]])).name, "2 adultos + 1 criança", "una opción con adultos sí cuenta");
  assert.equal(cheapestOption(o([["Criança", "R$ 20"]])).name, "Criança");
  const id = nueva("barco", { meta: JSON.stringify({ options: [["Adulto", "R$ 800"], ["Criança", "R$ 400"]] }) });
  okr(await call("PUT", "packages/" + id, { excerpt: "Navegação" })); assert.equal(fila("packages", id).price, "R$ 800");
});

await caso("cancelar una reserva sin pagar desde el panel anula también el código Pix", async () => {
  nueva("city"); const b = await reservaDe("city", "551191"+"0000001"), x = await createPix(DB, env, b, { title: "City" }); assert.ok(cobros.has(x.ref));
  assert.equal((await call("PUT", "bookings/" + b.id, { status: "cancelada" })).status, 200); assert.ok(!cobros.has(x.ref), "el código seguía vivo");
});
await caso("si el cliente acaba de pagar, el panel avisa en vez de cancelar a ciegas", async () => {
  const b = await reservaDe("city", "5511910000002"), x = await createPix(DB, env, b, { title: "City" }); cobros.get(x.ref).status = "COMPLETED";
  assert.equal((await call("PUT", "bookings/" + b.id, { status: "cancelada" })).status, 409); assert.equal(fila("bookings", b.id).status, "pagada");
});
await caso("un aviso repetido no revive una reserva pagada que el equipo canceló", async () => {
  const b = await reservaDe("city", "5511910000003"), x = await createPix(DB, env, b, { title: "City" }); cobros.get(x.ref).status = "COMPLETED";
  assert.ok((await syncPayment(DB, env, x.ref)).paid); await call("PUT", "bookings/" + b.id, { status: "cancelada" }); await syncPayment(DB, env, x.ref);
  assert.equal(fila("bookings", b.id).status, "cancelada");
});
await caso("si se cortó al crear el Pix, el segundo intento recupera el mismo código", async () => {
  const b = await reservaDe("city", "5511910000004"), x = await createPix(DB, env, b, { title: "City" });
  db.prepare("UPDATE bookings SET payment_ref='', pix_code='' WHERE id=?").run(b.id); // como si la respuesta no hubiera llegado
  const y = await createPix(DB, env, fila("bookings", b.id), { title: "City" }); assert.equal(y.code, x.code); assert.equal(fila("bookings", b.id).payment_ref, x.ref);
});
await caso("quien ya pagó y toca 'liberar' ve la reserva pagada, no cancelada", async () => {
  for (const avisado of [false, true]) {
    const b = await reservaDe("city", "551191000001" + Number(avisado)), x = await createPix(DB, env, b, { title: "City" }); cobros.get(x.ref).status = "COMPLETED"; if (avisado) await syncPayment(DB, env, x.ref);
    assert.equal((await call("POST", "book/cancel", { id: b.id, token: b.token })).paid, true); assert.equal(fila("bookings", b.id).status, "pagada");
  }
  assert.ok((await (await import("node:fs/promises")).readFile(new URL("../public/assets/consent.js", import.meta.url), "utf8")).includes("html.gvbk-lock #gv-consent"), "el aviso de cookies no tapa la reserva en el celular");
});
await caso("si pagó y la reserva quedó cancelada sin saberlo, la pasada automática encuentra el pago", async () => {
  const b = await reservaDe("city", "5511910000005"), x = await createPix(DB, env, b, { title: "City" }); cobros.get(x.ref).status = "COMPLETED";
  db.prepare("UPDATE bookings SET status='cancelada', created_at=datetime('now','-10 minutes') WHERE id=?").run(b.id); await conciliarPix(DB, env); assert.equal(fila("bookings", b.id).status, "pagada");
});

await caso("cambiar la dirección de un servicio no lo saca de los paquetes", async () => {
  const s = nueva("tango-viejo"), k = nueva("combo", { meta: JSON.stringify({ kind: "paquete", parts: ["tango-viejo", "city"], plan: [["tango-viejo", 1, "", ""], ["city", 2, "", ""]] }) });
  okr(await call("PUT", "packages/" + s, { slug: "tango-nuevo" }));
  const p = fila("packages", k); assert.deepEqual(parseMeta(p.meta).parts, ["tango-nuevo", "city"]); assert.equal((await loadParts(DB, p)).length, 2); assert.equal(parseMeta(p.meta).plan[0][0], "tango-nuevo");
});
await caso("un paquete no vende un horario que ya no llega a la anticipación mínima", async () => {
  nueva("show", { meta: JSON.stringify({ times: [["00:01", ""], ["23:59", ""]] }), time_booking: 1, min_advance_days: 0, min_advance_hours: 30 });
  const k = nueva("noche", { min_advance_days: 0, meta: JSON.stringify({ kind: "paquete", parts: ["show"], plan: [["show", 1, "", ""]] }) }), p = fila("packages", k), items = bundleItems(p, await loadParts(DB, p));
  for (let i = 0; i < 4; i++) { const d = addDays(todayBA(), i), s = await bundleStart(DB, p, items, d), st = (await monthState(DB, items[0].svc, d.slice(0, 7))).days.find((x) => x.day === d); for (const h of st.slots.filter((x) => x.st === "late")) assert.ok(!s.items[0].days[0].slots.some((x) => x.t === h.t && x.left > 0), `${d} ${h.t}`); }
});

// Gaspi
await caso("Gaspi conoce todos los productos y sus días con lugar, sin pasarse de 50 consultas", async () => {
  nueva("casa-de-tango-historica"); for (let i = 0; i < 100; i++) nueva("destino-" + i, { category: "bariloche", title: "Destino número " + i, content: "<p>" + "texto ".repeat(200) + "</p>" });
  resetCatalogo(); consultas = 0; const s = await systemPrompt(env, {});
  assert.ok(s.includes("casa-de-tango-historica"), "falta un producto de Buenos Aires"); assert.ok(s.includes("/paquetes/destino-0/"), "falta un producto de otro destino");
  assert.match(s, /- casa-de-tango-historica \[casa-de-tango-historica\]: \w/, "sin sus próximos días con lugar"); assert.ok(consultas <= 25, `usó ${consultas} consultas`);
  consultas = 0; resetCatalogo(); const r = await recibir(env, { channel: "whatsapp", contact: "5511977770000", name: "Bia", text: "Oi, quero um show de tango", extId: "a1" }); assert.ok(r.reply); assert.ok(consultas <= 45, `una respuesta usó ${consultas} consultas`);
});
await caso("un evento que ya pasó no se ofrece por WhatsApp", async () => {
  nueva("reveillon-viejo", { meta: JSON.stringify({ facts: [["Data exclusiva", "31/12/2020"]] }) }); resetCatalogo(); assert.ok(!(await systemPrompt(env, {})).includes("reveillon-viejo"));
});
await caso("un reintento de Gaspi crea la reserva de verdad y manda el Pix", async () => {
  const chat = Number(db.prepare("INSERT INTO ia_chats (channel, contact, name, handoff, handoff_reason) VALUES ('whatsapp','5511966660000','Leo',1,'Error de la IA: x')").run().lastInsertRowid);
  const M = `[[RESERVAR producto: city | fecha: ${dia} | adultos: 2 | nombre: Leo Lima]]`, msg = (role, text) => db.prepare("INSERT INTO ia_messages (chat_id, role, text) VALUES (?,?,?)").run(chat, role, text);
  msg("user", "quero o city"); db.prepare("UPDATE ia_chats SET datos=? WHERE id=?").run(JSON.stringify({ _propuesta: { k: ["city", dia, "", "", 2, 0, "", "leo lima"].join("|"), at: Date.now() - 60e3 } }), chat);
  msg("assistant", "City para 2, total *R$ 200*. Confirma?"); msg("user", "sim, confirmo");
  AI = [M, "Reservado! Segue o Pix."]; const env0 = []; await reintentos(env, { enviar: async (to, t) => env0.push(t) });
  const b = db.prepare("SELECT * FROM bookings WHERE phone LIKE '%966660000%'").get(); assert.ok(b, "le dijo 'reservado' sin crear nada"); assert.ok(env0.some((t) => t.startsWith("000201")), "no mandó el código Pix");
  assert.ok(!JSON.stringify(dichoIA).includes("[object Object]"));
});
await caso("la reserva por WhatsApp y la pasada automática entran cómodas en el tope de Cloudflare", async () => {
  const oi = (text, extId) => recibir(env, { channel: "whatsapp", contact: "5511955550000", name: "Rui", text, extId }), M = `[[RESERVAR producto: city | fecha: ${dia} | adultos: 2 | nombre: Rui Lima]]`;
  AI = [M, "Total *R$ 200*. Confirma?"]; await oi("quero o city", "r1"); await new Promise((r) => setTimeout(r, 5));
  resetCatalogo(); consultas = 0; AI = [M, "Reservado!"]; const r = await oi("sim, confirmo", "r2"); assert.ok(r.extra?.length, "no reservó"); assert.ok(consultas <= 40, `reservar usó ${consultas}`);
  env.IA_HORA_PRUEBA = "12"; const n = (sql, ...a) => Number(db.prepare(sql).run(...a).lastInsertRowid);
  for (let i = 0; i < 6; i++) { const c = n("INSERT INTO ia_chats (channel, contact, name) VALUES ('whatsapp',?,'Y')", "551194440000" + i); for (const role of ["user", "assistant"]) n("INSERT INTO ia_messages (chat_id, role, text, at) VALUES (?,?,'oi',datetime('now','-5 hours'))", c, role); if (i === 0) n("INSERT INTO ia_messages (chat_id, role, text, at) VALUES (?,'agent','oi',datetime('now','-6 hours'))", c); }
  resetCatalogo(); consultas = 0; const s = await seguimientos(env, { enviar: async () => {} }); assert.equal(s.enviados, 2); assert.ok(consultas <= 40, `seguimientos usó ${consultas}`);
  assert.equal(db.prepare("SELECT followups f FROM ia_chats WHERE contact='5511944400000'").get().f, 0, "la charla que lleva el equipo no recibe seguimiento");
  // Dos audios viejos (se saltean) no pueden trabar a los que siguen en la fila
  for (const k of [1, 2]) n("INSERT INTO ia_messages (chat_id, role, text) VALUES (?,'user','[El cliente envió un audio]')", n("INSERT INTO ia_chats (channel, contact, name, handoff, handoff_reason, updated_at) VALUES ('whatsapp',?,'A',1,'Error de la IA: x',datetime('now','-1 hour'))", "551192220000" + k));
  for (let i = 0; i < 6; i++) n("INSERT INTO ia_messages (chat_id, role, text) VALUES (?,'user','oi')", n("INSERT INTO ia_chats (channel, contact, name, handoff, handoff_reason) VALUES ('whatsapp',?,'X',1,'Error de la IA: x')", "551193330000" + i));
  resetCatalogo(); consultas = 0; const t = await reintentos(env, { enviar: async () => {} }); assert.equal(t.reintentados, 2); assert.ok(consultas <= 40, `reintentos usó ${consultas}`);
});
await caso("celular: WhatsApp junto a Reservar, moneda con lugar propio y aviso de cookies por encima de la barra", async () => {
  const { onRequest: web } = await import("../functions/_middleware.js"), { readFile } = await import("node:fs/promises"), lee = (f) => readFile(new URL("../public/assets/" + f, import.meta.url), "utf8");
  const h = await (await web({ request: new Request("https://x.test/paquetes/city/"), env: { ...env, WHATSAPP_NUMBER: "5491100000000" }, next: async () => new Response("", { status: 404 }), waitUntil() {} })).text();
  const barra = (h.match(/data-gv-sticky.*?<\/div><a.*?#pedir/s) || [""])[0]; assert.match(barra, /wa\.me\/5491100000000/); assert.ok(h.includes("data-fx-slot"));
  assert.match(await lee("ficha.css"), /\.gvart > \.gvg-hero \{ order: -1/); assert.match(await lee("consent.js"), /body:has\(\[data-gv-sticky\]\) #gv-consent\{bottom/);
});
if (fallos.length) { console.log(`\nFallan ${fallos.length}`); process.exit(1); }
