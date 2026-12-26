// Flujo de reserva de la ficha: piezas que conv.js y ficha.js necesitan, y relacionados que completan el viaje (no que compiten).
// Uso: npm run test:flujo
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest as pages } from "../functions/_middleware.js";
import { onRequest as api } from "../functions/api/[[path]].js";
const db = new DatabaseSync(":memory:");
const mk = (sql, args = []) => ({ bind: (...a) => mk(sql, a), run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }) });
const env = { DB: { prepare: (s) => mk(s), batch: async (l) => { for (const x of l) await x.run(); return []; } }, SITE_URL: "https://x.test", ADMIN_PASSWORD: "clave-general-123", SITE_LANG: "pt-BR", WHATSAPP_NUMBER: "5491155551234", MP_ACCESS_TOKEN: "T", MPAR_ACCESS_TOKEN: "APP_USR-1", ASSETS: { fetch: async () => new Response("", { status: 404 }) } };
let cookie = "";
const call = async (method, path, body) => { const r = await api({ request: new Request("https://x.test/api/" + path, { method, headers: { "content-type": "application/json", cookie, "cf-connecting-ip": "10.1.1.1" }, body: body && JSON.stringify(body) }), env, params: { path: path.split("/") } }); const c = (r.headers.get("set-cookie") || "").match(/gv_admin=[\w.]+/); if (c) cookie = c[0]; return r.json(); };
await call("POST", "login", { password: "clave-general-123" }); await call("GET", "categories"); await call("POST", "categories", { kind: "packages", slug: "uruguay", label: "Uruguay" }); for (const [slug, label] of [["city-tour", "City tour"], ["show-de-tango", "Show de tango"], ["paseos", "Paseos"]]) await call("POST", "categories", { kind: "packages", slug, label });
const add = async (title, category, on = true) => { const r = await call("POST", "packages", { title, category, price: "R$ 100", published: 1, content: "<p>x</p>", price_old: "", meta: "{}" }); if (on) await call("PUT", "booking-config/" + r.id, { booking_enabled: 1, min_pax: 1, max_pax: 8, daily_capacity: 10, weekdays: [0, 1, 2, 3, 4, 5, 6], min_advance_days: 1, horizon_days: 90, pay_mode: "pix" }); };
await add("City Tour", "city-tour"); await add("Tigre", "paseos"); await add("Tango A", "show-de-tango"); await add("Tango B", "show-de-tango"); await add("Tango C", "show-de-tango"); await add("Colonia", "uruguay"); await add("Consulta", "paseos", false);
const page = async (p) => (await pages({ request: new Request("https://x.test" + p, { headers: { "user-agent": "Mozilla/5.0" } }), env, next: async () => new Response("", { status: 404 }), waitUntil() {} })).text();
const h = await page("/paquetes/tango-a/"), form = h.slice(h.indexOf('<form id="pedir"'), h.indexOf("</form>"));
for (const k of ['name="payvia" value="pix"', 'name="payvia" value="mp"', "data-submit-l", "data-summary", "data-next-step", "data-after"]) assert.ok(form.includes(k), "falta en el formulario: " + k);
assert.equal((form.match(/data-ft-total/g) || []).length, 2, "un total por paso"); assert.equal((form.match(/data-summary/g) || []).length, 1);
assert.ok(form.indexOf("data-summary") > form.indexOf('data-step="2"'), "el resumen va en el paso 2");
assert.ok(h.includes('data-qdays="3"') && h.includes('data-qdays="5"') && h.includes("data-q-cta"));
const after = [...form.slice(form.indexOf("data-after")).matchAll(/href="\/paquetes\/([\w-]+)\/"/g)].map((m) => m[1]);
assert.deepEqual(after, ["city-tour", "tigre", "colonia"], "con un tango se ofrece City Tour, Tigre y Colonia, no otros tangos");
const c = await page("/paquetes/consulta/");
assert.ok(!c.includes("data-qdays") && !c.includes("data-payvia") && !c.includes("data-ft-total"), "sin reserva online la ficha sigue como consulta por WhatsApp");
console.log("✓ flujo de reserva: fechas a la vista, forma de pago, total fijo y paseos que completan el viaje");
