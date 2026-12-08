// Anticipación mínima en horas (además de los días): por horario, por día con horario de referencia y sin horarios; panel y API.
// Uso: npm run test:anticipacion-horas   (Node 22+ por node:sqlite)
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/[[path]].js";
import { normMeta } from "../functions/lib/ficha.js";
import { addDays } from "../functions/lib/booking.js";

// Reloj fijo: 10/03/2027 12:00 en Buenos Aires (15:00 UTC).
const FIXED = Date.parse("2027-03-10T15:00:00Z"); Date.now = () => FIXED;
const today = "2027-03-10", tomorrow = addDays(today, 1), month = "2027-03";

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
const PAGE = '<main><div class="elementor-element" data-id="abc1" data-widget_type="text-editor.default"><div class="elementor-widget-container">R$ 1.000</div></div></main>';
const env = { DB: d1(), IMAGES: { put: async () => {} }, ASSETS: { fetch: async () => new Response(PAGE) }, ADMIN_PASSWORD: "clave-general-123", WHATSAPP_NUMBER: "5491155551234" };
let ip = 0;
async function call(method, path, body, cookie) {
  const headers = { "content-type": "application/json", "cf-connecting-ip": "10.7." + (ip++ % 250) + ".1" };
  if (cookie) headers.cookie = cookie;
  const r = await onRequest({ request: new Request("https://x.test/api/" + path, { method, headers, body: body && JSON.stringify(body) }), env, params: { path: path.split("?")[0].split("/") } });
  const ck = (r.headers.get("set-cookie") || "").match(/gv_admin=([\w.]+)/)?.[1];
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: r.status, data, cookie: ck ? "gv_admin=" + ck : "" };
}
const admin = (await call("POST", "login", { password: "clave-general-123" })).cookie; assert.ok(admin);
await call("GET", "avail"); // dispara ensureSchema

const ins = (slug, meta, tb) => env.DB.prepare("INSERT INTO packages (slug,title,category,price,meta,booking_enabled,time_booking,min_pax,max_pax,daily_capacity,weekdays,min_advance_days,horizon_days,published) VALUES (?,?,?,?,?,1,?,1,6,10,'0,1,2,3,4,5,6',0,60,1)").bind(slug, "T " + slug, "paseos", "R$ 100", meta, tb).run();
await ins("tigre", normMeta({ times: [["09:00"], ["14:30"], ["20:00"]] }), 1);
await ins("show", normMeta({ times: [["21:00"]] }), 0);
await ins("libre", "{}", 0);
const id = async (s) => (await env.DB.prepare("SELECT id FROM packages WHERE slug=?").bind(s).first()).id;
const cfg = (extra = {}) => ({ booking_enabled: 1, min_pax: 1, max_pax: 6, daily_capacity: 10, weekdays: [0, 1, 2, 3, 4, 5, 6], min_advance_days: 0, horizon_days: 60, pay_mode: "whatsapp", ...extra });
const avail = async (s) => (await call("GET", `avail?slug=${s}&month=${month}`)).data;
const book = (s, day, time) => call("POST", "book", { slug: s, date: day, time, website: "", pax: 1, name: "Ana", phone: "+55 11 9" + String(Math.random()).slice(2, 10) });

// 1) Sin horas: como siempre (hoy, solo los horarios que todavía no salieron)
let a = await avail("tigre");
assert.deepEqual(a.slots[today].map((x) => x.t), ["14:30", "20:00"]);
assert.ok(a.days[today] > 0 && (await avail("libre")).days[today] > 0, "sin horas, hoy se vende");
console.log("✓ sin horas de anticipación no cambia nada");

