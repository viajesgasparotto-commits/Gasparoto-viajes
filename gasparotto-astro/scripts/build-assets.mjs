// Calcula la versión de cada archivo de /assets con su contenido y la guarda en functions/lib/assets-version.js (generado, no se sube a git).
// Los /assets/* se cachean un año: si el contenido cambia, cambia la dirección y todos los visitantes reciben el nuevo. No hay números que subir a mano.
// Lo corren solos "npm install" y "npm run build"; en desarrollo: npm run assets.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../public/assets/", import.meta.url);
const v = {};
for (const f of readdirSync(dir).filter((x) => /\.(css|js)$/.test(x)).sort()) v[f] = createHash("sha256").update(readFileSync(new URL(f, dir))).digest("hex").slice(0, 10);
writeFileSync(new URL("../functions/lib/assets-version.js", import.meta.url),
  `// Generado por scripts/build-assets.mjs. No editar.\nexport const ASSET_VERSIONS = ${JSON.stringify(v, null, 2)};\n`);
console.log(`assets-version.js listo (${Object.keys(v).length} archivos)`);
