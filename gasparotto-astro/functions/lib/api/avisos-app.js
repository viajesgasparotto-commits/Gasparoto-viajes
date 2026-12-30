// Notificaciones de la app de Android. Panel: /api/avisos-app (solo administradores). App: /api/app (pública).
// La app pregunta cada tanto si hay avisos nuevos (no usa servicios de otra empresa) y cada celular muestra cada aviso una sola vez.
// No se guarda nada del celular ni de la persona: solo cuántos preguntaron por día y cuántos abrieron cada aviso.
import { memoize, clearMemo } from "../edge.js";
import { ensureSchema } from "../schema.js";
import { leadLimited } from "./guard.js";
import { cleanTxt, json } from "./http.js";

export const VIDA_HORAS = 48;       // pasado ese tiempo ya no se muestra: un celular apagado no recibe avisos viejos
export const DESCANSO_HORAS = 20;   // entre un aviso y otro; menos que eso molesta y la gente los apaga
const CADA_MIN = 30;                // cada cuánto pregunta la app
const LARGO = { titulo: 50, texto: 150 };
const utc = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
// Solo direcciones de esta web: "/paquetes/tango-porteno/". Vacío = la portada de la app.
const okCamino = (s) => s === "" || /^\/[a-z0-9/_-]*\/$/i.test(s) && !/^\/(admin|api)\b|\/\//.test(s);

/** Avisos que un celular puede mostrar ahora. */
export async function vigentes(db, ahora = Date.now()) {
  const r = (await db.prepare("SELECT id, titulo, texto, titulo_es, texto_es, titulo_en, texto_en, camino FROM app_avisos WHERE anulado=0 AND desde<=? AND desde>? ORDER BY id DESC LIMIT 3")
    .bind(utc(ahora), utc(ahora - VIDA_HORAS * 3600e3)).all()).results || [];
  return r.map((x) => ({ id: x.id, camino: x.camino, pt: [x.titulo, x.texto], es: [x.titulo_es || x.titulo, x.texto_es || x.texto], en: [x.titulo_en || x.titulo, x.texto_en || x.texto] }));
}

export async function manejarAvisosAppPublicos({ env, request, url, res, id, method }) {
  if (res !== "app" || id) return null;
  if (!env.DB) return json({ avisos: [], cada: CADA_MIN });
  const ip = request.headers.get("cf-connecting-ip") || "x";
  if (method === "GET") {
    if (leadLimited(ip + "|app", 60)) return json({ avisos: [], cada: CADA_MIN });
    try {
      await ensureSchema(env.DB);
      const avisos = await memoize("app-avisos", 60e3, () => vigentes(env.DB));
      // La app agrega hoy=1 en su primera pregunta del día: así se sabe cuántos celulares la tienen, sin identificar a ninguno.
      if (url.searchParams.get("hoy") === "1") await env.DB.prepare("INSERT INTO app_uso (dia, n) VALUES (date('now','-3 hours'), 1) ON CONFLICT(dia) DO UPDATE SET n=n+1").run();
      return json({ avisos, cada: CADA_MIN });
    } catch (e) { console.error("avisos app:", e?.message); return json({ avisos: [], cada: CADA_MIN }); }
  }
  if (method === "POST") {
    const b = await request.json().catch(() => ({})), n = Number(b.abierta);
    if (!Number.isInteger(n) || n < 1 || leadLimited(ip + "|app" + n, 3)) return json({ ok: true });
    try { await ensureSchema(env.DB); await env.DB.prepare("UPDATE app_avisos SET abiertas=abiertas+1 WHERE id=?").bind(n).run(); } catch { /* es solo una cuenta */ }
    return json({ ok: true });
  }
  return json({ error: "Método no permitido" }, 405);
}

export async function manejarAvisosApp({ ctx, env, request, res, id, method, user }) {
  if (res !== "avisos-app") return null;
  if (user.role !== "admin") return json({ error: "Solo un administrador puede mandar notificaciones." }, 403);
  const db = env.DB, ahora = Date.now();
  if (method === "GET") {
    const lista = (await db.prepare("SELECT * FROM app_avisos ORDER BY desde DESC, id DESC LIMIT 60").all()).results || [];
    const uso = (await db.prepare("SELECT MAX(n) n FROM app_uso WHERE dia>=date('now','-7 days')").first())?.n || 0;
    return json({ lista: lista.map((x) => ({ ...x, estado: x.anulado ? "frenada" : x.desde > utc(ahora) ? "programada" : x.desde > utc(ahora - VIDA_HORAS * 3600e3) ? "saliendo" : "terminada" })), celulares: uso, horas: VIDA_HORAS, largo: LARGO });
  }
  if (method === "POST" && !id) {
    const b = await request.json().catch(() => ({})), v = {};
    for (const k of ["titulo", "titulo_es", "titulo_en"]) v[k] = cleanTxt(b[k], LARGO.titulo);
    for (const k of ["texto", "texto_es", "texto_en"]) v[k] = cleanTxt(b[k], LARGO.texto);
    const camino = String(b.camino ?? "").trim();
    if (!v.titulo || !v.texto) return json({ error: "Escribí el título y el mensaje en portugués." }, 400);
    if (!okCamino(camino)) return json({ error: "Elegí una página de tu web." }, 400);
    let desde = ahora;
    if (b.desde) { desde = Date.parse(b.desde); if (!Number.isFinite(desde) || desde < ahora - 60e3 || desde > ahora + 90 * 864e5) return json({ error: "Elegí un día y una hora desde ahora hasta dentro de 90 días." }, 400); }
    const cerca = await db.prepare("SELECT titulo FROM app_avisos WHERE anulado=0 AND desde>? AND desde<? LIMIT 1").bind(utc(desde - DESCANSO_HORAS * 3600e3), utc(desde + DESCANSO_HORAS * 3600e3)).first();
    if (cerca && b.igual !== true) return json({ error: `Ya hay otra notificación para ese día ("${cerca.titulo}"). Más de una por día cansa y la gente las apaga.`, code: "cerca" }, 409);
    const r = await db.prepare("INSERT INTO app_avisos (titulo, texto, titulo_es, texto_es, titulo_en, texto_en, camino, desde, by_name) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(v.titulo, v.texto, v.titulo_es, v.texto_es, v.titulo_en, v.texto_en, camino, utc(desde), user.name || user.email || "Clave general").run();
    clearMemo();
    ctx.act = { title: v.titulo, detail: desde > ahora + 60e3 ? "programada" : "enviada" };
    return json({ ok: true, id: r.meta?.last_row_id }, 201);
  }
  if (method === "DELETE" && /^\d+$/.test(id || "")) {
    const x = await db.prepare("SELECT titulo FROM app_avisos WHERE id=? AND anulado=0").bind(Number(id)).first();
    if (!x) return json({ error: "Esa notificación ya estaba frenada." }, 404);
    await db.prepare("UPDATE app_avisos SET anulado=1 WHERE id=?").bind(Number(id)).run();
    clearMemo();
    ctx.act = { title: x.titulo, detail: "frenada" };
    return json({ ok: true });
  }
  return json({ error: "Método no permitido" }, 405);
}
