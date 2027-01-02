import { privacyPage } from "./lib/privacy.js";
import { esc, labels, pkgSection, chipsRow, destinos, listShell, CARD_GRID, pkgCard, waLink, kindSwitch, responsiveImgs } from "./lib/html.js";
import { injectTheme } from "./lib/brand.js";
import { googleBlock, googlePhoto, placesData, googleLine } from "./lib/google.js";
import { siteUrl, isProdHost, absUrl, clip, clipFrase, pageTitle, tituloNota, sanitizeHtml, ldScript, postLd, blogIndexLd, personLd, buildRobots, breadcrumbLd, orgLd, websiteLd, BRAND, LOGO, initBrand } from "./lib/seo.js";
import { compareTable, filterBar, kindOf, partsOf } from "./lib/ficha.js";
import { bundleItems, bundleQuote, isBundle, loadParts } from "./lib/bundle.js";
import { SITE, legacyTarget, staticRedirect } from "./lib/site.js";
import { renderPage, initLayout, stubShell, postCardHtml, waUrl, tr, stripTags, postDay, langOf } from "./lib/render.js";
import { blogText, blogIndexBody, postBody, authorBody, catIn, searchBody } from "./lib/blog.js";
import { peopleFor, authorBySlug } from "./lib/autores.js";
import { memoize, edgeGet, edgePut, edgeDrop, edgeable, purge, setOrigin, sharedTick } from "./lib/edge.js";
import { restoreExpired } from "./lib/ofertas.js";
import { CLIENTES_PATH, PHOTOS_SQL, clientesBody, clientesStrip, clientesText } from "./lib/clientes.js";
import { ensureSchema } from "./lib/schema.js";
import { PT, ES, EN, TRANSLATED, pick, splitLang, langPathOf, itemPath, alternateLinks, addToHead, localizeUrls } from "./lib/i18n.js";
import { catPath } from "./lib/categories.js";
import { itemForLang, liveTranslations } from "./lib/translations.js";
import { mparEnabled, mparRate } from "./lib/mpar.js";
import { fxArsRate } from "./lib/fx.js";
import { packagePage } from "./lib/pagina-ficha.js";
import { landing, landingBody, landingLd } from "./lib/landing.js";
import { vitrine, notPast } from "./lib/vitrine.js";
import { sitemap, feed, metaCatalog } from "./lib/feeds.js";
import { rows, LIVE, relatedFor, postIndex, adjacentFor, searchPosts, PKG_CARD_COLS, relatedPkgRows, pkgsParaNota, notasDeFicha, pickRelated, liveCounts, allCats, publicCats, toChips, vistaDe, subPath, paraVos } from "./lib/datos-sitio.js";
import { fixedPage as trFixedPage, translationMap, overlayPkgs, catLabel, langLinks, altsFor, langSwitch, LANG_CSS } from "./lib/sitio-es.js";

const NO_CACHE = "no-cache, must-revalidate";
// Texto del botón principal de la portada por variante (sin urgencia falsa: solo cambia la invitación).
const AB_CTA = { a: "Consultar pelo WhatsApp", b: "Montar a minha viagem pelo WhatsApp" };
const AB_CTA_TR = { es: { a: "Consultar por WhatsApp", b: "Armar mi viaje por WhatsApp" }, en: { a: "Ask on WhatsApp", b: "Plan my trip on WhatsApp" } };
// Notas por página en el índice del blog (la primera página muestra 1 destacada + 9 en grilla).
const BLOG_PER_PAGE = 10;
// /blog/buscar/ es el buscador, no una nota: no cuenta como visita a una ficha.
const VIEW_RE = /^\/(?:paquetes\/[^/]+|blog\/(?!buscar\/$)[^/]+)\/$/;
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|monitor|uptime/i;

// Suma una visita (path + variante + día). Nunca rompe la página si falla.
async function recordView(env, request, path, variant) {
  if (!env.DB || BOT_RE.test(request.headers.get("user-agent") || "")) return;
  try {
    await ensureSchema(env.DB);
    await env.DB.prepare("INSERT INTO page_views (path, variant, day, n) VALUES (?,?,date('now'),1) ON CONFLICT(path, variant, day) DO UPDATE SET n = n + 1")
      .bind(path, variant || "").run();
  } catch { /* la medición es best-effort */ }
}
// Marcadores de la portada: <div data-panel="..." hidden></div> (invisible si por algún motivo no se reemplaza).
// Se reemplaza con una función (no con un texto) para que un "$" del contenido no se interprete como patrón.
const putPanel = (b, name, htmlStr) => b.replace(new RegExp(`<div[^>]*data-panel="${name}"[^>]*></div>`), () => htmlStr);
// Red de seguridad: si quedara algún marcador viejo (<!--PANEL:X--> o su versión escapada), no se muestra como texto.
const dropMarks = (b) => b.replace(/<!--\s*PANEL:[A-Z]+\s*-->|&lt;!--\s*PANEL:[A-Z]+\s*--&gt;/g, "");

