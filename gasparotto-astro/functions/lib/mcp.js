// Conector de Claude para el blog y los paquetes/servicios: servidor MCP (Model Context Protocol) por HTTP, sin estado y sin sesión.
// Se agrega en claude.ai › Personalizar › Conectores › Agregar conector personalizado, con la dirección que da el panel
// (Conectar Claude): https://<sitio>/mcp/<clave>, autenticación "Sin inicio de sesión". También acepta la clave en
// "Authorization: Bearer <clave>" o "x-api-key" (por si se usa desde Claude Code u otro cliente).
//
// Qué puede hacer Claude: ver, buscar y revisar categorías, notas, paquetes y servicios (mcp-blog.js); crear y editar notas, paquetes y servicios
// (mcp-paquetes.js); subir imágenes desde una URL. No puede borrar nada, ni tocar reservas, disponibilidad ni usuarios.
// Con una clave "solo borradores" todo queda en borrador y no puede modificar lo publicado; con "puede publicar",
// Claude puede publicar si se lo pedís.
// Las notas se guardan con la misma lógica que el panel (manejarContenido): sanitizado, slug, SEO, redirecciones y autoría.
import { manejarContenido } from "./api/contenido.js";
import { IMG_TYPES, sniffImage } from "./api/medios.js";
import { lockedOut, noteFail } from "./api/guard.js";
import { ensureSchema } from "./schema.js";
import { purge } from "./edge.js";
import { stripTags } from "./seo.js";
import { avisosDe, buscarFotos, listarEntradas, publicarEntradas, reemplazarEnVarias, reemplazarTexto, resultados, revisarEntradas, state } from "./mcp-blog.js";
import { ALTA, canibalizacion, leerTemas, parecidas } from "./mcp-canibal.js";
import { logActivity, parseLinks } from "./activity.js";
import { avisarBuscadores } from "./indexnow.js";
import { PKG_TOOLS, PKG_GUIDE, callPkgTool } from "./mcp-paquetes.js";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

// ---------- Claves ----------
export async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// gvk_ + 40 caracteres aleatorios (base64url). Se muestra una sola vez; en la base queda el hash.
export function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(30));
  return "gvk_" + btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function tokenOf(request, url) {
  const fromPath = url.pathname.replace(/^\/mcp\/?/, "").split("/")[0];
  if (/^gvk_[\w-]{20,}$/.test(fromPath)) return fromPath;
  const auth = request.headers.get("authorization") || "";
  const m = auth.match(/^Bearer\s+(gvk_[\w-]{20,})$/i);
  if (m) return m[1];
  const k = (request.headers.get("x-api-key") || "").trim();
  return /^gvk_[\w-]{20,}$/.test(k) ? k : "";
}

// ---------- Texto de ayuda que recibe Claude al conectarse ----------
function guide(env, key) {
  const pt = !/^es/i.test(String(env.SITE_LANG || "pt-BR"));
  return [
    `Conector del blog y de los paquetes y servicios de ${env.BRAND_NAME || "la agencia"} (${String(env.SITE_URL || "").replace(/\/$/, "")}).`,
    pt ? "El público es brasileño: escribí las notas en portugués de Brasil, salvo que te pidan otro idioma." : "Escribí las notas en español rioplatense, salvo que te pidan otro idioma.",
    key.can_publish
      ? "Esta clave PUEDE publicar y corregir notas publicadas. Aun así, creá las notas como borrador y publicá solo si la persona lo pide explícitamente."
      : key.can_edit_live
        ? "Esta clave crea borradores y PUEDE corregir notas ya publicadas: los cambios en una nota publicada se ven en el sitio enseguida, así que hacelos solo si la persona lo pide y cambiá solo lo que pidió. Antes de cada cambio se guarda una copia: con blog_versiones_entrada y blog_restaurar_version se vuelve atrás. No puede publicar notas nuevas ni despublicar."
        : "Esta clave crea y edita SOLO borradores: no puede publicar ni modificar notas ya publicadas. Avisale a la persona que revise el borrador en el panel (Blog) y lo publique desde ahí.",
    "Canibalización (lo que más le importa al dueño): una búsqueda de Google, una sola nota. Antes de proponer o escribir cada nota pasá la idea por blog_canibalizacion con 'tema'. Si dice 'misma búsqueda', no escribas otra: mejorá la que existe. Si otra nota ya lo contesta en una sección, decidí cuál es la principal; en la general dejá dos líneas y un enlace a la específica. No propongas listas de temas sin haberlos pasado todos por ese control.",
    "Antes de escribir: mirá las categorías (blog_listar_categorias); blog_listar_entradas sirve para buscar notas (devuelve el total; si trae 'siguiente', hay más: pedilas con 'desde'); usá sitio_listar_paquetes para enlazar 2 o 3 paquetes o servicios relacionados con enlaces internos (/paquetes/<slug>/).",
    "Formato del contenido (HTML): párrafos <p>, secciones con <h2> (al menos 3) y <h3> si hace falta, listas <ul>/<ol>, <strong>, enlaces <a href>. No pongas <h1> (el título va aparte) ni estilos en línea.",
    'Cuadros del sitio: <div class="gvb-dato"><strong>Dato útil</strong><p>…</p></div> y <div class="gvb-tip"><strong>Dica da agência</strong><p>…</p></div>. Cita destacada: <blockquote><p>…</p></blockquote>.',
    "SEO: título de 42 a 60 caracteres con la palabra clave adelante y un dato concreto que invite a tocar (precio, horario, \"grátis\", cantidad), sin el nombre de la agencia; descripción para Google (seo_description) de 70 a 160; resumen corto (excerpt) de una o dos frases; 600 palabras o más; datos concretos y verificables (precios y horarios de la agencia solo si salen de sitio_listar_paquetes).",
    "Para corregir algo puntual de una nota (un precio, una frase, un enlace) usá blog_reemplazar_texto en vez de reenviar todo el contenido con blog_editar_entrada. Para encontrar todas las notas que dicen algo, blog_listar_entradas con 'texto'; si el cambio es el mismo en varias, blog_reemplazar_en_varias (primero con solo_ver).",
    "Qué funciona: antes de elegir temas o decidir qué actualizar, mirá blog_resultados (visitas y toques de WhatsApp por nota).",
    key.can_publish ? "Para publicar varias notas o repartirlas en el tiempo usá blog_publicar_entradas: mostrale antes el calendario (solo_ver) a la persona y publicá cuando lo apruebe." : "",
    "Fuentes consultadas: van en 'fuentes' (el sitio las muestra al pie de la nota), no hace falta escribirlas dentro del contenido.",
    "Control: al guardar, la herramienta devuelve avisos (enlaces rotos, precios que no coinciden con el producto, falta de foto). Corregí los importantes antes de dar la nota por terminada. blog_revisar_entradas hace el mismo control sobre muchas notas.",
    "Imagen principal: primero fijate con blog_buscar_fotos si ya hay una foto del lugar en el sitio, y preferí las menos usadas; si no, y si tenés una URL https de una imagen con permiso de uso, subila con blog_subir_imagen y usá la dirección /media/… que devuelve; si no hay ninguna, dejá la nota sin imagen y avisá que falta.",
    "Al terminar, pasale a la persona el enlace de edición del panel que devuelve la herramienta.",
    PKG_GUIDE,
  ].filter(Boolean).join("\n");
}