// 2) Panel: guardar horas; si no se manda el campo se conserva; la API del panel lo devuelve
let r = await call("PUT", "booking-config/" + (await id("tigre")), cfg({ min_advance_hours: 3 }), admin); assert.equal(r.status, 200, JSON.stringify(r.data));
r = await call("PUT", "booking-config/" + (await id("tigre")), cfg({ daily_capacity: 9 }), admin); assert.equal(r.status, 200);
assert.equal((await env.DB.prepare("SELECT min_advance_hours h FROM packages WHERE slug='tigre'").first()).h, 3, "guardar sin el campo conserva las horas");
assert.equal((await call("GET", "slots?package_id=" + (await id("tigre")) + "&month=" + month, null, admin)).data.config.advance_hours, 3);
await call("PUT", "booking-config/" + (await id("tigre")), cfg({ min_advance_hours: 500 }), admin);
assert.equal((await env.DB.prepare("SELECT min_advance_hours h FROM packages WHERE slug='tigre'").first()).h, 168, "tope de 7 días en horas");
console.log("✓ panel: guarda las horas, las conserva si no llegan y las limita a 168");

// 3) Por horario, 3 horas a las 12:00: 14:30 (2 h 30) ya no se vende, 20:00 sí; el servidor rechaza aunque lo pidan directo
await call("PUT", "booking-config/" + (await id("tigre")), cfg({ min_advance_hours: 3 }), admin);
a = await avail("tigre");
assert.deepEqual(a.slots[today].map((x) => x.t), ["20:00"]);
r = await book("tigre", today, "14:30"); assert.equal(r.status, 409); assert.ok(/3 h de anticipación/.test(r.data.error), r.data.error);
r = await book("tigre", today, "20:00"); assert.equal(r.status, 200, JSON.stringify(r.data));
// 24 horas: hoy no queda nada (el día sale como fuera de anticipación); mañana 09:00 tampoco, 14:30 y 20:00 sí
await call("PUT", "booking-config/" + (await id("tigre")), cfg({ min_advance_hours: 24 }), admin);
a = await avail("tigre");
assert.equal(a.days[today], undefined, "hoy no se ofrece");
assert.deepEqual(a.slots[tomorrow].map((x) => x.t), ["14:30", "20:00"]);
r = await book("tigre", tomorrow, "09:00"); assert.equal(r.status, 409);
const panel = (await call("GET", "slots?package_id=" + (await id("tigre")) + "&month=" + month, null, admin)).data;
assert.equal(panel.days.find((x) => x.day === today).st, "late");
assert.equal(panel.days.find((x) => x.day === tomorrow).slots.find((x) => x.t === "09:00").st, "late");
console.log("✓ por horario: cada salida se vende hasta N horas antes (lista, reserva directa y panel)");

// 4) Por día con horario de referencia (show 21:00): 8 h a las 12:00 → hoy sí (21:00 ≥ 20:00); 10 h → hoy no (21:00 < 22:00)
await call("PUT", "booking-config/" + (await id("show")), cfg({ min_advance_hours: 8 }), admin);
assert.ok((await avail("show")).days[today] > 0);
r = await book("show", today); assert.equal(r.status, 200, JSON.stringify(r.data));
await call("PUT", "booking-config/" + (await id("show")), cfg({ min_advance_hours: 10 }), admin);
assert.equal((await avail("show")).days[today], undefined);
r = await book("show", today); assert.equal(r.status, 409);
assert.ok((await avail("show")).days[tomorrow] > 0);
console.log("✓ por día: cuenta la hora de salida cargada en la ficha");

// 5) Sin horarios: cuenta el comienzo del día (6 h a las 12:00 → hoy no; mañana 00:00 ≥ 18:00 de hoy → sí)
await call("PUT", "booking-config/" + (await id("libre")), cfg({ min_advance_hours: 6 }), admin);
a = await avail("libre");
assert.equal(a.days[today], undefined); assert.ok(a.days[tomorrow] > 0);
// días y horas valen juntos: 1 día y 37 horas (corte: 12/03 01:00) → mañana no (por días), el 12 no (00:00 < 01:00), el 13 sí
await call("PUT", "booking-config/" + (await id("libre")), cfg({ min_advance_days: 1, min_advance_hours: 37 }), admin);
a = await avail("libre");
assert.equal(a.days[tomorrow], undefined); assert.equal(a.days[addDays(today, 2)], undefined); assert.ok(a.days[addDays(today, 3)] > 0);
console.log("✓ sin horarios: cuenta desde el comienzo del día; días y horas valen juntos");

console.log("\nAnticipación en horas: todo OK");
