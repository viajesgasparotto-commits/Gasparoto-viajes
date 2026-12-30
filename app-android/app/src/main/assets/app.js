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
    "html[data-gvapp-lista] main>.tw-page>section.bg-night:first-child{display:none!important}";
  function send(o) { try { window.GVApp.postMessage(JSON.stringify(o)); } catch (e) { /* celular viejo: la app sigue sin estos datos */ } }
  function style() {
    var r = document.documentElement;
    if (!r) return false;
    if (/^(\/(es|en))?\/paquetes\/$/.test(location.pathname)) r.setAttribute("data-gvapp-lista", "");
    var s = document.createElement("style"); s.textContent = css; (document.head || r).appendChild(s);
    return true;
  }
  if (!style()) new MutationObserver(function (m, o) { if (style()) o.disconnect(); }).observe(document, { childList: true });

  // Mercado Pago y WhatsApp abren "otra pestaña": en la app no hay pestañas, así que va por la misma y la app la manda afuera.
  window.open = function (u) { if (u) location.href = u; return null; };
  if (window.GVApp) {
    try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: function (s) { send({ t: "copiar", s: String(s) }); return Promise.resolve(); } } }); } catch (e) { /* queda la de siempre */ }
  }
  function ready() {
    var h = document.querySelector("main h1") || document.querySelector("h1"), i = document.querySelector('meta[property="og:image"]'), w = document.querySelector('a[href*="wa.me/"]');
    send({ t: "pagina", url: location.href, titulo: h ? h.textContent.trim() : document.title, foto: i ? i.content : "", wa: w ? w.href.split("?")[0] : "" });
    var last = null;
    function lock() { var c = document.documentElement.classList, v = c.contains("gvbk-lock") || c.contains("gv-ps-lock"); if (v !== last) { last = v; send({ t: "ventana", v: v }); } }
    new MutationObserver(lock).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); lock();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
