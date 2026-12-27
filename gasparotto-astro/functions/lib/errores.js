// Registro de fallas del servidor: quedan en la base para que un administrador las vea en el panel (Inicio → Estado del sistema).
// Antes solo iban a los registros de Cloudflare, que nadie mira. Nada de esto puede romper el pedido que lo llama.
// No se guardan datos de clientes: solo dónde falló y el mensaje técnico, sin direcciones de correo ni números largos.
const limpio = (s, n) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\S+@\S+/g, "[correo]").replace(/(token|key|secret|authorization)([=:\s]+)\S+/gi, "$1$2[oculto]").replace(/\+?\d[\d\s().-]{7,}\d/g, "[número]").replace(/\s+/g, " ").trim().slice(0, n);

export async function anotarError(db, donde, err) {
  const w = limpio(donde, 80), m = limpio(err?.message || err, 300);
  console.error(w + ":", m);
  if (!db) return;
  try {
    // La misma falla repetida suma en una fila: mil errores iguales no llenan la base.
    await db.prepare("INSERT INTO errores (donde, msg, n) VALUES (?, ?, 1) ON CONFLICT(donde, msg) DO UPDATE SET n = n + 1, visto = 0, at = CURRENT_TIMESTAMP").bind(w, m).run();
    if (Math.random() < 0.05) await db.prepare("DELETE FROM errores WHERE at < datetime('now', '-60 days')").run();
  } catch { /* sin base: queda en los registros de Cloudflare */ }
}

// Marca que una tarea programada corrió (para avisar si deja de hacerlo).
export const latido = (db, tarea) => db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind("latido_" + tarea, String(Date.now())).run().catch(() => {});

// Resumen para el panel (solo administradores).
export async function salud(db) {
  const [errs, cfg, dup] = await Promise.all([
    db.prepare("SELECT id, donde, msg, n, at FROM errores WHERE visto = 0 ORDER BY at DESC LIMIT 20").all().then((r) => r.results || []),
    db.prepare("SELECT key, value FROM settings WHERE key IN ('latido_cron', 'pay_err_pix', 'pay_err_mpar')").all().then((r) => r.results || []),
    db.prepare("SELECT id, day, message FROM bookings WHERE status='pagada' AND day >= date('now', '-3 hours') AND message LIKE '%recibido sin cupo%' ORDER BY id DESC LIMIT 10").all().then((r) => r.results || []),
  ]);
  const by = new Map(cfg.map((x) => [x.key, x.value])), pago = (k) => { try { return JSON.parse(by.get(k) || "null"); } catch { return null; } };
  const cron = Number(by.get("latido_cron")) || 0;
  return {
    errores: errs, cron: cron ? new Date(cron).toISOString() : "", cron_ok: cron ? Date.now() - cron < 30 * 60e3 : null,
    pagos: ["pix", "mpar"].map((k) => ({ medio: k, ...(pago("pay_err_" + k) || {}) })).filter((x) => x.at && Date.now() - Date.parse(x.at) < 7 * 864e5),
    sin_cupo: dup.map((r) => ({ id: r.id, day: r.day })),
  };
}