// ---------- Markdown mínimo → HTML (por si Claude manda Markdown en vez de HTML) ----------
const escH = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function inline(s) {
  return escH(s)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
}
export function mdToHtml(md) {
  const out = [], lines = String(md || "").replace(/\r/g, "").split("\n");
  let list = null, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } if (list) { out.push(`</${list}>`); list = null; } };
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) { flush(); continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)$/))) { flush(); const n = Math.min(4, m[1].length); out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if ((m = l.match(/^#\s+(.*)$/))) { flush(); out.push(`<h2>${inline(m[1])}</h2>`); continue; }
    if ((m = l.match(/^>\s?(.*)$/))) { flush(); out.push(`<blockquote><p>${inline(m[1])}</p></blockquote>`); continue; }
    if ((m = l.match(/^[-*]\s+(.*)$/)) || (m = l.match(/^\d+[.)]\s+(.*)$/))) {
      const kind = /^\d/.test(l) ? "ol" : "ul";
      if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; }
      if (list !== kind) { if (list) out.push(`</${list}>`); out.push(`<${kind}>`); list = kind; }
      out.push(`<li>${inline(m[1])}</li>`); continue;
    }
    if (list) { out.push(`</${list}>`); list = null; }
    para.push(l);
  }
  flush();
  return out.join("\n");
}
const looksHtml = (s) => /<(p|h2|h3|ul|ol|div|blockquote|strong|a)\b/i.test(String(s || ""));

// ---------- Herramientas ----------
const STR = (description, extra = {}) => ({ type: "string", description, ...extra });
const POST_FIELDS = {
  titulo: STR("Título de la nota (30 a 60 caracteres ideal)."),
  contenido: STR("Cuerpo de la nota en HTML (recomendado) o Markdown. Sin <h1>."),
  formato: { type: "string", enum: ["html", "markdown"], description: "Formato de 'contenido'. Por defecto se detecta solo." },
  resumen: STR("Resumen corto (excerpt): una o dos frases. Si falta, se arma solo desde el contenido."),
  categoria: STR("Categoría del blog: la clave o el nombre de blog_listar_categorias."),
  seo_titulo: STR("Título para Google (opcional; si falta se usa el título)."),
  seo_descripcion: STR("Descripción para Google, 70 a 160 caracteres."),
  imagen: STR("Imagen principal: dirección /media/… devuelta por blog_subir_imagen, o una URL https."),
  imagen_alt: STR("Texto alternativo de la imagen (describe lo que se ve)."),
  fuentes: { type: "array", maxItems: 8, items: { type: "object", properties: { nombre: STR("Nombre de la fuente, ej. Turismo de Buenos Aires."), url: STR("Dirección https.") }, required: ["url"] }, description: "Fuentes consultadas (hasta 8). Se muestran al pie de la nota. Reemplazan a las anteriores." },
  relacionadas: { type: "array", maxItems: 3, items: { type: "integer" }, description: "Ids de hasta 3 notas para 'Continue lendo'. Vacío = las elige el sitio." },
  slug: STR("Dirección web (opcional; se genera desde el título)."),
  fecha_publicacion: STR("YYYY-MM-DD para programarla (opcional). Vacía = cuando se publique."),
  publicar: { type: "boolean", description: "true = publicar ya. Solo funciona si la clave puede publicar y la persona lo pidió. Por defecto, borrador." },
};
// Corregir notas ya publicadas: claves que pueden publicar o con el permiso "corrige publicadas".
const canLive = (key) => !!(key && (key.can_publish || key.can_edit_live));
const VERSION_FIELDS = ["slug", "title", "excerpt", "content", "image", "image_alt", "category", "seo_title", "seo_description", "legacy_id", "related_ids", "video", "sources"];
const versionData = (post) => { const data = {}; for (const k of VERSION_FIELDS) data[k] = post[k] == null ? "" : post[k]; return JSON.stringify(data); };
// Lo mismo que saveVersion, como consultas sueltas para sumarlas a una tanda.
const versionStatements = (db, post, by) => [
  db.prepare("INSERT INTO post_versions (post_id, data, by_name) VALUES (?,?,?)").bind(post.id, versionData(post), String(by || "").slice(0, 120)),
  db.prepare("DELETE FROM post_versions WHERE post_id=? AND id NOT IN (SELECT id FROM post_versions WHERE post_id=? ORDER BY id DESC LIMIT 20)").bind(post.id, post.id),
];
async function saveVersion(db, post, by) {
  const r = await db.prepare("INSERT INTO post_versions (post_id, data, by_name) VALUES (?,?,?)").bind(post.id, versionData(post), String(by || "").slice(0, 120)).run();
  await db.prepare("DELETE FROM post_versions WHERE post_id=? AND id NOT IN (SELECT id FROM post_versions WHERE post_id=? ORDER BY id DESC LIMIT 20)").bind(post.id, post.id).run().catch(() => {});
  return r.meta?.last_row_id || 0;
}

