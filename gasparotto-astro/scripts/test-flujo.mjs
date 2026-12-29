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
assert.deepEqual([...after].sort(), ["city-tour", "colonia", "tigre"], "con un tango se ofrece City Tour, Tigre y Colonia, no otros tangos");
const c = await page("/paquetes/consulta/");
assert.ok(!c.includes("data-qdays") && !c.includes("data-payvia") && !c.includes("data-ft-total"), "sin reserva online la ficha sigue como consulta por WhatsApp");
console.log("✓ flujo de reserva: fechas a la vista, forma de pago, total fijo y paseos que completan el viaje");

// Recomendaciones: misma ciudad, sin competir, variadas, y aprenden de lo que se compra junto
const { recomendar, calcular } = await import("../functions/lib/recomendar.js");
let nid = 0; const pr = (title, category, subcategory = "", o = {}) => ({ id: ++nid, slug: "s" + nid, title, category, subcategory, price: "R$ 200", booking_enabled: 1, meta: "{}", ...o });
const L = [pr("Cataratas", "puerto-iguazu"), pr("Bariloche", "bariloche"), pr("Colonia", "colonia-del-sacramento"), pr("Montevideu Day Tour", "montevideu"), pr("City Tour", "buenos-aires", "city-tour"), pr("Tango A", "buenos-aires", "shows-de-tango"), pr("Tango B", "buenos-aires", "shows-de-tango"), pr("Tigre", "buenos-aires", "tigre-e-delta"), pr("Transfer", "buenos-aires", "traslados"), pr("Estância", "buenos-aires", "passeios"), pr("Réveillon", "buenos-aires", "shows-de-tango", { meta: JSON.stringify({ facts: [["Data exclusiva", "31/12/2099"]] }) })];
L.push(pr("Combo", "buenos-aires", "", { meta: JSON.stringify({ kind: "paquete", parts: [L[4].slug, L[5].slug] }) }));
const rec = (t, S, n = 3) => recomendar(L.find((x) => x.title === t), L, S, n).map((x) => x.title);
assert.deepEqual(rec("Tango A"), ["City Tour", "Tigre", "Colonia"]); assert.equal(rec("City Tour")[0], "Tango A");
assert.ok(!rec("Combo").some((t) => /Tango|City/.test(t)), "a quien lleva el combo no se le repite lo que ya trae");
assert.ok(!rec("Tango A", null, 5).some((t) => /Cataratas|Bariloche|Réveillon/.test(t)), "nada de otra ciudad ni eventos con fecha");
const id = (t) => L.find((x) => x.title === t).id, bk = (tel, ...ts) => ts.map((t) => ({ package_id: id(t), phone: tel, status: "pagada" }));
const S = calcular([...bk("+55 11 91111-1111", "Tango A", "Estância"), ...bk("5511922222222", "Tango A", "Estância"), ...bk("5511933333333", "Tango A", "Estância")], [{ id: id("Tango B"), n: 400 }]);
assert.ok(rec("Tango A", S).includes("Estância"), "si se compran juntos, se recomiendan juntos"); assert.ok(!JSON.stringify(S).includes("1111"), "no guarda teléfonos");
assert.equal(rec("City Tour", calcular(bk("5511944444444", "Tango B"), []))[0], "Tango B", "del mismo tipo, sale el que más se vende");
console.log("✓ recomendaciones: completan el viaje, no compiten y aprenden de las reservas");

// "Para você": lo que miró manda; lo comprado no se repite; y el bloque sale por la web sin aceptar cualquier cosa
const { interes } = await import("../functions/lib/recomendar.js"); const intr = (k, S2) => interes(k, L, S2).map((x) => x.title), sl = (t) => L.find((x) => x.title === t).slug;
assert.deepEqual(intr(["p:" + sl("Tango A")]).slice(0, 2), ["Tango A", "Tango B"]); assert.deepEqual(intr(["c:show-de-tango"]).slice(0, 2).sort(), ["Tango A", "Tango B"]); assert.ok(intr(["q:tango"]).includes("Tango B"));
assert.equal(intr(["p:" + sl("City Tour"), "p:" + sl("Tango A")])[0], "City Tour", "lo último pesa más");
const comp = intr(["b:" + sl("Tango A"), "p:" + sl("Tango A"), "p:" + sl("Tango B")]); assert.equal(comp.length, 3); assert.ok(!comp.some((t) => /Tango/.test(t)), "ya compró tango: se ofrece otra cosa");
assert.deepEqual(intr(["p:no-existe", "q:zzzz"]), []); assert.deepEqual(intr([]), []);
let f1 = await page("/paquetes/?para=" + encodeURIComponent("p:tango-a,q:tango")); assert.ok(f1.includes("data-para") && f1.includes("Continue de onde parou") && f1.indexOf("Tango A") < f1.indexOf("Tango B") && !f1.includes("<head"));
assert.ok((await page("/es/paquetes/?para=c:city-tour")).includes('href="/es/'), "en español, enlaces en español");
assert.equal(await page("/paquetes/?para=" + encodeURIComponent("p:<script>,x:1")), "");
console.log("✓ 'Continue de onde parou': según lo que miró, sin repetir lo comprado");

// Costo: ninguna página lee el "meta" de todos los productos para sugerir (Cloudflare la cortaba con 503)
{ const { perfilar } = await import("../functions/lib/recomendar.js"), P = perfilar(L); assert.ok(JSON.stringify(P).length / P.length < 260, "índice liviano"); assert.deepEqual(recomendar(L[5], P).map((x) => x.id), recomendar(L[5], L).map((x) => x.id));
  const src = (await import("node:fs")).readFileSync(new URL("../functions/lib/datos-sitio.js", import.meta.url), "utf8"), q = src.slice(src.indexOf("const perfiles"), src.indexOf("const tarjetas")); assert.ok(!/PKG_CARD_COLS|SELECT \*/.test(q)); }
assert.deepEqual(calcular([{ package_id: 1, phone: "5511911111111", status: "vencida" }, { package_id: 2, phone: "5511911111111", status: "pagada" }], []).par, {}, "solo lo pagado cuenta como comprado junto");
console.log("✓ sugerencias con índice liviano");
