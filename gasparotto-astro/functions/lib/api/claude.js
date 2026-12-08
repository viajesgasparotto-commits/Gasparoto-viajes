// Panel → Conectar Claude: claves del conector MCP del blog (functions/lib/mcp.js). Solo administradores.
// GET /api/claude-keys (lista, sin la clave), POST {name, perm} (crea y devuelve la dirección UNA vez), PATCH /:id {perm} (cambia el permiso
// sin tocar la dirección: el conector sigue andando), DELETE /:id (revoca).
// perm: "borradores" (solo borradores) | "corregir" (borradores + corregir notas publicadas, con copia previa) | "publicar" (también publica).
// Se acepta el formato viejo {can_publish: true|false}.
import { newToken, sha256 } from "../mcp.js";
import { stripTags } from "../seo.js";
import { json } from "./http.js";

const PERM_TXT = { borradores: "solo borradores", corregir: "corrige notas publicadas", publicar: "puede publicar" };
const permOf = (d) => (PERM_TXT[d.perm] ? d.perm : d.can_publish ? "publicar" : "borradores");
const flags = (perm) => ({ can_publish: perm === "publicar" ? 1 : 0, can_edit_live: perm === "borradores" ? 0 : 1 });

export async function manejarClaude({ ctx, request, env, url, res, id, method, user }) {
  if (res !== "claude-keys") return null;
  if (user.role !== "admin") return json({ error: "Solo un administrador puede conectar Claude." }, 403);
  if (method === "GET") {
    const rows = (await env.DB.prepare("SELECT k.id, k.name, k.prefix, k.can_publish, k.can_edit_live, k.created_at, k.last_used, k.uses, k.revoked, COALESCE(u.name, '') AS by_name FROM api_keys k LEFT JOIN users u ON u.id = k.user_id ORDER BY k.revoked, k.id DESC").all()).results;
    return json({ keys: rows, endpoint: `${url.origin}/mcp/` });
  }
  if (method === "POST") {
    const d = await request.json().catch(() => ({}));
    const name = stripTags(String(d.name || "")).trim().slice(0, 60) || "Claude";
    const active = (await env.DB.prepare("SELECT COUNT(*) n FROM api_keys WHERE revoked=0").first()).n;
    if (active >= 10) return json({ error: "Ya hay 10 conexiones activas. Revocá alguna antes de crear otra." }, 409);
    const token = newToken(), perm = permOf(d), f = flags(perm);
    const r = await env.DB.prepare("INSERT INTO api_keys (name, prefix, hash, can_publish, can_edit_live, user_id) VALUES (?,?,?,?,?,?)")
      .bind(name, token.slice(0, 10), await sha256(token), f.can_publish, f.can_edit_live, user.id || 0).run();
    ctx.act = { title: name, detail: PERM_TXT[perm] };
    return json({ ok: true, id: r.meta?.last_row_id, url: `${url.origin}/mcp/${token}`, token });
  }
  const rid = /^\d+$/.test(String(id || "")) ? Number(id) : 0;
  if (method === "PATCH" && rid) {
    const d = await request.json().catch(() => ({}));
    if (!PERM_TXT[d.perm]) return json({ error: "Permiso inválido." }, 400);
    const k = await env.DB.prepare("SELECT name, revoked FROM api_keys WHERE id=?").bind(rid).first();
    if (!k) return json({ error: "No existe" }, 404);
    if (k.revoked) return json({ error: "Esa conexión está revocada." }, 409);
    const f = flags(d.perm);
    await env.DB.prepare("UPDATE api_keys SET can_publish=?, can_edit_live=? WHERE id=?").bind(f.can_publish, f.can_edit_live, rid).run();
    ctx.act = { action: "cambió el permiso de", title: k.name, detail: PERM_TXT[d.perm] };
    return json({ ok: true, perm: d.perm });
  }
  if (method === "DELETE" && rid) {
    const k = await env.DB.prepare("SELECT name FROM api_keys WHERE id=?").bind(rid).first();
    if (!k) return json({ error: "No existe" }, 404);
    await env.DB.prepare("UPDATE api_keys SET revoked=1 WHERE id=?").bind(rid).run();
    ctx.act = { action: "revocó", title: k.name };
    return json({ ok: true });
  }
  return json({ error: "Método no permitido" }, 405);
}