const fillTokens = (html, env) => html
  .replaceAll("{{BRAND}}", esc(BRAND)).replaceAll("{{SITE_URL}}", siteUrl(env)).replaceAll("{{LOGO}}", esc(LOGO))
  .replaceAll("{{WA_URL}}", esc(waUrl(env, "Hola, quiero consultar por sus experiencias"))).replaceAll("{{YEAR}}", String(new Date().getFullYear()))
  // {{WA:texto}} = enlace de WhatsApp con un mensaje propio (ej. la página de traslados).
  .replace(/\{\{WA:([^}]{1,300})\}\}/g, (_, t) => esc(waUrl(env, t.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'))));

// Blog: cada entrada se arma sola con un diseño fijo (functions/lib/blog.js). El redactor solo escribe el contenido.
function postPage(env, shellHtml, p, related = [], cat = null, pkgs = [], catMap = new Map(), extra = null) {
  const L = labels(shellHtml);
  cat = catIn(env, cat); // en /es/ y /en/ la categoría se muestra en ese idioma
  const canonical = `${siteUrl(env)}/blog/${p.slug}/`;
  const desc = p.seo_description || clip(p.excerpt || p.content);
  const image = absUrl(env, p.image);
  const words = stripTags(sanitizeHtml(p.content)).split(" ").filter(Boolean).length;
  const body = postBody(env, { p, cat, related, pkgs, L, catMap, adj: extra?.adj || null, shellWa: (x) => waLink(env, x.title, L.waTitle) });
  const day = postDay(p), mod = String(p.updated_at || "").slice(0, 10);
  // La foto de portada es lo más grande de la primera pantalla: se pide al empezar (mejora el LCP, una de las métricas de Core Web Vitals que Google mide).
  const lcp = p.image ? `<link rel="preload" as="image" href="${esc(p.image)}" fetchpriority="high">` : "";
  const meta = [lcp, `<meta property="article:published_time" content="${esc(day)}">`, mod ? `<meta property="article:modified_time" content="${esc(mod)}">` : "", cat ? `<meta property="article:section" content="${esc(cat.label)}">` : ""].join("");
  return renderPage(shellHtml, { env,
    title: tituloNota(p.seo_title || p.title),
    desc,
    body,
    canonical,
    image,
    imageAlt: p.image_alt || p.title,
    ogType: "article",
    metaExtra: meta,
    ld: ldScript(postLd(env, { ...p, lang: L.lang, section: cat?.label, sectionPath: cat ? `/blog/categoria/${cat.slug}/` : "", words }, { url: canonical, desc, image })),
  });
}

// Ficha de paquete. Recibe los mismos argumentos que postPage (el router los pasa en la misma tabla); blogPkgs y catMap no se usan acá.
const html = (body, status = 200, env = null) =>
  new Response(env ? responsiveImgs(injectTheme(body, env, labels(body)), env) : body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": NO_CACHE } });


// Página fija: src/pages/fragmentos/<nombre>.astro (Astro) o public/_pages/<nombre>/index.html (1ª línea: <!--{"title","description"}-->)
async function staticPage(env, url, name, status = 200, extra = (b) => b) {
  // Primero el fragmento generado por Astro (src/pages/fragmentos → dist/fragmentos); si no existe, el HTML de public/_pages.
  // En español o inglés, primero la versión es-<nombre> / en-<nombre> (src/pages/fragmentos/es-*.astro, en-*.astro); si no existe, la portuguesa.
  const lg = langOf(env);
  let r = TRANSLATED.includes(lg) ? await env.ASSETS.fetch(new URL(`/fragmentos/${lg}-${name}/`, url)) : null;
  if (!r || !r.ok) r = await env.ASSETS.fetch(new URL(`/fragmentos/${name}/`, url));
  if (!r.ok) r = await env.ASSETS.fetch(new URL(`/_pages/${name}/`, url));
  if (!r.ok) return null;
  let src = fillTokens((await r.text()).replace(/^\s*<!doctype html>\s*/i, "").trimStart(), env);
  const m = src.match(/^<!--(\{.*?\})-->\n?/);
  const meta = m ? JSON.parse(m[1]) : {};
  src = dropMarks(extra(m ? src.slice(m[0].length) : src));
  // Reseñas de Google (API de Places): el bloque reemplaza el marcador <div data-panel="google"> de portada y contacto.
  if (src.includes('data-panel="nota"')) src = putPanel(src, "nota", await googleLine(env));
  if (src.includes('data-panel="google"')) src = putPanel(src, "google", await googleBlock(env, (src.match(/data-panel="google"[^>]*data-v="(\w+)"/) || [])[1]));
  const path = new URL(url).pathname;
  const home = path === "/";
  const crumbName = String(meta.title || "").split("|")[0].trim();
  const inicio = pick(lg, "Início", "Inicio", "Home");
  const ld = home
    ? ldScript({ "@context": "https://schema.org", "@graph": [orgLd(env), websiteLd(env)] })
    : status === 200 && crumbName
      ? ldScript({ "@context": "https://schema.org", ...breadcrumbLd(env, [{ name: inicio, path: "/" }, { name: crumbName, path }]) })
      : "";
  return html(renderPage("", { env, title: meta.title || BRAND, desc: meta.description || "", body: src, canonical: status === 200 ? siteUrl(env) + path : undefined, ld }), status, env);
}

function listPage(env, title, desc, path, body, kind, ldObj, robots, image) {
  const canonical = siteUrl(env) + path;
  const ld = ldScript(ldObj || { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: tr(env).pk, item: canonical }] });
  return html(renderPage("", { env, title: pageTitle(title), desc, body, canonical, ld, robots, image: image ? absUrl(env, image) : undefined }), 200, env);
}

// Foto al compartir una categoría (las que no están usan la de su primer producto).
const SHARE = { "show-de-tango": "/assets/og-tango.jpg", paseos: "/assets/og-delta.jpg", "city-tour": "/assets/og-buenos-aires.jpg" };

// RSS del blog: las 30 entradas más recientes (los lectores de feeds y algunos buscadores lo usan para descubrir contenido nuevo).
// Enrutado por idioma. Portugués = raíz. Español (/es/) e inglés (/en/): páginas fijas y listados (trFixedPage) más las fichas y notas traducidas.
// Lo que no existe en un idioma responde 404 (no se mezcla portugués en una URL de otro idioma);
// una ficha sin traducción a ese idioma lleva a su versión portuguesa.
const ITEM_RE = /^\/(paquetes|blog)\/([^/]+)\/$/;
const NOT_FOUND_TXT = { es: ["No encontrado", "Esta página no está disponible en español."], en: ["Not found", "This page is not available in English."] };
const langNotFound = (lang) => new Response(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>${NOT_FOUND_TXT[lang][0]}</title></head><body><h1>${NOT_FOUND_TXT[lang][0]}</h1><p>${NOT_FOUND_TXT[lang][1]}</p><p><a href="/">Gasparotto Viajes</a></p></body></html>`, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });

async function handle(ctx) {
  const url0 = new URL(ctx.request.url);
  if (url0.pathname === "/es" || url0.pathname === "/en") return Response.redirect(url0.origin + url0.pathname + "/" + url0.search, 301);
  const { lang, path: relPath } = splitLang(url0.pathname);
  if (lang === PT) return finishLang(ctx.env, PT, relPath, url0.search, await handlePt({ ...ctx, lang: PT }));
  const m = relPath.match(ITEM_RE);
  const fixedTr = trFixedPage(relPath);
  if (!fixedTr && (!m || m[1] === "categoria" || m[2] === "categoria")) return langNotFound(lang);
  const env = { ...ctx.env, SITE_LANG: lang };
  const request = new Request(new URL(relPath + url0.search, url0.origin), ctx.request);
  const res = await handlePt({ ...ctx, request, lang, env });
  // Redirección interna (p. ej. categoría renombrada): se queda en el mismo idioma.
  if (res.status >= 300 && res.status < 400) {
    const to = new URL(res.headers.get("location") || "/", url0.origin);
    if (to.origin === url0.origin && trFixedPage(to.pathname)) return Response.redirect(`${url0.origin}/${lang}${to.pathname}${to.search}`, res.status);
    return res;
  }
  if (res.status !== 200) {
    // /es/ o /en/ con el slug portugués de una ficha: a su traducción si la tiene (301) o a la versión portuguesa mientras no esté traducida (302).
    if (m && m[1] === "paquetes" && !fixedTr && ctx.env.DB) {
      const ok = await ctx.env.DB.prepare("SELECT 1 x FROM packages WHERE slug=? AND published=1").bind(m[2]).first().catch(() => null);
      if (ok) {
        const t = (await translationMap(env)).pkgTo[lang]?.get(m[2]);
        return Response.redirect(url0.origin + (t ? `/${lang}/paquetes/${t}/` : relPath), t ? 301 : 302);
      }
    }
    return fixedTr ? res : langNotFound(lang);
  }
  return finishLang(env, lang, relPath, url0.search, res);
}

// Último paso de toda página HTML: en español e inglés, los enlaces internos pasan a /es/ o /en/ (y el canonical de las páginas fijas);
// en las páginas que existen en todos los idiomas se agregan las etiquetas hreflang; y se pone la banderita con la misma página en cada idioma.
async function finishLang(env, lang, path, search, res) {
  if (res.status !== 200 || !/text\/html/i.test(res.headers.get("content-type") || "")) return res;
  let body = await res.text();
  if (!body.includes("<!--LANG_SWITCH")) return new Response(body, res);
  const map = await translationMap(env);
  const base = siteUrl(env);
  if (trFixedPage(path)) {
    if (lang !== PT) {
      body = langLinks(body, map, lang);
      body = body.replace(`rel="canonical" href="${base}${path}"`, `rel="canonical" href="${base}/${lang}${path}"`).replace(`property="og:url" content="${base}${path}"`, `property="og:url" content="${base}/${lang}${path}"`);
    }
    if (!/hreflang=/.test(body.slice(0, body.indexOf("</head>")))) body = addToHead(body, alternateLinks(base, [{ lang: PT, path }, ...TRANSLATED.map((l) => ({ lang: l, path: `/${l}${path}` }))]));
  } else if (lang !== PT) body = langLinks(body, map, lang);
  const alts = altsFor(lang, path, search, map);
  body = body.replace("<!--LANG_SWITCH-->", () => LANG_CSS + langSwitch(lang, alts)).replace("<!--LANG_SWITCH_M-->", () => langSwitch(lang, alts, true));
  return new Response(body, res);
}

async function handlePt(ctx) {
  const { request, env, next, lang: reqLang = PT } = ctx;
  const url = new URL(request.url), path = url.pathname;
  if (path === "/" && url.searchParams.has("p")) {
    const id = (url.searchParams.get("p") || "").replace(/\D/g, "");
    const post = id && (await rows(env, `SELECT slug FROM posts WHERE legacy_id=? AND published=1 AND ${LIVE}`, id))[0];
    return Response.redirect(url.origin + (post ? `/blog/${post.slug}/` : legacyTarget(id) || SITE.legacyFallback), 301);
  }
  if (path.startsWith("/google-foto/")) return googlePhoto(env, path.slice("/google-foto/".length).replace(/\/$/, ""));
  if (path === "/robots.txt") return new Response(buildRobots(env, isProdHost(env, url)), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
  if (path === "/sitemap.xml") return sitemap(env);
  if (path === "/privacidade/" || path === "/privacidade" || path === "/privacidad/") return privacyPage(env);
  // Enlace corto al perfil de Google (lo usa la IA de WhatsApp para no mandar una URL larga).
  if ((path === "/google" || path === "/google/") && String(env.GOOGLE_PLACE_ID || "").trim()) return Response.redirect(`https://www.google.com/maps/place/?q=place_id:${String(env.GOOGLE_PLACE_ID).trim()}`, 302);
  if (path === "/blog/feed.xml") return feed(env);
  if (path === "/meta-catalogo.csv") return metaCatalog(env);
  if (path.startsWith("/api/") || path.startsWith("/admin") || path === "/mcp" || path.startsWith("/mcp/")) return next();
  const fixed = staticRedirect(path);
  if (fixed) return Response.redirect(url.origin + fixed, 301);
  const tm = path.match(/^\/trip\/([^/]+)\/?$/); // WordPress anterior: /trip/<slug> -> /paquetes/<slug>/
  if (tm) return Response.redirect(url.origin + "/paquetes/" + (tm[1] === "tango-porte" ? "tango-porteno" : tm[1]) + "/", 301);
  // Sin barra final: /blog, /paquetes, /reservas y los listados fijos redirigen a su versión con barra (antes daban 404).
  if (path.length > 1 && !path.endsWith("/") && !path.includes(".")) {
    const slashed = path + "/";
    if (/^\/(blog|paquetes|servicios)$/.test(path) || SITE.pages[slashed] || SITE.listings.some((l) => l.listing === slashed)) return Response.redirect(url.origin + slashed + url.search, 301);
  }
  if (path.startsWith("/_pages") || path.startsWith("/fragmentos")) return new Response("Not found", { status: 404 });
  if (path.startsWith("/media/")) {
    if (!env.IMAGES) return new Response("Not found", { status: 404 });
    let key; try { key = decodeURIComponent(path.slice(7)); } catch { return new Response("Not found", { status: 404 }); }
    const wantsRange = /^bytes=/i.test(request.headers.get("range") || "");
    let obj;
    try { obj = await env.IMAGES.get(key, wantsRange ? { range: request.headers } : undefined); }
    catch { obj = await env.IMAGES.get(key); } // Range mal formado: se entrega el archivo completo en vez de un error
    if (!obj) return new Response("Not found", { status: 404 });
    const mh = { "content-type": obj.httpMetadata?.contentType || "application/octet-stream", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "accept-ranges": "bytes" };
    if (wantsRange && obj.range && (obj.range.offset !== undefined || obj.range.suffix !== undefined)) {
      const off = obj.range.offset ?? Math.max(0, obj.size - obj.range.suffix), len = obj.range.length ?? obj.size - off; // suffix: "los últimos N bytes", lo piden algunos reproductores
      mh["content-range"] = `bytes ${off}-${off + len - 1}/${obj.size}`; mh["content-length"] = String(len);
      return new Response(obj.body, { status: 206, headers: mh });
    }
    mh["content-length"] = String(obj.size);
    return new Response(obj.body, { headers: mh });
  }
  if (/^\/(blog|paquetes)\/(categoria\/)?[^/.]+$/.test(path) || /^\/blog\/(categoria\/[^/.]+\/)?pagina\/\d+$/.test(path)) return Response.redirect(url.origin + path + "/" + url.search, 301);
  const last = path.split("/").pop();
  if (!(path.endsWith("/") || !last.includes("."))) return next();

  const L = labels(stubShell(env));
  const wa = (p) => waLink(env, p.title, L.waTitle);
  // En español e inglés: tarjetas con los textos de la traducción (si la hay) y categorías con nombre en ese idioma.
  const trm = reqLang !== PT ? await translationMap(env) : null;
  const loc = (list) => (trm ? overlayPkgs(list, trm, reqLang) : list);
  const catL = (c) => catLabel(c, reqLang);
  const cats = (await allCats(env.DB).catch(() => [])).map(catL);
  // Conteo por categoría: se guarda 60 s (recorre toda la tabla de notas; sin esto se repetía en cada visita).
  const counts = env.DB ? await liveCounts(env.DB) : new Map();
  const catMap = new Map(cats.filter((x) => x.kind === "posts").map((x) => [x.slug, x]));
  const pkgChips = (cur, active) => destinos([{ label: L.all, path: "/paquetes/" }, ...toChips("packages", publicCats(cats, counts, "packages", cur))], active, L);

  // Portada
  if (path === "/") {
    // Destacados ordenados por demanda real: consultas de los últimos 60 días (formulario y WhatsApp).
    // Favoritos: primero los que se ordenaron a mano en el panel (home_order), después por demanda. Si la columna todavía no existe, se usa solo la demanda.
    const demandSql = "SELECT p.*, (SELECT COUNT(*) FROM leads l WHERE l.package_title = p.title AND l.created_at >= date('now', '-60 days')) AS demand FROM packages p WHERE p.published=1 AND p.featured=1 ORDER BY ";
    // Paquetes favoritos y últimas notas: se guardan 60 s (misma lectura para todas las visitas).
    const { pk, ps } = await memoize("home", 300e3, async () => {
      let pk = await rows(env, demandSql + "(p.home_order = 0), p.home_order, demand DESC, p.created_at DESC, p.id DESC LIMIT 3");
      if (!pk.length) pk = await rows(env, demandSql + "demand DESC, p.created_at DESC, p.id DESC LIMIT 3");
      if (!pk.length) pk = await rows(env, "SELECT * FROM packages WHERE published=1 AND featured=1 ORDER BY created_at DESC, id DESC LIMIT 3");
      // Blog en la portada: siempre las 3 últimas notas (las destacadas van primero).
      const ps = await rows(env, `SELECT * FROM posts WHERE published=1 AND ${LIVE} ORDER BY featured DESC, COALESCE(NULLIF(publish_date,''),created_at) DESC, id DESC LIMIT 3`);
      return { pk, ps };
    }, (v) => v.pk.length > 0 || v.ps.length > 0, true);
    // A/B del botón principal: la variante se fija con cookie (así la misma persona siempre ve lo mismo).
    const cur = (request.headers.get("cookie") || "").match(/gv_ab=([ab])/)?.[1];
    const v = cur || (Math.random() < 0.5 ? "a" : "b");
    if (ctx.stat) ctx.stat.ab = v; // ctx llega copiado ({...ctx}): la variante vuelve por este objeto compartido
    const blogHead = `<div data-fx="up" class="mb-12 flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><h2 class="m-0 font-display text-h2 font-semibold text-ink">${esc(tr(env).blog)}</h2><a href="/blog/" class="tw-link font-semibold text-primary">${esc(pick(L.lang, "Ver todo o blog", "Ver todo el blog", "See the whole blog"))}</a></div>`;
    // Fotos de clientes (franja "Nossos clientes"): también se guardan 60 s; al subir o borrar una foto se limpia la caché.
    const fotos = await memoize("clientes", 600e3, () => rows(env, PHOTOS_SQL + " LIMIT 8"), () => true, true);
    const r = await staticPage(env, url, "home", 200, (b) => putPanel(putPanel(putPanel(b, "clientes", clientesStrip(fotos, L.lang)), "featured", pk.length ? pkgSection(loc(pk), "", wa, L, "") : `<p class="m-0 text-lg text-mute">${esc(L.empty)}</p>`), "posts", ps.length && !trm ? `<section class="tw tw-section bg-white"><div class="tw-wrap">${blogHead}<div class="${CARD_GRID}">${ps.map((p) => postCardHtml(p, catMap.get(p.category))).join("")}</div></div></section>` : "")
      .replaceAll("{{AB_CTA}}", (AB_CTA_TR[reqLang] || AB_CTA)[v]).replaceAll("{{AB}}", v));
    if (!r) return next();
    if (!cur) r.headers.append("set-cookie", `gv_ab=${v}; Path=/; Max-Age=2592000; SameSite=Lax`);
    r.headers.append("vary", "Cookie");
    return r;
  }
  // Nossos clientes: galería de fotos de clientes (se cargan en el panel → Nuestros clientes).
  if (path === CLIENTES_PATH) {
    const fotos = await rows(env, PHOTOS_SQL + " LIMIT 600");
    const t = clientesText(L.lang), canonical = siteUrl(env) + CLIENTES_PATH;
    const ld = ldScript({ "@context": "https://schema.org", ...breadcrumbLd(env, [{ name: pick(L.lang, "Início", "Inicio", "Home"), path: "/" }, { name: t.title, path: CLIENTES_PATH }]) });
    return html(renderPage("", { env, title: t.seo, desc: t.desc, body: clientesBody(fotos, L.lang), canonical, ld, ...(fotos.length ? {} : { robots: "noindex,follow" }) }), 200, env);
  }
  // Páginas fijas
  const fixedPage = Object.entries(SITE.pages).find(([k]) => k === path);
  // Traslados: la página fija muestra, si existen, los paquetes/servicios publicados que son traslados (por título, categoría o subcategoría).
  if (fixedPage && fixedPage[1] === "traslados") {
    const isTransfer = (x) => /trasl|transfer/i.test(`${x.title} ${x.category} ${x.subcategory || ""}`);
    const list = loc((await rows(env, "SELECT * FROM packages WHERE published=1 ORDER BY featured DESC, created_at DESC, id DESC")).filter(isTransfer));
    const block = list.length ? `<section class="tw tw-section bg-white"><div class="tw-wrap"><h2 data-fx="up" class="m-0 mb-12 font-display text-h2 font-semibold text-ink">${esc(pick(L.lang, "Traslados disponíveis", "Traslados disponibles", "Available transfers"))}</h2>${pkgSection(list, "", wa, L, "")}</div></section>` : "";
    return (await staticPage(env, url, "traslados", 200, (b) => putPanel(b, "traslados", block))) || next();
  }
  if (fixedPage) return (await staticPage(env, url, fixedPage[1])) || next();

  if (env.DB) {
    // Servicios: todo lo que se vende solo (lo que no es un paquete). Un paquete combina varios de estos servicios.
    if (path === "/servicios/") {
      const every = loc((await rows(env, "SELECT * FROM packages WHERE published=1 ORDER BY featured DESC, created_at DESC, id DESC")).filter(notPast));
      const all = every.filter((x) => kindOf(x) !== "paquete"), hasBundles = every.some((x) => kindOf(x) === "paquete");
      const T = tr(env);
      const has = new Set(all.map((x) => x.category)), svcCats = cats.filter((c) => c.kind === "packages" && has.has(c.slug)); // en el orden del panel
      const want = url.searchParams.get("categoria") || "", active = svcCats.some((c) => c.slug === want) ? want : "";
      const list = active ? all.filter((x) => x.category === active) : all;
      const chips = destinos([{ label: L.all, path: "/servicios/" }, ...svcCats.map((c) => ({ label: c.label, path: `/servicios/?categoria=${c.slug}` }))], active ? `/servicios/?categoria=${active}` : "/servicios/", L);
      const lead = pick(L.lang, "Cada serviço é reservado separadamente, com preço próprio. Prefere tudo resolvido? Veja os pacotes.", "Cada servicio se reserva por separado, con su propio precio. ¿Preferís todo resuelto? Mirá los paquetes.", "Each service is booked separately, with its own price. Prefer everything sorted? See the packages.");
      const banner = hasBundles
        ? `<aside class="mt-16 flex flex-wrap items-center justify-between gap-5 rounded-xl bg-mist p-6 sm:p-8"><div><p class="m-0 font-display text-xl font-semibold text-ink">${pick(L.lang, "Prefere tudo resolvido?", "¿Preferís todo resuelto?", "Prefer everything sorted?")}</p><p class="m-0 mt-1 text-mute">${pick(L.lang, "Os pacotes combinam vários serviços em uma só reserva.", "Los paquetes combinan varios servicios en una sola reserva.", "Packages combine several services in a single booking.")}</p></div><a href="/paquetes/?tipo=paquete" class="tw-btn tw-btn--primary"><span>${esc(pick(L.lang, "Ver pacotes", "Ver paquetes", "See packages"))}</span></a></aside>`
        : "";
      const canonical = siteUrl(env) + path;
      const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: T.sv, item: canonical }] };
      return listPage(env, pick(L.lang, "Serviços turísticos em Buenos Aires e preços", "Servicios turísticos en Buenos Aires y precios", "Buenos Aires tours and services: prices"), pick(L.lang, "Reserve cada serviço por separado: city tour, shows de tango, passeios de um dia e traslados em Buenos Aires, com preço por pessoa.", "Reservá cada servicio por separado: city tour, shows de tango, excursiones de un día y traslados en Buenos Aires, con precio por persona.", "Book each service separately: city tours, tango shows, day trips and transfers in Buenos Aires, with per-person prices."), path, listShell(T.sv, lead, `${pkgSection(list, chips + filterBar(list.length, L.lang), wa, L, "")}${banner}`, true), "servicios", ld);
    }
    // Paquetes: todos, por categoría (incluye los listados fijos de site.js) y ficha
    if (path === "/paquetes/" || SITE.listings.some((l) => l.listing === path) || /^\/paquetes\/categoria\/[^/]+\/$/.test(path)) {
      // "Para você": solo el bloque de tarjetas, según lo que miró este visitante (lo pide interes.js). No se guarda en caché ni se indexa.
      if (path === "/paquetes/" && url.searchParams.has("para")) {
        const l = await paraVos(env, url.searchParams.get("para"), loc);
        const h = pick(L.lang, "Continue de onde parou", "Seguí donde quedaste", "Pick up where you left off");
        const sec = l.length ? `<!--LANG_SWITCH--><section data-para data-home="${esc(pick(L.lang, "Escolhidos para você", "Elegidos para vos", "Picked for you"))}" class="tw"><div class="tw-wrap"><h2 class="m-0 mb-8 font-display text-h3 font-semibold text-ink">${esc(h)}</h2><div class="tw-carril"><div><div class="${CARD_GRID}">${l.map((x, i) => pkgCard(x, wa(x), L, i).replace("<article ", `<article data-rec="p:0:${x.id}" `)).join("").replace(/ data-fx="up" data-fx-delay="[^"]*"/g, "")}</div></div></div></div></section>` : "";
        return new Response(sec, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, max-age=300", "x-robots-tag": "noindex" } });
      }
      const c = path === "/paquetes/" ? null : cats.find((x) => x.kind === "packages" && (x.listing === path || path === `/paquetes/categoria/${x.slug}/`));
      // Categoría que ya no existe (borrada o renombrada): nunca un 404. Si el panel dejó una redirección (borrar/renombrar la crea),
      // se usa esa (301); si no, se lleva a la lista de todos los paquetes (302). Así los enlaces fijos, como los de la portada, no se rompen.
      if (path !== "/paquetes/" && !c) {
        const rd = (await rows(env, "SELECT to_path FROM redirects WHERE from_path=?", path))[0];
        return Response.redirect(url.origin + (rd ? rd.to_path : "/paquetes/"), rd ? 301 : 302);
      }
      if (c && c.listing && path !== c.listing) return Response.redirect(url.origin + c.listing, 301);
      // Página de venta que ahora toma los productos de otra categoría (SITE.vistas): tango, city tour y passeios salen de Buenos Aires.
      const V = c ? vistaDe(c.slug, counts) : null, top = V ? cats.find((x) => x.kind === "packages" && x.slug === V.category) || c : c;
      const pre = reqLang === PT ? "" : "/" + reqLang;
      if (V && !V.subs) return Response.redirect(url.origin + pre + `/paquetes/categoria/${V.category}/` + (V.ir ? `?sub=${V.ir}` : ""), 301);
      const inCat = (await rows(env, c ? "SELECT * FROM packages WHERE published=1 AND category=? ORDER BY featured DESC, created_at DESC, id DESC" : "SELECT * FROM packages WHERE published=1 ORDER BY featured DESC, created_at DESC, id DESC", ...(c ? [top.slug] : []))).filter(notPast);
      const found = V ? inCat.filter((x) => V.subs.includes(x.subcategory)) : inCat;
      const every = loc(found);
      // ?tipo=paquete | servicio filtra el listado (los paquetes combinan varios servicios; los servicios se venden solos).
      const tipo = ["paquete", "servicio"].includes(url.searchParams.get("tipo")) ? url.searchParams.get("tipo") : "";
      // Subcategorías de la categoría (solo las que tienen algo publicado): segunda fila de botones y filtro ?sub=.
      const subs = c ? (await rows(env, "SELECT * FROM subcategories WHERE parent=? ORDER BY sort_order, id", top.slug)).filter((sc) => inCat.some((x) => x.subcategory === sc.slug)).map(catL) : [];
      const subWant = url.searchParams.get("sub") || "", subOn = !V && subs.some((sc) => sc.slug === subWant) ? subWant : "";
      // Una subcategoría con página propia se muestra siempre en esa dirección, no en dos.
      if (subOn && !tipo) { const to = subPath(c.slug, subOn, counts); if (!to.includes("?")) return Response.redirect(url.origin + pre + to, 302); }
      const topPath = top ? catPath("packages", top) : path;
      const subChips = subs.length ? chipsRow([{ label: L.all, path: topPath }, ...subs.map((sc) => ({ label: sc.label, path: subPath(top.slug, sc.slug, counts) }))], subOn ? subPath(top.slug, subOn, counts) : path).replace('aria-label="Categorías"', `aria-label="${esc(top.label)}" data-subcats`) : "";
      const byKind = tipo ? every.filter((x) => (tipo === "paquete" ? kindOf(x) === "paquete" : kindOf(x) !== "paquete")) : every;
      const list = subOn ? byKind.filter((x) => x.subcategory === subOn) : byKind;
      const kinds = new Set(every.map((x) => (kindOf(x) === "paquete" ? "paquete" : "servicio")));
      // Sin categoría: "Passeios e pacotes" (lista todo); con ?tipo=paquete, "Pacotes". Antes decía "Pacotes" y mostraba servicios sueltos.
      const label = c ? c.label : tipo === "paquete" ? tr(env).pk : tr(env).all || tr(env).pk;
      // Categorías con página propia (shows de tango, city tour…): textos, tabla de precios y preguntas (functions/lib/landing.js).
      const P = c && !tipo && !subOn ? landing(c.slug, L.lang, list, new Map(found.map((x) => [x.id, x.slug]))) : null;
      const cardsOf = (n) => `${kindSwitch(path, kinds, tipo, L)}${pkgSection(list, pkgChips(top?.slug || "", topPath) + subChips + n, wa, L, "")}`;
      if (P) {
        const bySlug = P.posts.length ? new Map((await postIndex(env)).map((x) => [x.slug, x])) : new Map();
        const posts = P.posts.map((s) => bySlug.get(s)).filter(Boolean);
        return listPage(env, P.title, P.desc, path, listShell(P.h1, P.lead, (c.slug === "show-de-tango" ? pkgChips(top.slug, topPath) + (V ? subChips : "") + vitrine(list, new Map(found.map((x) => [x.id, x])), L) : cardsOf("")) + landingBody(P, list, posts), true), undefined, landingLd(env, P, list, path, L.lang), undefined, SHARE[c.slug] || (list.find((x) => x.image) || {}).image);
      }
      // Categoría sin descripción propia: título y descripción armados con lo que hay publicado (antes repetían "Paseos | Gasparotto Viajes").
      // Una categoría vacía no se indexa (Google la toma como página vacía) pero sigue funcionando para quien llega por un enlace.
      const names = list.slice(0, 3).map((x) => x.title).join(", ");
      const allText = tipo === "paquete"
        ? { title: pick(L.lang, "Pacotes em Buenos Aires: city tour, tango e mais", "Paquetes en Buenos Aires: city tour, tango y más", "Buenos Aires packages: city tour, tango and more"), desc: pick(L.lang, "Pacotes que juntam os melhores passeios e shows de Buenos Aires em uma única reserva, com preço por pessoa e atendimento em português.", "Paquetes que juntan los mejores paseos y shows de Buenos Aires en una sola reserva, con precio por persona y atención por WhatsApp.", "Packages that combine Buenos Aires tours and shows in a single booking, with per-person prices and support on WhatsApp."), lead: "" }
        : { title: pick(L.lang, "Passeios em Buenos Aires: tours, tango e pacotes", "Paseos en Buenos Aires: tours, tango y paquetes", "Things to do in Buenos Aires: tours, tango, day trips"), desc: pick(L.lang, `Todos os passeios da ${BRAND} em Buenos Aires: city tour, shows de tango, Tigre, Colonia e traslados. Preços por pessoa e reserva online.`, `Todos los paseos de ${BRAND} en Buenos Aires: city tour, shows de tango, Tigre, Colonia y traslados. Precios por persona y reserva online.`, `All ${BRAND} tours in Buenos Aires: city tour, tango shows, Tigre, Colonia and transfers. Per-person prices and online booking.`), lead: pick(L.lang, "City tour, shows de tango, Delta do Tigre, Colonia e traslados, com preço por pessoa e reserva online.", "City tour, shows de tango, Delta del Tigre, Colonia y traslados, con precio por persona y reserva online.", "City tours, tango shows, the Tigre Delta, Colonia and transfers, with per-person prices and online booking.") };
      const catTitle = c && !tipo && !subOn ? pick(L.lang, `${label}: preços e reserva online`, `${label}: precios y reserva online`, `${label}: prices and online booking`) : allText.title;
      const catDesc = c?.description || (c && list.length ? clip(pick(L.lang, `${label} com a ${BRAND}: ${list.length} opções com preço por pessoa e reserva online. ${names}.`, `${label} con ${BRAND}: ${list.length} opciones con precio por persona y reserva online. ${names}.`, `${label} with ${BRAND}: ${list.length} options with per-person prices and online booking. ${names}.`), 158) : allText.desc);
      return listPage(env, catTitle, catDesc, path, listShell(label, c?.description || (c ? "" : allText.lead), cardsOf(filterBar(list.length, L.lang)) + (c && !tipo ? compareTable(list, L) : ""), true), undefined, undefined, c && !every.length ? "noindex,follow" : undefined, c ? (list.find((x) => x.image) || {}).image : "");
    }
    // Buscador del blog: /blog/buscar/?q=… (no se indexa y no entra al caché de páginas, que no distingue el ?q=).
    if (path === "/blog/buscar/") {
      const T = blogText(env), q = (url.searchParams.get("q") || "").replace(/\s+/g, " ").trim().slice(0, 80);
      const list = q ? await searchPosts(env, q) : [];
      const tabs = publicCats(cats, counts, "posts", "").map((x) => ({ label: x.label, path: `/blog/categoria/${x.slug}/` }));
      const body = searchBody(env, { q, list, catMap, tabs, wa: waUrl(env, "Hola, quiero consultar por sus experiencias") });
      return html(renderPage("", { env, title: pageTitle(q ? `${T.searchT(q)} | Blog` : T.searchTitle), desc: T.searchLead, body, canonical: siteUrl(env) + path, robots: "noindex,follow" }), 200, env);
    }
    const pm = path.match(/^\/paquetes\/([^/]+)\/$/), bm = path.match(/^\/blog\/([^/]+)\/$/);
    for (const [m, table, render] of [[pm, "packages", packagePage], [bm, "posts", postPage]]) {
      if (!m || m[1] === "categoria") continue;
      const hit = await itemForLang(env.DB, table, table, m[1], reqLang);
      const p = hit?.p;
      // Evento de un solo día que ya pasó (Réveillon): se comporta como un producto retirado, sin tener que despublicarlo. Con una fecha nueva vuelve solo.
      if (p && table === "packages" && !notPast(hit.base))
        return Response.redirect(`${url.origin}${reqLang === PT ? "" : "/" + reqLang}${cats.some((x) => x.kind === "packages" && x.slug === p.category) ? `/paquetes/categoria/${p.category}/` : "/paquetes/"}`, 302);
      if (p) {
        const isPost = table === "posts";
        // En inglés no se muestran notas relacionadas: el blog está en portugués y quedarían títulos en otro idioma dentro de la página.
        const noExtras = reqLang === EN;
        // Categoría y, en una nota, autor, paquetes de la barra, relacionadas y anterior/siguiente: consultas independientes, en paralelo.
        const [cat0, people, blogPk, relPosts, adj] = await Promise.all([
          rows(env, "SELECT * FROM categories WHERE kind=? AND slug=?", table, p.category).then((r) => r[0]),
          isPost ? peopleFor(env.DB, p) : null,
          isPost ? pkgsParaNota(env, p) : [],
          isPost && !noExtras ? relatedFor(env, p) : [],
          isPost && reqLang === PT ? adjacentFor(env, p) : null, // anterior / siguiente (los títulos están en portugués: no se muestran en /es/ ni /en/)
        ]);
        const cat = table === "packages" && cat0 ? catL(cat0) : cat0;
        if (people) Object.assign(p, people);
        const blogPkgs = loc(blogPk);
        let extra;
        if (!isPost) {
          // Paquete → sus servicios (en el orden elegido). Servicio → los paquetes que lo incluyen.
          const slugs = partsOf(p).filter((x) => x !== p.slug).slice(0, 12);
          // Todo lo que arma la ficha es independiente entre sí: se pide en paralelo (antes eran ~9 viajes a D1 y a Google uno detrás de otro).
          const [got, inB, sub, parts0, g, gBlock, fotosCli, rate, relRows, notas] = await Promise.all([
            slugs.length ? rows(env, `SELECT * FROM packages WHERE published=1 AND slug IN (${slugs.map(() => "?").join(",")})`, ...slugs) : [],
            // Servicio → paquetes que lo incluyen (la tarjeta no necesita el contenido).
            rows(env, `SELECT ${PKG_CARD_COLS} FROM packages WHERE published=1 AND slug != ? AND meta LIKE ? ORDER BY featured DESC, created_at DESC, id DESC LIMIT 12`, p.slug, `%"${p.slug}"%`),
            // Subcategoría (si la tiene): aparece en la ruta de navegación y lleva al listado filtrado.
            p.subcategory ? rows(env, "SELECT * FROM subcategories WHERE parent=? AND slug=?", p.category, p.subcategory).then((r) => r[0] || null) : null,
            // Paquete que combina servicios: itinerario completo (incluye servicios no publicados) y precio automático para el desglose.
            isBundle(p) ? loadParts(env.DB, p) : null,
            // Reseñas de Google en la ficha: la calificación arriba (junto al título y en la tarjeta) y los comentarios al final.
            placesData(env).catch(() => null),
            googleBlock(env, "reviews").catch(() => ""),
            memoize("clientes", 600e3, () => rows(env, PHOTOS_SQL + " LIMIT 8"), () => true, true),
            // Mercado Pago Argentina (pesos): solo en la ficha en español, con el token cargado y la cotización puesta en el panel.
            // Con las monedas por país encendidas, el botón (oculto) va en todos los idiomas: la reserva decide si mostrarlo (visitas desde Argentina).
            mparEnabled(env) ? (reqLang === ES ? mparRate(env.DB, env) : fxArsRate(env)).catch(() => 0) : 0,
            relatedPkgRows(env, p),
            reqLang === PT ? notasDeFicha(env, p) : [],
          ]);
          const bySlug = new Map(got.map((x) => [x.slug, x]));
          const inBundles = inB.filter((x) => partsOf(x).includes(p.slug)).slice(0, 3);
          const items = parts0 ? bundleItems(p, parts0) : [];
          extra = { parts: slugs.map((x) => bySlug.get(x)).filter(Boolean), inBundles, sub, items, quote: items.length ? bundleQuote(p, items) : null, g, gBlock, fotosCli, mpOn: rate > 0 && reqLang === ES, mpBtn: mparEnabled(env), relRows, notas };
        } else if (adj) extra = { adj };
        const relPk = isPost ? null : loc(pickRelated(extra.relRows, [...extra.parts, ...extra.inBundles].map((x) => x.slug)));
        if (!isPost && trm) { extra.parts = loc(extra.parts); extra.inBundles = loc(extra.inBundles); if (extra.sub) extra.sub = catL(extra.sub); }
        if (extra?.sub) extra.sub = { ...extra.sub, path: subPath(p.category, extra.sub.slug, counts) }; // su página de venta, si la tiene
        return itemResponse(env, reqLang, hit, table, html(render(env, stubShell(env), p, isPost ? relPosts : relPk, cat, blogPkgs, catMap, extra), 200, env));
      }
      const rd = (await rows(env, "SELECT to_path FROM redirects WHERE from_path=?", path))[0];
      if (rd) return Response.redirect(url.origin + rd.to_path, 301);
      // Producto que estuvo publicado y se retiró (una cena de Navidad que ya pasó): quien llega de Google o de un enlace viejo va a su categoría.
      // Es temporal (302): puede volver a publicarse. Un borrador que nunca se vio sigue dando 404.
      if (table === "packages") {
        const pre = reqLang === PT ? "" : "/" + reqLang;
        const old = (await rows(env, "SELECT p.category FROM packages p LEFT JOIN translations t ON t.kind='packages' AND t.ref_id=p.id AND t.lang=? WHERE p.published=0 AND (p.slug=? OR t.slug=?) AND EXISTS (SELECT 1 FROM page_views v WHERE v.path = '/paquetes/' || p.slug || '/') LIMIT 1", reqLang, m[1], m[1]))[0];
        if (old) return Response.redirect(`${url.origin}${pre}${cats.some((x) => x.kind === "packages" && x.slug === old.category) ? `/paquetes/categoria/${old.category}/` : "/paquetes/"}`, 302);
      }
      return notFound(env, url);
    }
    // Autor: /autor/<slug>/ (solo perfiles públicos)
    const am = path.match(/^\/autor\/([^/]+)\/$/);
    if (am) {
      const a = await authorBySlug(env.DB, am[1]);
      if (!a) return notFound(env, url);
      const posts = await rows(env, `SELECT id,slug,title,excerpt,image,image_alt,category,publish_date,created_at,read_mins,CASE WHEN read_mins>0 THEN 0 ELSE LENGTH(content) END AS content_len FROM posts WHERE published=1 AND author_id=? AND ${LIVE} ORDER BY COALESCE(NULLIF(publish_date,''),created_at) DESC, id DESC LIMIT 30`, a.id);
      const canonical = siteUrl(env) + path, T = blogText(env);
      const ld = { "@context": "https://schema.org", "@graph": [
        { "@type": "ProfilePage", "@id": canonical + "#page", url: canonical, name: a.name, mainEntity: personLd(env, a) },
        breadcrumbLd(env, [{ name: T.home, path: "/" }, { name: a.name, path }]),
      ] };
      const hl = String(a.headline || "").split(/[,.;]/)[0].trim(); // el título usa solo la primera frase del cargo (antes ponía la biografía entera: 156 caracteres)
      return html(renderPage("", { env, title: pageTitle(hl && a.name.length + hl.length < 58 ? `${a.name} · ${hl}` : a.name), desc: clipFrase(a.bio || a.headline || a.name, 155), body: authorBody(env, { a, posts, catMap }), canonical, image: a.avatar ? absUrl(env, a.avatar) : "", ld: ldScript(ld) }), 200, env);
    }
    // Blog: índice y categorías
    const bc = path.match(/^\/blog\/categoria\/([^/]+)\/(?:pagina\/(\d+)\/)?$/);
    const bp = path.match(/^\/blog\/pagina\/(\d+)\/$/);
    if (path === "/blog/" || bc || bp) {
      const c = bc && cats.find((x) => x.kind === "posts" && x.slug === bc[1]);
      if (bc && !c) {
        // También las páginas 2, 3… de una categoría renombrada: van a la primera de la nueva.
        const rd = (await rows(env, "SELECT to_path FROM redirects WHERE from_path IN (?,?)", path, `/blog/categoria/${bc[1]}/`))[0];
        return rd ? Response.redirect(url.origin + rd.to_path, 301) : notFound(env, url);
      }
      const base = c ? `/blog/categoria/${c.slug}/` : "/blog/";
      const page = Number((bc ? bc[2] : bp && bp[1]) || 1);
      // /pagina/1/ es la misma lista que la base: se redirige para no duplicar contenido.
      if (page === 1 && (bc ? bc[2] : bp)) return Response.redirect(url.origin + base, 301);
      // Total de notas (para la paginación): se cuenta aparte y sin traer filas. Se reutiliza `counts` (ya calculado arriba);
      // si por algún motivo no estuviera, se cuenta con una consulta chica.
      let total = 0;
      for (const [k, n] of counts) if (k.startsWith("posts:") && (!c || k === "posts:" + c.slug)) total += n;
      if (!total && env.DB) total = Number((await rows(env, `SELECT COUNT(*) n FROM posts WHERE published=1 AND ${LIVE}${c ? " AND category=?" : ""}`, ...(c ? [c.slug] : [])))[0]?.n) || 0;
      const pages = Math.max(1, Math.ceil(total / BLOG_PER_PAGE));
      if (page > pages) return notFound(env, url);
      // Solo las 10 de esta página y sin el texto completo (read_mins trae los minutos exactos; content_len solo se calcula para entradas viejas que aún no lo tienen).
      const list = await rows(env, `SELECT id,slug,title,excerpt,image,image_alt,category,publish_date,created_at,read_mins,CASE WHEN read_mins>0 THEN 0 ELSE LENGTH(content) END AS content_len FROM posts WHERE published=1 AND ${LIVE}${c ? " AND category=?" : ""} ORDER BY COALESCE(NULLIF(publish_date,''),created_at) DESC, id DESC LIMIT ? OFFSET ?`, ...(c ? [c.slug] : []), BLOG_PER_PAGE, (page - 1) * BLOG_PER_PAGE);
      if (page > 1 && !list.length) return notFound(env, url); // el conteo guardado puede estar unos segundos desactualizado
      const tabs = publicCats(cats, counts, "posts", c?.slug || "").map((x) => ({ label: x.label, path: `/blog/categoria/${x.slug}/` }));
      const T = blogText(env), lang = langOf(env), canonical = siteUrl(env) + path;
      const pageTag = page > 1 ? ` | ${T.page} ${page}` : "";
      const title = (c ? pick(lang, `${c.label}: guias e dicas de viagem`, `${c.label}: guías y consejos de viaje`, `${c.label}: travel guides and tips`) : T.title) + pageTag, desc = c?.description || (c ? pick(lang, `${c.label}: guias, roteiros e dicas práticas escritos pela equipe da ${BRAND}, agência de viagens em Buenos Aires desde 2006.`, `${c.label}: guías, itinerarios y consejos prácticos del equipo de ${BRAND}, agencia de viajes en Buenos Aires desde 2006.`, `${c.label}: guides, itineraries and practical tips from the team at ${BRAND}, a Buenos Aires travel agency since 2006.`) : T.desc);
      const ld = blogIndexLd(env, { url: canonical, title, desc, lang, posts: list, crumbs: [{ name: "Blog", path: "/blog/" }, ...(c ? [{ name: c.label, path: base }] : []), ...(page > 1 ? [{ name: `${T.page} ${page}`, path }] : [])] });
      return listPage(env, title, desc, path, blogIndexBody(env, { list, cat: c || null, catMap, tabs, active: base, wa: waUrl(env, "Hola, quiero consultar por sus experiencias"), page, pages, base, total }), "blog", ld);
    }
  }
  return notFound(env, url);
}

