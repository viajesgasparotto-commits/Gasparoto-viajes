// Se carga antes que la página, solo dentro de la app: esconde el menú y el pie de la web (la app tiene los suyos)
// y le avisa a la app el título, la foto y si hay una ventana abierta. La web no cambia para nadie más.
(function () {
  if (window.top !== window || window.__gvApp) return;
  window.__gvApp = 1;
  var css = "[data-site-header],body>footer,[href='#contenido']{display:none!important}" +
    "html{-webkit-tap-highlight-color:transparent;scroll-padding-top:12px!important}" +
    "body{overscroll-behavior-y:contain;-webkit-touch-callout:none}" +
    "a,button,label,summary,nav,h1,h2{-webkit-user-select:none;user-select:none}" +
    "a:active,button:active,article:active{transition:opacity .08s;opacity:.72}" +
    // En los listados la barra de la app ya dice dónde estás: se va el encabezado azul y se empieza por los paseos.
    "html[data-gvapp-lista] main>.tw-page>section.bg-night:first-child,main .tw-cta-bg,[data-gvapp-fuera]{display:none!important}" +
    // Portada: foto más corta, un solo botón y enseguida los paseos.
    "html[data-gvapp-inicio] [data-hero-photo]{min-height:19rem!important}" +
    "html[data-gvapp-inicio] [data-hero-photo] a[data-gv-wa],html[data-gvapp-inicio] [data-hero-photo] div[data-fx]~p{display:none!important}" +
    "html[data-gvapp-inicio] .tw-section{padding-top:2.25rem!important;padding-bottom:2.25rem!important}";
  function send(o) { try { window.GVApp.postMessage(JSON.stringify(o)); } catch (e) { /* celular viejo: la app sigue sin estos datos */ } }
  function style() {
    var r = document.documentElement;
    if (!r) return false;
    if (/^(\/(es|en))?\/paquetes\/$/.test(location.pathname)) r.setAttribute("data-gvapp-lista", "");
    if (/^\/(es\/|en\/)?$/.test(location.pathname)) r.setAttribute("data-gvapp-inicio", "");
    var s = document.createElement("style"); s.textContent = css; (document.head || r).appendChild(s);
    return true;
  }
  if (!style()) new MutationObserver(function (m, o) { if (style()) o.disconnect(); }).observe(document, { childList: true });

  // Mercado Pago y WhatsApp abren "otra pestaña": en la app no hay pestañas, así que va por la misma y la app la manda afuera.
  window.open = function (u) { if (u) location.href = u; return null; };
  if (window.GVApp) {
    window.print = function () { send({ t: "imprimir" }); }; // el voucher: imprimir o guardar en PDF con la pantalla de Android
    try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: function (s) { send({ t: "copiar", s: String(s) }); return Promise.resolve(); } } }); } catch (e) { /* queda la de siempre */ }
  }
  // En la portada de la app quedan los paseos, las categorías y las reseñas; "cómo funciona", equipo, clientes, notas y preguntas se ven en la web.
  function podar() {
    if (!document.documentElement.hasAttribute("data-gvapp-inicio")) return;
    Array.prototype.forEach.call(document.querySelectorAll("main section"), function (x) {
      var queda = x.matches("[data-hero],#paquetes,[aria-labelledby=intents-h],[aria-labelledby=mix-h]") || x.querySelector(".gvr,[class*=gvg-r],[data-gv-google],[class*=google]");
      if (!queda) x.setAttribute("data-gvapp-fuera", "");
    });
  }
  // Precio en reales que la página le informa a Google: sirve para avisar si un favorito baja de precio.
  function precio() {
    var v = 0;
    function ver(j) {
      if (!j || typeof j !== "object" || v) return;
      if (Array.isArray(j)) return j.forEach(ver);
      if (j.offers && !Array.isArray(j.offers) && j.offers.priceCurrency === "BRL") v = Number(j.offers.lowPrice || j.offers.price) || 0;
      if (j["@graph"]) ver(j["@graph"]);
    }
    Array.prototype.forEach.call(document.querySelectorAll('script[type="application/ld+json"]'), function (x) { try { ver(JSON.parse(x.textContent)); } catch (e) { /* otro dato */ } });
    return v;
  }
  // Reserva hecha, pagada o cancelada: la app la guarda en "Minha viagem". Solo mira las respuestas de la propia web.
  var fetchWeb = window.fetch;
  if (fetchWeb) window.fetch = function (u, o) {
    var p = fetchWeb.apply(this, arguments), d = String(u && u.url || u), m = /^\/api\/book(\/(status|pay|cancel))?(\?|$)/.exec(d);
    if (m) p.then(function (r) { return r.clone().json().then(function (j) {
      var id; try { id = Number(o && o.body ? JSON.parse(o.body).id : (/[?&]id=(\d+)/.exec(d) || [])[1]); } catch (e) { id = 0; }
      if (!m[2]) { if (r.ok && j.ok && j.id && j.token) send({ t: "reserva", id: j.id, token: j.token, url: location.origin + location.pathname, titulo: String(j.package || "") + (j.option ? " \u00b7 " + j.option : ""), fecha: j.date || "", hora: j.time || "", personas: j.pax || 0, total: j.total || 0, moneda: j.currency || "BRL", segundos: j.expires_in || 0 }); }
      else if (j.paid || j.status === "pagada") send({ t: "estado", id: id || j.id, v: "pagada" });
      else if (m[2] === "cancel" && r.ok && j.ok) send({ t: "estado", id: id, v: "cancelada" });
      else if (j.status === "vencida" || j.status === "cancelada") send({ t: "estado", id: id, v: j.status });
    }); }).catch(function () { /* sin red o sin datos */ });
    return p;
  };
  // "Agregar al calendario": en vez de bajar un archivo, abre el calendario del celular.
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download$=".ics"]');
    if (a && window.GVApp) { e.preventDefault(); e.stopPropagation(); send({ t: "calendario", id: Number((/(\d+)\.ics$/.exec(a.getAttribute("download")) || [])[1]) || 0 }); }
  }, true);
  function ready() {
    podar();
    var h = document.querySelector("main h1") || document.querySelector("h1"), i = document.querySelector('meta[property="og:image"]'), w = document.querySelector('a[href*="wa.me/"]');
    send({ t: "pagina", url: location.href, titulo: h ? h.textContent.trim() : document.title, foto: i ? i.content : "", precio: precio(), wa: w ? w.href.split("?")[0] : "" });
    var last = null;
    function lock() { var c = document.documentElement.classList, v = c.contains("gvbk-lock") || c.contains("gv-ps-lock"); if (v !== last) { last = v; send({ t: "ventana", v: v }); } }
    new MutationObserver(lock).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); lock();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