const TOOLS = [
  { name: "blog_listar_categorias", title: "Categorías del blog", description: "Lista las categorías del blog (clave, nombre y cuántas notas tiene cada una).", inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true } },
  { name: "blog_listar_entradas", title: "Notas del blog", description: "Lista y busca notas del blog, la más nueva primero (id, título, estado, categoría, fecha y dirección). Devuelve el total; si hay más, 'siguiente' es el valor de 'desde' para la próxima tanda. Sirve para no repetir temas, enlazar notas entre sí y encontrar todas las que mencionan algo.", inputSchema: { type: "object", properties: { buscar: STR("Palabras del título o la dirección, sin importar tildes ni mayúsculas (tienen que estar todas)."), texto: STR("Frase exacta dentro del contenido, con sus tildes (ej. \"R$ 150\" o \"/paquetes/tango-porteno/\"). Devuelve el fragmento donde aparece."), estado: { type: "string", enum: ["todas", "publicadas", "borradores", "programadas"], description: "Por defecto, todas." }, categoria: STR("Solo de esta categoría (clave o nombre)."), sin_imagen: { type: "boolean", description: "true = solo las que no tienen imagen principal." }, limite: { type: "integer", minimum: 1, maximum: 100, description: "Resultados por tanda (por defecto 30)." }, desde: { type: "integer", minimum: 0, description: "Cuántas saltear: el valor de 'siguiente' de la tanda anterior." } } }, annotations: { readOnlyHint: true } },
  { name: "blog_ver_entrada", title: "Ver una nota", description: "Devuelve una nota completa (incluido el HTML del contenido) por id o por dirección.", inputSchema: { type: "object", properties: { id: { type: "integer" }, slug: STR("Dirección de la nota.") } }, annotations: { readOnlyHint: true } },
  { name: "blog_canibalizacion", title: "Notas que se pisan", description: "Evita que dos notas compitan por la misma búsqueda de Google. Con 'tema' (la idea o el título de una nota nueva, en portugués): dice si ya hay una nota para eso, qué secciones de otras ya lo contestan y qué productos conviene enlazar. Usalo SIEMPRE antes de escribir. Con 'id': lo mismo para una nota que ya existe. Sin nada: revisa todo el blog y lista los pares a mirar, con las visitas de cada uno. No cambia nada.", inputSchema: { type: "object", properties: { tema: STR("Idea o título de la nota, ej. Onde comer carne em Buenos Aires."), id: { type: "integer", description: "Id de una nota existente." }, incluir_borradores: { type: "boolean", description: "Solo para todo el blog: false = mirar únicamente las publicadas." }, limite: { type: "integer", minimum: 1, maximum: 100, description: "Pares a mostrar (por defecto 40)." } } }, annotations: { readOnlyHint: true } },
  { name: "blog_crear_entrada", title: "Crear una nota", description: "Crea una nota del blog. Si ya hay una para la misma búsqueda no la crea y dice cuál es (ver 'es_distinta'). Queda como BORRADOR salvo que la clave pueda publicar y 'publicar' sea true. Devuelve el id, la dirección y el enlace para editarla en el panel.", inputSchema: { type: "object", properties: { ...POST_FIELDS, es_distinta: STR("Solo si el conector avisó que ya hay una nota para esa búsqueda y aun así corresponde otra: qué pregunta distinta responde esta.") }, required: ["titulo", "contenido"] }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false } },
  { name: "blog_editar_entrada", title: "Editar una nota", description: "Cambia solo los campos que mandes de una nota existente. Con una clave 'solo borradores' únicamente se pueden editar borradores; con 'corrige publicadas' o 'puede publicar' también las publicadas (el cambio se ve enseguida y antes se guarda una copia de la versión anterior).", inputSchema: { type: "object", properties: { id: { type: "integer", description: "Id de la nota (de blog_listar_entradas)." }, ...POST_FIELDS }, required: ["id"] }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true } },
  { name: "blog_reemplazar_texto", title: "Cambiar un texto de una nota", description: "Cambia frases puntuales del contenido sin reenviar la nota entera: ideal para precios, enlaces, datos o erratas. 'buscar' tiene que ser igual al HTML guardado y aparecer una sola vez (o usar todas: true). Si un cambio no se puede hacer, no se hace ninguno. Mismos permisos que blog_editar_entrada; en notas publicadas se ve enseguida y antes se guarda una copia.", inputSchema: { type: "object", properties: { id: { type: "integer", description: "Id de la nota." }, cambios: { type: "array", minItems: 1, maxItems: 30, items: { type: "object", properties: { buscar: STR("Texto o HTML actual, exacto."), reemplazar: STR("Texto o HTML nuevo. Vacío = borrarlo."), todas: { type: "boolean", description: "true = cambiar todas las veces que aparece." } }, required: ["buscar", "reemplazar"] }, description: "Cambios, en orden." } }, required: ["id", "cambios"] }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false } },
  { name: "blog_reemplazar_en_varias", title: "Cambiar un texto en varias notas", description: "Hace los mismos cambios en varias notas a la vez (hasta 20): un precio que subió, un enlace que cambió, un dato repetido. Primero buscá cuáles lo dicen con blog_listar_entradas y 'texto'; con solo_ver: true muestra qué cambiaría sin tocar nada. En cada nota es todo o nada; las que no tienen el texto quedan igual y se informan. Antes guarda una copia de cada una. Los mismos permisos que blog_reemplazar_texto.", inputSchema: { type: "object", properties: { ids: { type: "array", minItems: 1, maxItems: 20, items: { type: "integer" }, description: "Ids de las notas." }, cambios: { type: "array", minItems: 1, maxItems: 30, items: { type: "object", properties: { buscar: STR("Texto o HTML actual, exacto."), reemplazar: STR("Texto o HTML nuevo. Vacío = borrarlo."), todas: { type: "boolean", description: "true = cambiar todas las veces que aparece en cada nota." } }, required: ["buscar", "reemplazar"] } }, solo_ver: { type: "boolean", description: "true = muestra qué cambiaría, sin cambiar nada." } }, required: ["ids", "cambios"] }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false } },
  { name: "blog_publicar_entradas", title: "Publicar o programar notas", description: "Publica una lista de borradores (hasta 60), o los programa repartidos en el tiempo con 'fecha' y 'por_dia' (salen solos ese día). Solo funciona si la clave puede publicar y la persona lo pidió. Deja afuera, y explica por qué, las notas con problemas importantes: sin foto, sin descripción para Google, enlaces rotos, precios que no coinciden o eventos pasados. Con solo_ver: true muestra el calendario sin publicar. También cambia la fecha de las que ya estaban programadas.", inputSchema: { type: "object", properties: { ids: { type: "array", minItems: 1, maxItems: 60, items: { type: "integer" }, description: "Ids de las notas, en el orden en que tienen que salir." }, fecha: STR("YYYY-MM-DD del primer día (opcional; por defecto, hoy)."), por_dia: { type: "integer", minimum: 1, maximum: 20, description: "Cuántas salen por día. Sin esto salen todas el mismo día." }, solo_ver: { type: "boolean", description: "true = muestra qué saldría y cuándo, sin publicar." }, con_problemas: { type: "boolean", description: "true = publicar también las que tienen problemas importantes. Solo si la persona los vio y lo pidió." } }, required: ["ids"] }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true } },
  { name: "blog_resultados", title: "Resultados de las notas", description: "Cuántas visitas y toques de WhatsApp tuvo cada nota publicada en los últimos días, comparado con el período anterior. Sirve para elegir qué temas repetir, qué nota actualizar y cuáles no lee nadie. Son visitas contadas por el sitio, no posiciones en Google.", inputSchema: { type: "object", properties: { dias: { type: "integer", minimum: 1, maximum: 180, description: "Por defecto 30." }, orden: { type: "string", enum: ["visitas", "menos_visitas", "whatsapp", "suben", "bajan"], description: "Por defecto, visitas." }, buscar: STR("Palabras del título o la dirección (opcional)."), limite: { type: "integer", minimum: 1, maximum: 100, description: "Por defecto 30." }, desde: { type: "integer", minimum: 0 } } }, annotations: { readOnlyHint: true } },
  { name: "blog_revisar_entradas", title: "Revisar notas", description: "Controla notas y dice qué corregir, sin cambiar nada: falta de foto, enlaces internos rotos o a algo sin publicar, precios en R$ que no coinciden con el producto enlazado, eventos que ya pasaron, largo, secciones y datos para Google. Revisa 30 por vez (hasta 60): seguí con 'desde' = 'siguiente'.", inputSchema: { type: "object", properties: { ids: { type: "array", maxItems: 60, items: { type: "integer" }, description: "Solo estas notas (opcional)." }, estado: { type: "string", enum: ["todas", "publicadas", "borradores", "programadas"], description: "Por defecto, todas." }, solo_importantes: { type: "boolean", description: "true = deja afuera las sugerencias menores." }, limite: { type: "integer", minimum: 1, maximum: 60, description: "Notas por tanda (por defecto 30)." }, desde: { type: "integer", minimum: 0 } } }, annotations: { readOnlyHint: true } },
  { name: "blog_versiones_entrada", title: "Versiones anteriores de una nota", description: "Lista las copias guardadas de una nota publicada (se guarda una antes de cada cambio hecho desde Claude): id de la versión, fecha, título y quién la cambió.", inputSchema: { type: "object", properties: { id: { type: "integer", description: "Id de la nota." } }, required: ["id"] }, annotations: { readOnlyHint: true } },
  { name: "blog_restaurar_version", title: "Volver a una versión anterior", description: "Deja la nota como estaba en una versión anterior (de blog_versiones_entrada). Antes guarda una copia de cómo está ahora, así que también se puede deshacer. No cambia si está publicada o no.", inputSchema: { type: "object", properties: { id: { type: "integer", description: "Id de la nota." }, version: { type: "integer", description: "Id de la versión (de blog_versiones_entrada)." } }, required: ["id", "version"] } },
  { name: "blog_buscar_fotos", title: "Fotos del sitio", description: "Busca entre las fotos principales que ya están en notas y productos, por lo que se ve en ellas o por el título. Devuelve la dirección /media/… para reutilizarla y cuántas veces se usó. Antes de elegir, comprobá que la descripción corresponda.", inputSchema: { type: "object", properties: { buscar: STR("Qué se tiene que ver, ej. Caminito, show de tango, Tigre."), limite: { type: "integer", minimum: 1, maximum: 40, description: "Por defecto 12." } }, required: ["buscar"] }, annotations: { readOnlyHint: true } },
  { name: "blog_subir_imagen", title: "Subir una imagen", description: "Descarga una imagen desde una URL https (JPG, PNG, WEBP, GIF o AVIF, hasta 8 MB) y la guarda en el sitio. Devuelve la dirección /media/… para usar en 'imagen', 'galeria' o dentro del contenido (notas, paquetes y servicios). Usá solo imágenes con permiso de uso.", inputSchema: { type: "object", properties: { url: STR("URL https de la imagen.") }, required: ["url"] }, annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true } },
  { name: "sitio_listar_paquetes", title: "Paquetes y servicios", description: "Lista los paquetes y servicios publicados (título, categoría, precio desde y dirección) para enlazarlos desde las notas.", inputSchema: { type: "object", properties: { buscar: STR("Texto a buscar (opcional).") } }, annotations: { readOnlyHint: true } },
  ...PKG_TOOLS,
];

