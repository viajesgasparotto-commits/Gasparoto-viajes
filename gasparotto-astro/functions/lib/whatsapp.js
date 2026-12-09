// Canal WhatsApp (WhatsApp Business Platform / Cloud API de Meta): firma del webhook y envío de mensajes.
// Variables: WHATSAPP_TOKEN (token de acceso permanente), WHATSAPP_PHONE_ID (ID del número), WHATSAPP_APP_SECRET (clave secreta de la app,
// valida que los avisos vengan de Meta), WHATSAPP_VERIFY_TOKEN (texto que inventás vos y pegás en Meta al configurar el webhook).
// Opcional: WHATSAPP_GRAPH_VERSION (por defecto v23.0).

export const WA_VARS = ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_ID", "WHATSAPP_APP_SECRET", "WHATSAPP_VERIFY_TOKEN"];
export const waMissing = (env) => WA_VARS.filter((k) => !String(env[k] || "").trim());
export const waReady = (env) => waMissing(env).length === 0;
const graph = (env) => `https://graph.facebook.com/${String(env.WHATSAPP_GRAPH_VERSION || "v23.0").trim()}/${String(env.WHATSAPP_PHONE_ID).trim()}/messages`;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
// Meta firma cada aviso con HMAC-SHA256 del cuerpo usando la clave secreta de la app (cabecera X-Hub-Signature-256: sha256=<hex>).
export async function firmaValida(env, raw, header) {
  const secret = String(env.WHATSAPP_APP_SECRET || "").trim();
  const got = String(header || "").replace(/^sha256=/, "").toLowerCase();
  if (!secret || !/^[0-9a-f]{64}$/.test(got)) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const want = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  let diff = 0; // comparación en tiempo constante
  for (let i = 0; i < 64; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

// Saca los mensajes de texto de un aviso de Meta: [{ from, name, text, id, type }].
// phoneId: si se pasa, ignora avisos de otros números de la misma cuenta.
export function mensajesDe(body, phoneId = "") {
  const out = [];
  for (const e of body?.entry || []) for (const ch of e?.changes || []) {
    const v = ch?.value || {};
    if (phoneId && v.metadata?.phone_number_id && String(v.metadata.phone_number_id) !== String(phoneId)) continue;
    const names = new Map((v.contacts || []).map((c) => [c.wa_id, c?.profile?.name || ""]));
    for (const m of v.messages || []) {
      const text = m.type === "text" ? m.text?.body
        : m.type === "button" ? m.button?.text
        : m.type === "interactive" ? (m.interactive?.button_reply?.title || m.interactive?.list_reply?.title)
        : m.type === "image" ? m.image?.caption // foto o archivo con texto: el texto también cuenta
        : m.type === "document" ? m.document?.caption
        : "";
      const buttonId = String(m.interactive?.button_reply?.id || m.button?.payload || "");
      // Mensajes que llegan desde un anuncio "Clic a WhatsApp" o una publicación traen "referral" (de dónde vino el cliente).
      const rf = m.referral || null;
      const referral = rf ? { source_type: String(rf.source_type || ""), source_url: String(rf.source_url || "").slice(0, 300), headline: String(rf.headline || "").slice(0, 200), body: String(rf.body || "").slice(0, 300) } : null;
      out.push({ from: String(m.from || ""), name: names.get(m.from) || "", text: String(text || "").trim(), id: String(m.id || ""), type: m.type || "", buttonId, referral });
    }
  }
  return out.filter((m) => /^\d{6,20}$/.test(m.from));
}

// Coexistencia: el número también está en la app WhatsApp Business del celular. Lo que alguien del equipo escribe desde el
// celular llega como "eco" (campo smb_message_echoes). Devuelve [{ to, text, id }] (to = el cliente).
export function ecosDe(body, phoneId = "") {
  const out = [];
  for (const e of body?.entry || []) for (const ch of e?.changes || []) {
    if (ch?.field && ch.field !== "smb_message_echoes") continue;
    const v = ch?.value || {};
    if (phoneId && v.metadata?.phone_number_id && String(v.metadata.phone_number_id) !== String(phoneId)) continue;
    for (const m of v.message_echoes || []) {
      const text = m.type === "text" ? m.text?.body : `[${m.type || "mensaje"} enviado desde el celular]`;
      out.push({ to: String(m.to || ""), text: String(text || "").trim(), id: String(m.id || "") });
    }
  }
  return out.filter((m) => /^\d{6,20}$/.test(m.to) && m.text);
}

// Registro de entrega (tabla wa_estados): cada envío queda "enviado" con su id de WhatsApp, o "fallido" con el error de Meta.
// Después el webhook de estados lo pasa a entregado / leído / fallido (ver estadosDe y guardarEstados).
// Si un mensaje no llega, la charla queda marcada para una persona ("Para revisar"): que alguien le conteste desde el celular.
// Errores del destinatario: reintentar o cambiar el formato no sirve (todo envío a ese cliente va a fallar igual).
// 130497 = país restringido (falta verificar el negocio), 131047 = pasaron más de 24 h desde su último mensaje,
// 131026 = número sin WhatsApp o que no puede recibir, 131030 = número fuera de la lista de prueba.
export const PERMANENTES = [130497, 131047, 131026, 131030];
const codigoDe = (txt) => Number((String(txt || "").match(/código (\d+)/) || [])[1]) || 0;
async function avisarFallo(env, contact, error) {
  if (!env?.DB || !contact) return;
  const c = codigoDe(error);
  const motivo = c === 130497 ? "WhatsApp no deja que Gaspi le escriba a este país (falta verificar el negocio en Meta). Contestale desde el celular."
    : c === 131047 ? "Pasaron más de 24 h desde el último mensaje del cliente: WhatsApp no deja escribirle desde el sistema. Contestale desde el celular."
    : c === 131026 ? "Ese número no puede recibir mensajes de WhatsApp (número inválido o sin WhatsApp)."
    : `El mensaje no le llegó: ${error}`;
  await env.DB.prepare("UPDATE ia_chats SET handoff=1, handoff_reason=? WHERE contact=? AND channel='whatsapp'").bind(motivo.slice(0, 300), String(contact)).run().catch(() => {});
}
// Tipo del mensaje para el registro: "text", "cta_url" (botón Reservar), "button" (botones del comprobante)…
const tipoDe = (body) => String(body?.type === "interactive" ? body.interactive?.type || "interactive" : body?.type || "");
async function registrar(env, body, wamid, status, error = "") {
  if (!env?.DB || !body?.to) return;
  if (status === "fallido") await avisarFallo(env, body.to, error);
  await env.DB.prepare("INSERT OR REPLACE INTO wa_estados (wamid, contact, kind, status, error, created_at, updated_at) VALUES (?,?,?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)")
    .bind(wamid, String(body.to), tipoDe(body), status, String(error).slice(0, 300)).run().catch(() => {});
}

// intento: true = si falla, el que llama prueba otro formato (botón sin foto, texto): el fallo no se registra ni marca la charla,
// salvo que sea un error del destinatario (PERMANENTES), que igual va a fallar con cualquier formato.
// Un corte de red o un error temporal de Meta (5xx, 429) se reintenta una vez al segundo.
async function graphPost(env, body, { intento = false } = {}) {
  let r, d = {};
  for (let vez = 0; vez < 2; vez++) {
    try {
      r = await fetch(graph(env), { method: "POST", headers: { authorization: `Bearer ${String(env.WHATSAPP_TOKEN).trim()}`, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", ...body }), signal: AbortSignal.timeout(15000) });
    } catch (e) { r = null; d = { error: { message: e?.name === "TimeoutError" ? "WhatsApp tardó demasiado" : "No se pudo conectar con WhatsApp" } }; }
    if (r?.ok) break;
    if (r) d = await r.json().catch(() => ({}));
    if (vez === 0 && (!r || r.status >= 500 || r.status === 429)) { await new Promise((ok) => setTimeout(ok, 1000)); continue; }
    break;
  }
  if (!r?.ok) {
    const code = Number(d?.error?.code) || 0;
    const msg = `WhatsApp ${r?.status || "sin respuesta"}: ${String(d?.error?.message || "").slice(0, 200)}${code ? ` (código ${code})` : ""}`;
    const permanente = PERMANENTES.includes(code);
    if (!intento || permanente) await registrar(env, body, `err-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, "fallido", msg);
    throw Object.assign(new Error(msg), { code, permanente });
  }
  const j = await r.json().catch(() => ({}));
  const wamid = j?.messages?.[0]?.id;
  if (wamid) await registrar(env, body, String(wamid), "enviado");
  return j;
}

// Estados que manda Meta por el webhook (sent, delivered, read, failed). Devuelve [{ id, to, status, error }].
export function estadosDe(body, phoneId = "") {
  const out = [];
  for (const e of body?.entry || []) for (const ch of e?.changes || []) {
    const v = ch?.value || {};
    if (phoneId && v.metadata?.phone_number_id && String(v.metadata.phone_number_id) !== String(phoneId)) continue;
    for (const st of v.statuses || []) {
      const er = (st.errors || [])[0];
      const t = er ? String(er.title || er.message || "Error") : "", det = String(er?.error_data?.details || "");
      const error = er ? `${t}${er.code ? ` (código ${er.code})` : ""}${det && det.replace(/\.$/, "") !== t.replace(/\.$/, "") ? `: ${det}` : ""}` : "";
      out.push({ id: String(st.id || ""), to: String(st.recipient_id || ""), status: String(st.status || ""), error });
    }
  }
  return out.filter((x) => x.id && x.status);
}
const ORDEN = { enviado: 1, entregado: 2, leido: 3, fallido: 4 };
const ES = { sent: "enviado", delivered: "entregado", read: "leido", failed: "fallido" };
// Guarda los estados sin retroceder (un "entregado" que llega tarde no pisa un "leído"); "fallido" siempre gana.
export async function guardarEstados(env, list) {
  if (!env?.DB) return;
  for (const x of list) {
    const st = ES[x.status] || x.status;
    const cur = await env.DB.prepare("SELECT status, kind FROM wa_estados WHERE wamid=?").bind(x.id).first().catch(() => null);
    if (cur && (ORDEN[cur.status] || 0) >= (ORDEN[st] || 0) && st !== "fallido") continue;
    if (cur?.status === "fallido" && st === "fallido") continue; // Meta repite el aviso: no se reenvía dos veces
    if (cur) await env.DB.prepare("UPDATE wa_estados SET status=?, error=?, updated_at=CURRENT_TIMESTAMP WHERE wamid=?").bind(st, x.error, x.id).run().catch(() => {});
    else await env.DB.prepare("INSERT OR IGNORE INTO wa_estados (wamid, contact, status, error) VALUES (?,?,?,?)").bind(x.id, x.to, st, x.error).run().catch(() => {});
    if (st !== "fallido") continue;
    // El botón "Reservar" con foto se aceptó pero no se entregó (p. ej. WhatsApp no pudo bajar la foto): se reenvía como texto
    // (el mismo mensaje de Gaspi, con el enlace). Si el problema es del destinatario, no tiene sentido: se avisa al equipo.
    if (cur?.kind === "cta_url" && !PERMANENTES.includes(codigoDe(x.error)) && x.to) {
      const ult = await env.DB.prepare("SELECT m.text FROM ia_messages m JOIN ia_chats c ON c.id=m.chat_id WHERE c.channel='whatsapp' AND c.contact=? AND m.role='assistant' AND m.text NOT LIKE '[%' ORDER BY m.id DESC LIMIT 1").bind(x.to).first().catch(() => null);
      if (ult?.text) { try { await enviarTexto(env, x.to, ult.text); continue; } catch { continue; } } // si el texto también falla, ya quedó registrado y avisado
    }
    await avisarFallo(env, x.to, x.error);
  }
}

// Envía texto (partido en trozos si supera el máximo de WhatsApp).
export async function enviarTexto(env, to, text) {
  const parts = [];
  let t = String(text || "").trim();
  while (t.length > 3800) { const cut = t.lastIndexOf("\n", 3800) > 1000 ? t.lastIndexOf("\n", 3800) : 3800; parts.push(t.slice(0, cut)); t = t.slice(cut).trim(); }
  if (t) parts.push(t);
  for (const p of parts) await graphPost(env, { recipient_type: "individual", to, type: "text", text: { preview_url: true, body: p } });
}

// Plantilla aprobada en Meta: lo único que se le puede mandar a alguien que no escribió en las últimas 24 h.
// params = textos de {{1}}, {{2}}… del cuerpo. intento: si falla (p. ej. la plantilla todavía no existe), no se avisa al equipo.
export async function enviarPlantilla(env, to, name, lang, params = []) {
  return graphPost(env, { recipient_type: "individual", to, type: "template", template: { name, language: { code: lang },
    components: params.length ? [{ type: "body", parameters: params.map((t) => ({ type: "text", text: String(t).slice(0, 200) })) }] : [] } }, { intento: true });
}

// Mensaje con hasta 3 botones de respuesta rápida. options: [[id, título (máx. 20 caracteres)], ...]
export async function enviarBotones(env, to, body, options) {
  await graphPost(env, { recipient_type: "individual", to, type: "interactive", interactive: { type: "button", body: { text: String(body).slice(0, 1024) },
    action: { buttons: options.slice(0, 3).map(([id, title]) => ({ type: "reply", reply: { id: String(id).slice(0, 256), title: String(title).slice(0, 20) } })) } } });
}

// Mensaje con botón de enlace ("Reservar ahora"): WhatsApp lo muestra como un botón que abre la página.
// Con foto (JPG o PNG por https), la imagen va arriba del mensaje, como en una vista previa.
export async function enviarBotonLink(env, to, body, url, label, foto = "", opts = {}) {
  await graphPost(env, { recipient_type: "individual", to, type: "interactive", interactive: { type: "cta_url",
    ...(foto ? { header: { type: "image", image: { link: foto } } } : {}),
    body: { text: String(body).slice(0, 1024) },
    action: { name: "cta_url", parameters: { display_text: String(label).slice(0, 20), url } } } }, opts);
}

// Marca el mensaje como leído (los dos tildes azules). Si falla, no importa.
export const marcarLeido = (env, id) => graphPost(env, { status: "read", message_id: id }).catch(() => {});
