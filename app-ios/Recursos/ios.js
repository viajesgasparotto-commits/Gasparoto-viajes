// Lo propio de iPhone, antes que app.js y que la página: el puente con la app y tres costumbres de Safari.
(function () {
  if (window.top !== window || window.GVApp) return;
  var m = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.GVApp;
  if (m) window.GVApp = { postMessage: function (s) { m.postMessage(String(s)); } };
  // Sin medición de terceros dentro de la app: no se cargan el píxel de Meta ni Google Tag Manager y no aparece el aviso de cookies.
  // (Apple exige un permiso aparte para seguir a las personas entre apps.)
  try { localStorage.setItem("gv_consent", JSON.stringify({ v: 1, a: 0, p: 0, ts: Date.now() })); } catch (e) { /* sin lugar */ }
  document.addEventListener("touchstart", function () {}, { passive: true }); // para que :active responda al tocar
  // Con el teclado abierto queda poco lugar: el campo que se está completando va al medio de lo que se ve, no debajo del botón de pagar.
  document.addEventListener("focusin", function (e) {
    var c = e.target; if (!/^(INPUT|TEXTAREA)$/.test(c.tagName) || /^(checkbox|radio|hidden|search)$/.test(c.type)) return;
    setTimeout(function () { if (document.activeElement === c) c.scrollIntoView({ block: "center", behavior: "smooth" }); }, 420);
  });
  function listo() {
    var v = document.querySelector('meta[name="viewport"]'); // al tocar un campo, Safari agranda la página: en la app no
    if (v && !/maximum-scale/.test(v.content)) v.content += ",maximum-scale=1";
    var s = document.createElement("style"); s.textContent = "input,textarea,select{-webkit-user-select:text}" + (window.__gvLetra ? "html{-webkit-text-size-adjust:" + window.__gvLetra + "%!important}" : ""); document.head.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", listo); else listo();
})();