const ok = (data, text) => ({ content: [{ type: "text", text: text || JSON.stringify(data) }], structuredContent: data });
const fail = (text) => ({ content: [{ type: "text", text }], isError: true });

// Llama al mismo código que usa el panel para guardar una nota.
async function savePost(env, origin, user, method, id, body) {
  const url = new URL(`${origin}/api/posts${id ? "/" + id : ""}`);
  const request = new Request(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const ctx = {};
  const r = await manejarContenido({ ctx, request, env, url, res: "posts", id: id ? String(id) : undefined, method, user });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, j };
}

function fieldsFrom(a, prev = {}) {
  const has = (k) => a[k] !== undefined && a[k] !== null;
  const d = {};
  if (has("titulo")) d.title = String(a.titulo).trim();
  if (has("contenido")) {
    const c = String(a.contenido);
    d.content = a.formato === "markdown" || (a.formato !== "html" && !looksHtml(c)) ? mdToHtml(c) : c;
  }
  if (has("resumen")) d.excerpt = String(a.resumen);
  if (has("categoria")) d.category = String(a.categoria);
  if (has("seo_titulo")) d.seo_title = String(a.seo_titulo);
  if (has("seo_descripcion")) d.seo_description = String(a.seo_descripcion);
  if (has("imagen")) d.image = String(a.imagen);
  if (has("imagen_alt")) d.image_alt = String(a.imagen_alt);
  if (has("slug")) d.slug = String(a.slug);
  if (has("fecha_publicacion")) d.publish_date = String(a.fecha_publicacion);
  if (has("fuentes")) d.sources = (Array.isArray(a.fuentes) ? a.fuentes : []).map((x) => ({ label: x?.nombre, url: x?.url }));
  if (has("relacionadas")) d.related_ids = (Array.isArray(a.relacionadas) ? a.relacionadas : []).join(",");
  return { ...prev, ...d };
}

