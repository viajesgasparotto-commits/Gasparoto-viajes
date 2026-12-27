// Aviso instantáneo a Bing y otros buscadores (protocolo IndexNow) cuando se publica o cambia una página. Google no lo usa: ahí va el sitemap.
// La clave es pública a propósito: el buscador la compara con el archivo /<clave>.txt del sitio. No da acceso a nada.
import { isProdHost, siteUrl } from "./seo.js";
export const INDEXNOW_KEY = "7c1f0a94e2b84d5f9a36c8d17be25043";

export async function avisarBuscadores(env, origin, paths) {
  const list = [...new Set(paths)].filter((p) => /^\/(blog|paquetes)\/[^/?]+\/$/.test(p)).slice(0, 20);
  if (!list.length || !isProdHost(env, new URL(origin))) return false; // vistas previas y pruebas no avisan
  const site = siteUrl(env);
  try {
    const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", signal: AbortSignal.timeout(5000), headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(site).host, key: INDEXNOW_KEY, keyLocation: `${site}/${INDEXNOW_KEY}.txt`, urlList: list.map((p) => site + p) }) });
    return r.ok;
  } catch { return false; }
}
