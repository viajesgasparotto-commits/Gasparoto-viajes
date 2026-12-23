// Monedas por país: los precios se cargan en reales y se MUESTRAN convertidos según el país del visitante
// (Argentina → pesos, Brasil → reales, el resto → dólares). Apagado por defecto: con fx_cfg.on = 0 la web queda igual que siempre.
// - El HTML no cambia (lo comparten todos los visitantes y Google): la conversión la hace /assets/moneda.js en el navegador con /api/fx.
// - Cotización de mercado (open.er-api.com, reales → pesos y dólares) guardada en settings y renovada cada 12 h; encima, el margen
//   del panel (comisión de Mercado Pago y movimiento del día). Se puede fijar a mano cada moneda.
// - Lo que se cobra no cambia: Pix en reales; Mercado Pago Argentina en pesos con esta misma cotización (ver mparRate en mpar.js),
//   así el precio en pesos que ve el cliente es el que paga. El monto queda fijo al crear el pago.
// - Freno de emergencia sin tocar el panel: variable FX_OFF=1 en Cloudflare.
export const FX_CFG = "fx_cfg", FX_RATES = "fx_rates";
export const FX_SRC = "https://open.er-api.com/v6/latest/BRL";
const STALE_MS = 12 * 3600e3;
const get = async (db, k) => (await db.prepare("SELECT value FROM settings WHERE key=?").bind(k).first().catch(() => null))?.value || "";
const put = (db, k, v) => db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(k, v).run();
const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : 0; };
const parse = (s) => { try { return JSON.parse(s) || {}; } catch { return {}; } };

export async function fxCfg(db) {
  const c = parse(await get(db, FX_CFG));
  return { on: c.on === 1 || c.on === true, margin: c.margin === undefined ? 4 : num(c.margin, 0, 30), manual: { ARS: num(c.manual?.ARS, 0, 100000), USD: num(c.manual?.USD, 0, 10) } };
}
export async function setFxCfg(db, b) {
  const c = await fxCfg(db);
  if (b.on !== undefined) c.on = !!b.on;
  if (b.margin !== undefined) { const m = Number(b.margin); if (!(Number.isFinite(m) && m >= 0 && m <= 30)) return false; c.margin = Math.round(m * 10) / 10; }
  for (const k of ["ARS", "USD"]) if (b.manual && b.manual[k] !== undefined) {
    const v = Number(b.manual[k] || 0);
    if (!(Number.isFinite(v) && v >= 0 && v <= (k === "ARS" ? 100000 : 10))) return false;
    c.manual[k] = v;
  }
  await put(db, FX_CFG, JSON.stringify({ on: c.on ? 1 : 0, margin: c.margin, manual: c.manual }));
  return true;
}
// Cotización de mercado guardada: { ARS, USD, at (ms) }. Valores fuera de rango se descartan.
export async function fxMarket(db) {
  const r = parse(await get(db, FX_RATES));
  return { ARS: num(r.ARS, 1, 100000), USD: num(r.USD, 0.01, 10), at: Number(r.at) || 0 };
}
// Renueva la cotización si tiene más de 12 h (o si force). Nunca rompe nada: si la fuente falla, queda la anterior.
// - Si falla, no se reintenta en cada visita: como mucho un intento cada 30 min (antes cada carga de página volvía a pedirla).
// - Un salto de más del 30% no se toma de una: queda como "candidata" y se acepta si un intento posterior (30 min o más después)
//   la confirma dentro de un 5%. Así una devaluación real entra sola en ~30 min y un dato roto de la fuente no.
const RETRY_MS = 30 * 60e3, FX_TRY = "fx_try", FX_CAND = "fx_cand";
export async function refreshFx(env, force = false) {
  const db = env.DB, m = await fxMarket(db);
  if (!force && m.at && Date.now() - m.at < STALE_MS) return { ok: true, cached: true, ...m };
  if (!force && Date.now() - (Number(await get(db, FX_TRY)) || 0) < RETRY_MS) return { ok: false, error: "esperando para reintentar", ...m };
  await put(db, FX_TRY, String(Date.now())).catch(() => {});
  try {
    const r = await fetch(FX_SRC, { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    const ARS = num(j?.rates?.ARS, 1, 100000), USD = num(j?.rates?.USD, 0.01, 10);
    if (!r.ok || j?.result !== "success" || !ARS || !USD) return { ok: false, error: "respuesta inválida", ...m };
    if (m.ARS && Math.abs(ARS / m.ARS - 1) > 0.3) {
      const c = parse(await get(db, FX_CAND)), age = Date.now() - (Number(c.at) || 0);
      const confirma = c.ARS > 0 && Math.abs(ARS / c.ARS - 1) <= 0.05 && age >= RETRY_MS && age < 48 * 3600e3;
      if (!confirma) {
        if (!(c.ARS > 0 && Math.abs(ARS / c.ARS - 1) <= 0.05 && age < 48 * 3600e3)) await put(db, FX_CAND, JSON.stringify({ ARS, USD, at: Date.now() })).catch(() => {});
        return { ok: false, error: `salto grande de la cotización (${m.ARS} → ${ARS}): se confirma en el próximo intento`, ...m };
      }
    }
    const out = { ARS: Math.round(ARS * 100) / 100, USD: Math.round(USD * 10000) / 10000, at: Date.now() };
    await put(db, FX_RATES, JSON.stringify(out));
    return { ok: true, ...out };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 120), ...m }; }
}
// Cotización de mercado de más de 3 días (la fuente no responde): no se usa para mostrar ni para cobrar en pesos,
// salvo que esa moneda tenga una cotización fijada a mano. Con la inflación argentina, un dato viejo vende barato.
const OLD_MS = 3 * 864e5;
// Cotización efectiva (con margen o la fijada a mano). on = encendido y con las dos monedas disponibles.
export async function fxQuote(env) {
  const db = env.DB, [c, m] = await Promise.all([fxCfg(db), fxMarket(db)]);
  const fresh = m.at > 0 && Date.now() - m.at < OLD_MS;
  const eff = (k, dec) => (c.manual[k] > 0 ? c.manual[k] : m[k] && fresh ? Math.round(m[k] * (1 + c.margin / 100) * 10 ** dec) / 10 ** dec : 0);
  const rates = { BRL: 1, ARS: eff("ARS", 2), USD: eff("USD", 4) };
  const off = String(env.FX_OFF || "") === "1";
  return { on: !off && c.on && rates.ARS > 0 && rates.USD > 0, cfg: c, market: m, rates };
}
// Pesos por real que se cobran con Mercado Pago cuando las monedas por país están encendidas (0 = no aplica).
export async function fxArsRate(env) {
  const q = await fxQuote(env);
  return q.on ? q.rates.ARS : 0;
}
export const curFor = (country) => (country === "AR" ? "ARS" : country === "BR" ? "BRL" : "USD");