async function callTool(name, a, { env, key, user, origin }) {
  const db = env.DB;
  const site = String(env.SITE_URL || origin).replace(/\/$/, "");
  const editLink = (id) => `${origin}/admin/#posts/${id}`;
  if (name === "blog_listar_categorias") {
    const rows = (await db.prepare("SELECT c.slug, c.label, c.description, (SELECT COUNT(*) FROM posts p WHERE p.category=c.slug) AS notas FROM categories c WHERE c.kind='posts' ORDER BY c.sort_order, c.id").all()).results;
    return ok({ categorias: rows.map((c) => ({ clave: c.slug, nombre: c.label, descripcion: c.description || "", notas: c.notas })) });
  }
  if (name === "blog_listar_entradas") {
    const l = await listarEntradas(db, a, site);
    return l.error ? fail(l.error) : ok(l);
  }
  if (name === "blog_revisar_entradas") return ok(await revisarEntradas(db, a, site));
  if (name === "blog_canibalizacion") { const x = await canibalizacion(db, a, site, state); return x.error ? fail(x.error) : ok(x); }
  if (name === "blog_resultados") return ok(await resultados(db, a, site));
  if (name === "blog_publicar_entradas") {
    if (!key.can_publish && a.solo_ver !== true) return fail("Esta clave no puede publicar. Un administrador puede darle el permiso en el panel → Conectar Claude → Permiso → “Puede publicar” (la dirección no cambia). Mientras tanto, las notas se publican desde el panel → Blog.");
    const x = await publicarEntradas(db, a, site, user.id);
    if (x.error) return fail(x.error);
    if (x.hecho) {
      const live = x.notas.filter((n) => n.estado === "publicada").map((n) => new URL(n.direccion).pathname);
      await logActivity(db, user, "publicó", "entrada", x.notas[0].id, x.notas.length === 1 ? x.notas[0].titulo : `${x.notas.length} notas`, `vía Claude (${key.name}) · ${x.notas.map((n) => "#" + n.id).join(" ")}`);
      await purge(origin, ["/blog/", ...live]).catch(() => {});
      if (live.length) await avisarBuscadores(env, origin, live);
    }
    return ok(x);
  }
  if (name === "blog_reemplazar_en_varias") {
    const x = await reemplazarEnVarias(db, a, { canLive: canLive(key), copia: versionStatements, by: `Claude (${key.name})`, userId: user.id });
    if (x.error) return fail(x.error);
    if (x.hecho) {
      const paths = x.cambiadas.filter((n) => n.estado === "publicada").map((n) => `/blog/${n.slug}/`);
      await logActivity(db, user, "editó", "entrada", x.cambiadas[0].id, x.cambiadas.length === 1 ? x.cambiadas[0].titulo : `${x.cambiadas.length} notas`, `vía Claude (${key.name}) · mismo cambio en ${x.cambiadas.map((n) => "#" + n.id).join(" ")}`);
      await purge(origin, ["/blog/", ...paths]).catch(() => {});
      if (paths.length) await avisarBuscadores(env, origin, paths);
    }
    return ok(x);
  }
  if (name === "blog_buscar_fotos") { const l = await buscarFotos(db, a); return l.error ? fail(l.error) : ok(l); }
  if (name === "blog_reemplazar_texto") {
    const p = await db.prepare("SELECT content FROM posts WHERE id=?").bind(Number(a.id) || 0).first();
    if (!p) return fail("No existe una nota con ese id.");
    const x = reemplazarTexto(p.content, a.cambios);
    if (x.error) return fail(x.error);
    return callTool("blog_editar_entrada", { id: a.id, contenido: x.content, formato: "html" }, { env, key, user, origin });
  }
  if (name === "blog_ver_entrada") {
    const p = a.id ? await db.prepare("SELECT * FROM posts WHERE id=?").bind(Number(a.id)).first() : a.slug ? await db.prepare("SELECT * FROM posts WHERE slug=?").bind(String(a.slug)).first() : null;
    if (!p) return fail("No encontré esa nota. Usá blog_listar_entradas para ver los ids.");
    return ok({ id: p.id, titulo: p.title, slug: p.slug, estado: state(p), categoria: p.category, resumen: p.excerpt, seo_titulo: p.seo_title, seo_descripcion: p.seo_description, imagen: p.image, imagen_alt: p.image_alt, fecha_publicacion: p.publish_date, fuentes: parseLinks(p.sources).map((x) => ({ nombre: x.label, url: x.url })), relacionadas: String(p.related_ids || "").split(",").filter(Boolean).map(Number), contenido: p.content, direccion: `${site}/blog/${p.slug}/` });
  }
  if (name === "sitio_listar_paquetes") {
    const q = String(a.buscar || "").trim().toLowerCase();
    const rows = (await db.prepare("SELECT slug, title, category, price, excerpt FROM packages WHERE published=1 ORDER BY featured DESC, id DESC LIMIT 200").all()).results
      .filter((p) => !q || (p.title + " " + p.slug + " " + p.category).toLowerCase().includes(q)).slice(0, 60);
    return ok({ paquetes: rows.map((p) => ({ titulo: p.title, categoria: p.category, precio_desde: p.price || "", resumen: stripTags(p.excerpt || "").slice(0, 200), enlace_interno: `/paquetes/${p.slug}/` })) });
  }
  if (name === "blog_subir_imagen") {
    const u = String(a.url || "");
    if (!/^https:\/\//i.test(u)) return fail("La imagen tiene que ser una URL https.");
    if (!env.IMAGES) return fail("El almacenamiento de imágenes (R2) no está conectado. Usá directamente la URL https en 'imagen'.");
    let r;
    try { r = await fetch(u, { redirect: "follow", headers: { accept: "image/*", "user-agent": `${String(env.BRAND_NAME || "Blog").normalize("NFD").replace(/[^\w ]/g, "").replace(/\s+/g, "")}/1.0 (+${site})` } }); } catch { return fail("No pude descargar la imagen."); }
    if (!r.ok) return fail(`La imagen respondió ${r.status}.`);
    const len = Number(r.headers.get("content-length") || 0);
    if (len > 8 * 1024 * 1024) return fail("La imagen pesa más de 8 MB.");
    const buf = await r.arrayBuffer();
    if (buf.byteLength > 8 * 1024 * 1024) return fail("La imagen pesa más de 8 MB.");
    const type = sniffImage(buf);
    if (!type) return fail("El archivo no es una imagen JPG, PNG, WEBP, GIF o AVIF.");
    const k = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${IMG_TYPES[type]}`;
    await env.IMAGES.put(k, buf, { httpMetadata: { contentType: type } });
    return ok({ imagen: `/media/${k}` }, `Imagen guardada: /media/${k}`);
  }
  if (name === "blog_crear_entrada" || name === "blog_editar_entrada") {
    const create = name === "blog_crear_entrada";
    let prev = null;
    if (!create) {
      prev = await db.prepare("SELECT * FROM posts WHERE id=?").bind(Number(a.id)).first();
      if (!prev) return fail("No existe una nota con ese id.");
      if (prev.published && !canLive(key)) return fail("Esa nota está publicada y esta clave solo puede editar borradores. Pedile a la persona que la edite desde el panel o que le dé a la conexión el permiso 'corrige publicadas' (panel → Conectar Claude).");
      if (prev.published && a.publicar === false && !key.can_publish) return fail("Esta clave puede corregir notas publicadas pero no despublicarlas. Para sacarla del sitio, hacelo desde el panel → Blog.");
    }
    if (a.publicar === true && !key.can_publish) return fail("Esta clave no puede publicar: guardá la nota como borrador (sin 'publicar') y avisale a la persona que la publique desde el panel.");
    const base = prev ? { slug: prev.slug, title: prev.title, excerpt: prev.excerpt, content: prev.content, image: prev.image, image_alt: prev.image_alt, category: prev.category, seo_title: prev.seo_title, seo_description: prev.seo_description, legacy_id: prev.legacy_id, published: prev.published, featured: prev.featured, publish_date: prev.publish_date, related_ids: prev.related_ids, video: prev.video } : { featured: 0, related_ids: "", legacy_id: "", video: "" };
    const d = fieldsFrom(a, base);
    if (create && !String(d.title || "").trim()) return fail("Falta el título.");
    if (create && !String(d.content || "").trim()) return fail("Falta el contenido.");
    // Dos notas para la misma búsqueda se quitan lugar en Google: se frena antes de crear la segunda.
    if (create && String(a.es_distinta || "").trim().length < 10) {
      const ya = parecidas({ title: d.title, slug: d.slug, seo_title: d.seo_title }, await leerTemas(db), ALTA, 3);
      if (ya.length) return fail(`No la creé: ya hay ${ya.length > 1 ? "notas" : "una nota"} para esa búsqueda y se quitarían lugar en Google.\n${ya.map(({ p }) => `· #${p.id} “${p.title}” (${state(p)}) ${site}/blog/${p.slug}/`).join("\n")}\nLo mejor es mejorar esa nota (blog_ver_entrada y blog_editar_entrada). Si la nueva responde otra pregunta, cambiale el título y la dirección para que se note, o repetí el pedido con 'es_distinta' explicando cuál.`);
    }
    d.published = a.publicar === true ? 1 : a.publicar === false || create ? 0 : prev.published;
    // Nota publicada: antes del cambio se guarda una copia para poder volver atrás (blog_restaurar_version).
    const ver = prev && prev.published ? await saveVersion(db, prev, `Claude (${key.name})`) : 0;
    const r = await savePost(env, origin, user, create ? "POST" : "PUT", create ? null : prev.id, d);
    if (r.status >= 300) {
      if (/Categor/i.test(r.j.error || "")) {
        const cats = (await db.prepare("SELECT slug FROM categories WHERE kind='posts' ORDER BY sort_order").all()).results.map((c) => c.slug);
        return fail(`${r.j.error} Categorías disponibles: ${cats.join(", ")}.`);
      }
      return fail(r.j.error || "No se pudo guardar la nota.");
    }
    const id = r.j.id || prev?.id, p = await db.prepare("SELECT id, slug, title, published, publish_date FROM posts WHERE id=?").bind(id).first();
    await logActivity(db, { id: user.id, name: user.name }, create ? "creó" : "editó", "entrada", id, p.title, `vía Claude (${key.name})${p.published ? (ver ? " · nota publicada, copia previa #" + ver : "") : " · borrador"}`).catch(() => {});
    await purge(origin, ["/blog/", `/blog/${p.slug}/`, ...(prev && prev.slug !== p.slug ? [`/blog/${prev.slug}/`] : [])]).catch(() => {});
    if (p.published) await avisarBuscadores(env, origin, [`/blog/${p.slug}/`]);
    const st = state(p), av = await avisosDe(db, id, site).catch(() => ({ importantes: [], mejoras: [] })), nAv = av.importantes.length + av.mejoras.length;
    return ok({ id, titulo: p.title, estado: st, direccion: `${site}/blog/${p.slug}/`, editar_en_el_panel: editLink(id), ...(ver ? { version_anterior: ver } : {}), ...(nAv ? { avisos: av } : {}) },
      `${create ? "Nota creada" : "Nota actualizada"} (#${id}, ${st}): “${p.title}”.\n${st === "borrador" ? "Es un borrador: no se ve en el sitio hasta que se publique desde el panel → Blog." : `Dirección: ${site}/blog/${p.slug}/`}${ver ? `\nSe guardó una copia de la versión anterior (versión ${ver}): para deshacer, blog_restaurar_version con id ${id} y version ${ver}.` : ""}\nPanel: ${editLink(id)}${av.importantes.length ? `\nPara corregir:\n· ${av.importantes.join("\n· ")}` : ""}${av.mejoras.length ? `\nPara mejorar:\n· ${av.mejoras.join("\n· ")}` : ""}`);
  }
  if (name === "blog_versiones_entrada") {
    const p = await db.prepare("SELECT id, title FROM posts WHERE id=?").bind(Number(a.id)).first();
    if (!p) return fail("No existe una nota con ese id.");
    const rows = (await db.prepare("SELECT id, data, by_name, created_at FROM post_versions WHERE post_id=? ORDER BY id DESC LIMIT 20").bind(p.id).all()).results;
    const list = rows.map((v) => { let t = ""; try { t = JSON.parse(v.data).title || ""; } catch {} return { version: v.id, fecha: v.created_at, titulo: t, cambiada_por: v.by_name }; });
    return ok({ id: p.id, titulo: p.title, versiones: list }, list.length ? `Versiones guardadas de “${p.title}” (la más nueva primero):\n${list.map((v) => `· versión ${v.version} — ${v.fecha} — “${v.titulo}” (antes del cambio de ${v.cambiada_por})`).join("\n")}` : `“${p.title}” no tiene versiones guardadas: se guarda una antes de cada cambio a una nota publicada.`);
  }
  if (name === "blog_restaurar_version") {
    const prev = await db.prepare("SELECT * FROM posts WHERE id=?").bind(Number(a.id)).first();
    if (!prev) return fail("No existe una nota con ese id.");
    if (prev.published && !canLive(key)) return fail("Esa nota está publicada y esta clave solo puede editar borradores.");
    const v = await db.prepare("SELECT * FROM post_versions WHERE id=? AND post_id=?").bind(Number(a.version), prev.id).first();
    if (!v) return fail("Esa versión no existe para esta nota. Usá blog_versiones_entrada para ver las versiones.");
    let old; try { old = JSON.parse(v.data); } catch { return fail("La versión guardada está dañada."); }
    const d = { ...old, published: prev.published, publish_date: prev.publish_date, featured: prev.featured, ...(old.sources === undefined ? {} : { sources: parseLinks(old.sources) }) };
    const ver = await saveVersion(db, prev, `Claude (${key.name}) · restauró la versión ${v.id}`);
    const r = await savePost(env, origin, user, "PUT", prev.id, d);
    if (r.status >= 300) return fail(r.j.error || "No se pudo restaurar la versión.");
    const p = await db.prepare("SELECT id, slug, title, published, publish_date FROM posts WHERE id=?").bind(prev.id).first();
    await logActivity(db, { id: user.id, name: user.name }, "editó", "entrada", p.id, p.title, `vía Claude (${key.name}) · volvió a la versión ${v.id} (copia de la actual: #${ver})`).catch(() => {});
    await purge(origin, ["/blog/", `/blog/${prev.slug}/`, `/blog/${p.slug}/`]).catch(() => {});
    return ok({ id: p.id, titulo: p.title, estado: state(p), direccion: `${site}/blog/${p.slug}/`, version_restaurada: v.id, copia_de_la_actual: ver },
      `Listo: “${p.title}” volvió a la versión ${v.id}. Se guardó una copia de cómo estaba (versión ${ver}), por si hay que deshacer.\nDirección: ${site}/blog/${p.slug}/`);
  }
  const pk = await callPkgTool(name, a, { env, key, user, origin, mdToHtml });
  if (pk) return pk;
  return fail("Herramienta desconocida: " + name);
}

// ---------- Protocolo (JSON-RPC sobre HTTP, respuesta JSON) ----------
const rpc = (id, result) => ({ jsonrpc: "2.0", id, result });
const rpcErr = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const out = (body, status = 200, extra = {}) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...extra } });

