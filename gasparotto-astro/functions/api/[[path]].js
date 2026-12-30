// Entrada de /api/*: registra en el historial cada cambio hecho desde el panel y delega el resto al enrutador.
// La lógica vive por secciones en functions/lib/api/ (usuarios, reservas, contenido, estadísticas, equipo, consultas, medios).
import { handle } from "../lib/api/router.js";
import { logActivity } from "../lib/activity.js";
import { purge } from "../lib/edge.js";
import { avisarBuscadores } from "../lib/indexnow.js";
import { anotarError } from "../lib/errores.js";

// ---------- Historial: cada cambio hecho desde el panel queda registrado con quién lo hizo ----------
const LOG_ENT = { versiones: "copia", posts: "entrada", packages: "paquete", categories: "categoría", subcategories: "subcategoría", prices: "precio", leads: "consulta", bookings: "reserva", slots: "disponibilidad", "booking-config": "disponibilidad", users: "usuario", tasks: "actividad", favorites: "favoritos", "claude-keys": "conexión de Claude", clientes: "foto de cliente", "avisos-app": "notificación de la app" };
const PURGE = new Set(["versiones", "posts", "packages", "categories", "subcategories", "prices", "favorites", "booking-config", "clientes", "translations"]);
export async function onRequest(ctx) {
  const m = ctx.request.method, [res0, id0] = ctx.params.path || [];
  const loggable = !!LOG_ENT[res0] && m !== "GET" && m !== "HEAD";
  let body = null;
  if (loggable) body = await ctx.request.clone().json().catch(() => null);
  // Una falla inesperada responde en claro y queda anotada (antes salía la página de error de Cloudflare y nadie se enteraba).
  let r;
  try { r = await handle(ctx); }
  catch (e) { await anotarError(ctx.env.DB, `${m} /api/${res0 || ""}`, e); return new Response(JSON.stringify({ error: "Algo falló en el servidor. Probá de nuevo en unos segundos.", code: "server" }), { status: 500, headers: { "content-type": "application/json", "cache-control": "no-store" } }); }
  // Al guardar contenido se limpian las lecturas guardadas y las páginas afectadas (en los demás datacenters vence sola en 60 s).
  if (PURGE.has(res0) && m !== "GET" && m !== "HEAD" && r.status < 300) {
    const j = await r.clone().json().catch(() => ({}));
    await purge(new URL(ctx.request.url).origin, ["/blog/", "/paquetes/", "/servicios/", ...(res0 === "clientes" ? ["/"] : []), ...(typeof j?.url === "string" ? [j.url] : [])]);
    if (typeof j?.url === "string" && (body?.published ?? 1) && m !== "DELETE") { const job = avisarBuscadores(ctx.env, new URL(ctx.request.url).origin, [j.url]); if (ctx.waitUntil) ctx.waitUntil(job); }
  }
  if (loggable && ctx.actor && ctx.env.DB && r.status < 300) {
    const a = ctx.act || {};
    let ref = a.ref ?? (Number(id0) || 0);
    if (!ref && m === "POST") ref = (await r.clone().json().catch(() => ({}))).id || 0;
    let detail = "";
    if (body?.status && (res0 === "leads" || res0 === "bookings")) detail = "estado: " + body.status;
    else if (res0 === "slots" || res0 === "booking-config") detail = String(body?.action || "reglas de reserva");
    await logActivity(ctx.env.DB, ctx.actor, a.action || (m === "POST" ? "creó" : m === "DELETE" ? "borró" : "editó"), LOG_ENT[res0], ref,
      a.title ?? String(body?.title ?? body?.label ?? body?.name ?? body?.page ?? "").slice(0, 160), a.detail ?? detail);
  }
  return r;
}
