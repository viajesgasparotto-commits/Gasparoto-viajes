// Notificaciones de la app: quién puede mandarlas, qué recibe el celular y hasta cuándo. Uso: npm run test:avisos-app
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { onRequest as api } from "../functions/api/[[path]].js";
import { clearMemo } from "../functions/lib/edge.js";
import { VIDA_HORAS, vigentes } from "../functions/lib/api/avisos-app.js";
const db = new DatabaseSync(":memory:");
const mk = (sql, args = []) => ({ bind: (...a) => mk(sql, a), run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }, first: async () => db.prepare(sql).get(...args) ?? null, all: async () => ({ results: db.prepare(sql).all(...args) }) });
const env = { DB: { prepare: (s) => mk(s), batch: async (l) => { const o = []; for (const x of l) o.push(/^\s*select/i.test(String(x.sql || "")) ? await x.all() : await x.run()); return o; } }, SITE_URL: "https://x.test", ADMIN_PASSWORD: "clave-general-123", SITE_LANG: "pt-BR" };
let cookie = "", ip = 1;
const call = async (method, path, body, con = cookie) => {
  const [p] = path.split("?"), r = await api({ request: new Request("https://x.test/api/" + path, { method, headers: { "content-type": "application/json", cookie: con, "cf-connecting-ip": "10.0.0." + ip++ }, body: body && JSON.stringify(body) }), env, params: { path: p.split("/") }, waitUntil() {} });
  const c = r.headers.get("set-cookie"); if (path === "login") cookie = (c || "").split(";")[0]; return { s: r.status, j: await r.json().catch(() => ({})) };
};
assert.equal((await call("POST", "avisos-app", { titulo: "x", texto: "y" }, "")).s, 401, "sin sesión no se manda nada");
await call("POST", "login", { password: "clave-general-123" });
assert.equal((await call("POST", "avisos-app", { titulo: "Só título" })).s, 400);
for (const camino of ["https://otro.sitio/", "//otro.sitio/", "/admin/", "/api/book/", "javascript:alert(1)"]) assert.equal((await call("POST", "avisos-app", { titulo: "a", texto: "b", camino })).s, 400, "solo páginas de la web: " + camino);
let r = await call("POST", "avisos-app", { titulo: "Tango <b>hoje</b>", texto: "Com traslado", titulo_es: "Tango hoy", camino: "/paquetes/tango-porteno/" }); assert.equal(r.s, 201);
const app = async (q = "") => (await call("GET", "app" + q, null, "")).j;
let a = await app("?hoy=1"); assert.equal(a.avisos.length, 1); assert.equal(a.cada, 30); assert.equal(a.avisos[0].camino, "/paquetes/tango-porteno/"); assert.equal(a.avisos[0].es[0], "Tango hoy"); assert.equal(a.avisos[0].es[1], "Com traslado", "sin traducción va en portugués"); assert.ok(!JSON.stringify(a).includes("by_name"), "no sale quién la escribió");
r = await call("POST", "avisos-app", { titulo: "Outra", texto: "No mesmo dia" }); assert.equal(r.s, 409); assert.equal(r.j.code, "cerca");
assert.equal((await call("POST", "avisos-app", { titulo: "Outra", texto: "No mesmo dia", igual: true })).s, 201); a = await app(); assert.equal(a.avisos.length, 2, "la nueva sale enseguida, sin esperar la copia guardada");
r = await call("POST", "avisos-app", { titulo: "Depois", texto: "Programada", desde: new Date(Date.now() + 5 * 864e5).toISOString() }); assert.equal(r.s, 201); a = await app(); assert.equal(a.avisos.length, 2, "la programada no sale antes");
assert.equal((await vigentes(env.DB, Date.now() + 5 * 864e5 + 6e4)).length, 1, "sale el día que toca"); assert.equal((await vigentes(env.DB, Date.now() + (VIDA_HORAS + 1) * 3600e3)).length, 0, "pasado el plazo ya no sale");
await call("POST", "app", { abierta: 1 }, ""); await call("POST", "app", { abierta: "1; DROP TABLE posts" }, "");
let l = (await call("GET", "avisos-app")).j; assert.equal(l.lista.find((x) => x.id === 1).abiertas, 1); assert.equal(l.celulares, 1); assert.equal(l.lista.find((x) => x.id === r.j.id).estado, "programada");
assert.equal((await call("DELETE", "avisos-app/1")).s, 200); clearMemo(); a = await app(); assert.ok(!a.avisos.some((x) => x.id === 1), "frenada no sale más"); assert.equal((await call("DELETE", "avisos-app/1")).s, 404);
console.log("✓ notificaciones de la app: permisos, idiomas, una por día, programadas, frenadas y vencidas");