export async function handleMcp(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { allow: "POST, OPTIONS" } });
  if (request.method !== "POST") return out({ error: "Este conector usa POST (MCP por HTTP)." }, 405, { allow: "POST, OPTIONS" });
  if (!env.DB) return out(rpcErr(null, -32603, "Base de datos no conectada"), 503);
  try { await ensureSchema(env.DB); } catch { return out(rpcErr(null, -32603, "Base de datos no disponible"), 503); }

  // Clave: se busca por su hash. Los intentos con claves malas frenan a la IP (20 cada 15 minutos).
  const ip = request.headers.get("cf-connecting-ip") || "x", lim = [[`mcp:${ip}`, 20]];
  if (await lockedOut(env.DB, lim)) return out(rpcErr(null, -32001, "Demasiados intentos. Probá en unos minutos."), 429);
  const token = tokenOf(request, url);
  const key = token ? await env.DB.prepare("SELECT * FROM api_keys WHERE hash=? AND revoked=0").bind(await sha256(token)).first() : null;
  if (!key) { await noteFail(env.DB, lim); return out(rpcErr(null, -32001, "Clave inválida o revocada. Generá una nueva en el panel → Conectar Claude."), 401); }
  // Firma: la persona que creó la clave (si sigue activa); si no, "Claude".
  const u = key.user_id ? await env.DB.prepare("SELECT id, name, role FROM users WHERE id=? AND active=1").bind(key.user_id).first() : null;
  const user = { id: u?.id || 0, name: u ? `${u.name} (vía Claude)` : `Claude (${key.name})`, role: "editor" };

  const msg = await request.json().catch(() => null);
  if (!msg) return out(rpcErr(null, -32700, "JSON inválido"), 400);
  const list = Array.isArray(msg) ? msg : [msg];
  const replies = [];
  let used = false;
  for (const m of list) {
    if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") { if (m && "id" in m) replies.push(rpcErr(m.id, -32600, "Pedido inválido")); continue; }
    const isNote = !("id" in m);
    try {
      if (m.method === "initialize") {
        const want = m.params?.protocolVersion;
        replies.push(rpc(m.id, { protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[1], capabilities: { tools: { listChanged: false } }, serverInfo: { name: "gasparotto-blog", title: `Blog y paquetes · ${env.BRAND_NAME || "Agencia"}`, version: "1.3.0" }, instructions: guide(env, key) }));
      } else if (m.method === "ping") replies.push(rpc(m.id, {}));
      else if (m.method === "tools/list") replies.push(rpc(m.id, { tools: TOOLS }));
      else if (m.method === "tools/call") {
        const t = TOOLS.find((x) => x.name === m.params?.name);
        if (!t) replies.push(rpcErr(m.id, -32602, "Herramienta desconocida: " + m.params?.name));
        else { used = true; replies.push(rpc(m.id, await callTool(t.name, m.params?.arguments || {}, { env, key, user, origin: url.origin }))); }
      } else if (m.method.startsWith("notifications/")) { /* sin respuesta */ }
      else if (m.method === "resources/list") replies.push(rpc(m.id, { resources: [] }));
      else if (m.method === "prompts/list") replies.push(rpc(m.id, { prompts: [] }));
      else if (!isNote) replies.push(rpcErr(m.id, -32601, "Método no soportado: " + m.method));
    } catch (e) {
      console.error("mcp:", e);
      if (!isNote) replies.push(m.method === "tools/call" ? rpc(m.id, fail("Error interno: " + String(e?.message || e).slice(0, 200))) : rpcErr(m.id, -32603, "Error interno"));
    }
  }
  await env.DB.prepare(`UPDATE api_keys SET last_used=CURRENT_TIMESTAMP${used ? ", uses=uses+1" : ""} WHERE id=?`).bind(key.id).run().catch(() => {});
  if (!replies.length) return new Response(null, { status: 202 });
  return out(Array.isArray(msg) ? replies : replies[0]);
}
