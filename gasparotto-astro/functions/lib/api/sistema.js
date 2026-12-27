// Panel: estado del sistema (/api/salud), copias anteriores y papelera (/api/versiones).
import { salud } from "../errores.js";
import { TIPOS, listarVersiones, papelera, restaurar } from "../versiones.js";
import { refreshBundlesWith } from "../bundle.js";
import { json } from "./http.js";

export async function manejarSistema({ ctx, env, url, res, id, method, user }) {
  if (res === "salud") {
    if (user.role !== "admin") return json({ error: "Solo un administrador puede ver el estado del sistema." }, 403);
    if (method === "GET") return json(await salud(env.DB));
    if (method === "PUT") { await env.DB.prepare("UPDATE errores SET visto=1 WHERE visto=0").run(); return json({ ok: true }); }
    return json({ error: "Método no permitido" }, 405);
  }
  if (res !== "versiones") return null;
  if (method === "GET") {
    if (url.searchParams.get("papelera")) return json(await papelera(env.DB));
    const kind = url.searchParams.get("kind"), ref = Number(url.searchParams.get("id"));
    if (!Object.hasOwn(TIPOS, kind || "") || !Number.isInteger(ref) || ref < 1) return json({ error: "Datos inválidos" }, 400);
    return json(await listarVersiones(env.DB, kind, ref));
  }
  if (method === "POST" && /^\d+$/.test(id || "")) {
    const r = await restaurar(env.DB, Number(id), user.name || user.email, user.id);
    if (!r.ok) return json({ error: r.error }, r.status);
    if (r.kind === "packages") await refreshBundlesWith(env.DB, r.slug).catch(() => 0);
    ctx.act = { action: "restauró", ref: r.id, title: r.title, detail: r.borrador ? "recuperado de la papelera (borrador)" : "volvió a una copia anterior" };
    return json(r);
  }
  return json({ error: "Método no permitido" }, 405);
}
