// Borra de la caché de Cloudflare los archivos de /assets de la versión actual, para que se guarden de nuevo ya correctos.
// Se corre un minuto después de publicar (lo hace .github/workflows/publicar.yml). Necesita CLOUDFLARE_API_TOKEN con "Cache Purge" y "Zone Read".
import { asset } from "../functions/lib/assets.js";
import { ASSET_VERSIONS } from "../functions/lib/assets-version.js";

const sitio = process.env.SITIO || "gasparottoviajes.com", clave = process.env.CLOUDFLARE_API_TOKEN;
const files = Object.keys(ASSET_VERSIONS).map((f) => `https://${sitio}${asset(f)}`);
const pedir = async (ruta, init = {}) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4${ruta}`, { ...init, headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.success) throw new Error(`Cloudflare respondió ${r.status}: ${d.errors?.[0]?.message || "sin detalle"}`);
  return d.result;
};
try {
  if (!clave) throw new Error("falta CLOUDFLARE_API_TOKEN");
  const zona = (await pedir(`/zones?name=${sitio}`))[0];
  if (!zona) throw new Error("la clave no ve el dominio");
  // Cloudflare acepta hasta 30 direcciones por pedido.
  for (let i = 0; i < files.length; i += 30) await pedir(`/zones/${zona.id}/purge_cache`, { method: "POST", body: JSON.stringify({ files: files.slice(i, i + 30) }) });
  console.log(`${files.length} archivos renovados`);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
