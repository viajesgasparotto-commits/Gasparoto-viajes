// Dirección de un archivo de /assets con su versión: asset("conv.js") → /assets/conv.js?v=1a2b3c4d5e.
// La versión sale del contenido (scripts/build-assets.mjs): no hay que subirla a mano.
import { ASSET_VERSIONS } from "./assets-version.js";

export const asset = (file) => `/assets/${file}?v=${ASSET_VERSIONS[file] || "0"}`;