// Ficha publicada: si tiene traducciones, la página lleva hreflang hacia todas las versiones (portugués, español, inglés).
// En español e inglés además se cambian las URLs de la versión portuguesa (canonical, og:url, JSON-LD) por las del idioma de la página.
async function itemResponse(env, lang, hit, table, res) {
  const ptPath = itemPath(table, hit.base.slug);
  const live = await liveTranslations(env.DB, table, hit.base.id);
  if (!live.length) return res;
  const alts = [{ lang: PT, path: ptPath }, ...live.map((t) => ({ lang: t.lang, path: langPathOf(t.lang, itemPath(table, t.slug)) }))];
  let body = await res.text();
  const own = lang === PT ? null : alts.find((a) => a.lang === lang);
  if (own) body = localizeUrls(body, siteUrl(env), ptPath, own.path);
  body = addToHead(body, alternateLinks(siteUrl(env), alts));
  return new Response(body, res);
}

async function notFound(env, url) {
  return (await staticPage(env, url, "404", 404)) || new Response("Not found", { status: 404 });
}

// Ofertas vencidas: como mucho una vez por minuto por datacenter se reponen los precios de antes y se limpia la caché de esas páginas.
let offersAt = 0;
async function offersTick(env, origin) {
  if (Date.now() - offersAt < 60e3) return;
  offersAt = Date.now();
  if (!(await sharedTick("offers", 60e3))) return; // otra instancia de este datacenter ya lo revisó en el último minuto
  try { const paths = await restoreExpired(env.DB); if (paths.length) await purge(origin, ["/", "/paquetes/", "/servicios/", ...paths]); } catch { /* sin base todavía */ }
}

