// Webhook público de WhatsApp: GET /api/whatsapp (verificación que hace Meta al configurarlo) y POST /api/whatsapp (mensajes entrantes).
// Responde 200 enseguida y procesa en segundo plano (Meta reintenta si tarda). La lógica del asistente vive en functions/lib/asistente.js.
import { recibir, recibirAdjunto, recibirBoton, recibirSinTexto, respuestaDelCelular, seguimientos, reintentos, recuperarPix, BTN_SI, BTN_NO } from "../asistente.js";
import { firmaValida, mensajesDe, ecosDe, estadosDe, guardarEstados, enviarBotonLink, enviarTexto, enviarBotones, marcarLeido, waReady } from "../whatsapp.js";
import { json } from "./http.js";
import { ensureSchema } from "../schema.js";
import { conciliarPix } from "../pix.js";
import { anotarError, latido } from "../errores.js";
import { safeEq } from "./sesion.js";

// Si la respuesta lleva el enlace de UN paquete, sale con un botón "Reservar" (más fácil de tocar que un enlace suelto).
// Si WhatsApp rechaza el botón, se manda como texto normal.
const RESERVAR = { pt: "Reservar agora", es: "Reservar ahora", en: "Book now" };
export async function responder(env, to, text, lang = "pt") {
  const urls = [...new Set(String(text).match(/https?:\/\/[^\s)]+\/paquetes\/[a-z0-9-]+\/?/gi) || [])];
  if (urls.length === 1 && text.length <= 1000) {
    const body = text.replace(urls[0], "").replace(/[:\-–—]\s*$/m, "").replace(/\s+([.,!?])/g, "$1").replace(/\n{3,}/g, "\n\n").trim();
    // La foto del paseo arriba del botón (copia en JPG que genera el panel). Si WhatsApp la rechaza, sale el botón sin foto.
    const slug = (urls[0].match(/\/paquetes\/([a-z0-9-]+)/i) || [])[1] || "";
    const jpg = slug && env.DB ? (await env.DB.prepare("SELECT jpg FROM wa_fotos WHERE slug=?").bind(slug).first().catch(() => null))?.jpg : "";
    const base = String(env.SITE_URL || "").replace(/\/$/, "");
    if (jpg && base) {
      try { return await enviarBotonLink(env, to, body || text, urls[0], RESERVAR[lang] || RESERVAR.pt, base + jpg, { intento: true }); }
      catch (e) { if (e?.permanente) throw e; console.error("botón con foto:", e?.message); }
    }
    // Los intentos que fallan no marcan la charla: solo cuenta el último (el texto). Si el problema es del destinatario, no se insiste.
    try { return await enviarBotonLink(env, to, body || text, urls[0], RESERVAR[lang] || RESERVAR.pt, "", { intento: true }); }
    catch (e) { if (e?.permanente) throw e; console.error("botón:", e?.message); }
  }
  return enviarTexto(env, to, text);
}

async function procesarWhatsapp(env, body) {
  const phoneId = String(env.WHATSAPP_PHONE_ID || "").trim();
  // Entregado / leído / fallido de los mensajes que mandamos (para saber si de verdad le llegan al cliente).
  await guardarEstados(env, estadosDe(body, phoneId)).catch((e) => console.error("estados:", e?.message));
  // Alguien del equipo contestó desde el celular: se guarda y la IA se pausa en esa charla.
  for (const m of ecosDe(body, phoneId)) {
    try { await respuestaDelCelular(env, { channel: "whatsapp", contact: m.to, text: m.text.slice(0, 2000), extId: "wa:" + m.id }); }
    catch (e) { console.error("whatsapp eco:", e?.message || e); }
  }
  for (const m of mensajesDe(body, phoneId)) {
    try {
      marcarLeido(env, m.id);
      const base = { channel: "whatsapp", contact: m.from, name: m.name, extId: "wa:" + m.id, referral: m.referral };
      let r;
      if (m.type === "image" || m.type === "document") {
        // Foto o archivo: la IA no lo ve. Se le pregunta al cliente con botones si es el comprobante de pago.
        r = await recibirAdjunto(env, { ...base, kind: m.type === "image" ? "imagen" : "archivo", caption: m.text });
        if (r.buttons) await enviarBotones(env, m.from, r.buttons.body, r.buttons.options);
        continue;
      }
      if (m.buttonId === BTN_SI || m.buttonId === BTN_NO) r = await recibirBoton(env, { ...base, id: m.buttonId, title: m.text });
      else if (m.text) r = await recibir(env, { ...base, text: m.text.slice(0, 2000) });
      else {
        // Audio o video: queda en la charla y se le pide que lo escriba, en su idioma. Stickers, reacciones y ubicaciones no se contestan.
        if (m.type === "audio" || m.type === "video") {
          r = await recibirSinTexto(env, { ...base, kind: m.type });
          if (r.reply) await enviarTexto(env, m.from, r.reply);
        }
        continue;
      }
      if (r.reply) await responder(env, m.from, r.reply, r.lang);
      for (const x of r.extra || []) await enviarTexto(env, m.from, x); // p. ej. el código Pix de una reserva hecha por la IA
    } catch (e) { await anotarError(env.DB, "WhatsApp", e); }
  }
}

// POST /api/ia-seguimiento (lo llama el cron "gasparotto-ia-cron" con la cabecera x-cron-key = IA_CRON_KEY).
async function manejarSeguimiento(request, env) {
  const key = String(env.IA_CRON_KEY || "").trim();
  const got = String(request.headers.get("x-cron-key") || "");
  if (!key || !safeEq(got, key)) return json({ error: "No autorizado" }, 401);
  if (!env.DB) return json({ error: "sin base" }, 503);
  // Los pagos se concilian siempre, aunque WhatsApp o la IA estén apagados.
  await ensureSchema(env.DB); await latido(env.DB, "cron");
  const pagos = await conciliarPix(env.DB, env).catch(async (e) => { await anotarError(env.DB, "conciliación de pagos", e); return {}; });
  if (!waReady(env)) return json({ off: "WhatsApp no está configurado", ...pagos });
  // Una sola pasada a la vez: si la anterior sigue (muchas charlas o la IA lenta), esta no arranca. Así nadie recibe dos seguimientos.
  const db = env.DB, ahora = Date.now();
  const lock = await db.prepare("SELECT value FROM settings WHERE key='ia_cron_lock'").first().catch(() => null);
  if (lock && ahora - Number(lock.value) < 4 * 60e3) return json({ off: "la pasada anterior sigue en curso", ...pagos });
  await db.prepare("INSERT INTO settings (key, value) VALUES ('ia_cron_lock', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(ahora)).run().catch(() => {});
  try {
    const enviar = (to, text, lang) => responder(env, to, text, lang);
    // Una tarea por pasada: Cloudflare corta a las 50 consultas por pedido. Primero quien espera respuesta; lo demás sigue en 5 minutos.
    const r = await reintentos(env, { enviar });
    if (r.reintentados) return json({ ...pagos, ...r });
    const rp = await recuperarPix(env).catch((e) => ({ recupero_error: String(e?.message || e).slice(0, 200) }));
    if (rp.recupero_detalle) return json({ ...pagos, ...r, ...rp });
    return json({ ...pagos, ...(await seguimientos(env, { enviar })), ...r, ...rp });
  } finally {
    await db.prepare("DELETE FROM settings WHERE key='ia_cron_lock' AND value=?").bind(String(ahora)).run().catch(() => {});
  }
}

export async function manejarWhatsappPublico({ ctx, request, env, url, res, method }) {
  if (res === "ia-seguimiento") return method === "POST" ? manejarSeguimiento(request, env) : json({ error: "Método no permitido" }, 405);
  if (res !== "whatsapp") return null;
  if (method === "GET") {
    const p = url.searchParams, token = String(env.WHATSAPP_VERIFY_TOKEN || "").trim();
    if (p.get("hub.mode") === "subscribe" && token && p.get("hub.verify_token") === token)
      return new Response(p.get("hub.challenge") || "", { status: 200, headers: { "content-type": "text/plain" } });
    return new Response("Forbidden", { status: 403 });
  }
  if (method !== "POST") return json({ error: "Método no permitido" }, 405);
  if (!env.DB || !waReady(env)) return json({ error: "WhatsApp no está configurado" }, 503);
  const raw = await request.text();
  if (raw.length > 512000 || !(await firmaValida(env, raw, request.headers.get("x-hub-signature-256")))) return json({ error: "Firma inválida" }, 401);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: "JSON inválido" }, 400); }
  const job = procesarWhatsapp(env, body);
  if (ctx?.waitUntil) ctx.waitUntil(job); else await job;
  return json({ ok: true });
}