export async function onRequest(ctx) {
  initBrand(ctx.env, new URL(ctx.request.url).origin);
  initLayout(ctx.env);
  const url0 = new URL(ctx.request.url);
  setOrigin(url0.origin);
  ctx.stat = {};
  await offersTick(ctx.env, url0.origin);
  // Páginas públicas de contenido: si hay copia reciente se sirve sin tocar D1; si no, se arma y se guarda (tiempos en edge.js).
  // El caché se arma por ruta: las páginas con query (buscador, ?categoria=, ?tipo=) se arman siempre; los parámetros de
  // anuncios (?fbclid=, ?utm_…) no cuentan, porque no cambian la página.
  const edge = edgeable(ctx.request, url0);
  const saved = edge ? await edgeGet(url0) : null;
  let res = saved && saved.res;
  if (res) {
    // Copia vencida hace poco: se entrega igual y se renueva por detrás (una vez, no una por visita).
    if (saved.stale && ctx.waitUntil && await sharedTick("renovar-" + url0.pathname, 30e3)) ctx.waitUntil(
      handle({ ...ctx, stat: {}, waitUntil: ctx.waitUntil.bind(ctx) }).then((r) => (r.status === 200 ? edgePut(url0, r) : edgeDrop(url0))).catch((e) => console.error("renovar:", e?.message)));
    res = new Response(res.body, res); res.headers.set("cache-control", NO_CACHE); res.headers.set("x-edge-cache", saved.stale ? "STALE" : "HIT"); res.headers.delete("x-edge-at");
  }
  else {
    res = await handle(ctx);
    if (edge && res.status === 200) { const job = edgePut(url0, res); if (ctx.waitUntil) ctx.waitUntil(job); else await job; }
  }
  if (ctx.request.method === "GET" && res.status === 200) {
    const p = new URL(ctx.request.url).pathname;
    if (p === "/" || VIEW_RE.test(p)) {
      const job = recordView(ctx.env, ctx.request, p, p === "/" ? ctx.stat.ab : "");
      if (ctx.waitUntil) ctx.waitUntil(job);
    }
  }
  if (isProdHost(ctx.env, new URL(ctx.request.url))) return res;
  const out = new Response(res.body, res);
  out.headers.set("x-robots-tag", "noindex, nofollow");
  return out;
}
