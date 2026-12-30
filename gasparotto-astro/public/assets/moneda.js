/* Monedas por país (ver functions/lib/fx.js). Sin dependencias.
   Si el panel lo tiene apagado, /api/fx responde { on: false } y este archivo no toca nada.
   Convierte en pantalla los "R$ 150" a pesos (Argentina) o dólares (el resto); Brasil sigue en reales.
   No convierte el formulario de reserva ni la ventana de pago: ahí se ve lo que realmente se cobra. */
(function () {
  "use strict";
  var KEY = "gv_fx", PICK = "gv_cur", TTL = 30 * 60e3;
  var G = window.__GV || {}, LOC = G.lang === "es" ? "es-AR" : G.lang === "en" ? "en-US" : "pt-BR";
  // Sin "(?<!…)": los iPhone con iOS anterior a 16.4 no lo entienden y se caía todo el archivo.
  var RE = /(^|[^A-Za-z])R\$\s?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/g;
  var SKIP = "script,style,textarea,input,select,option,form,[data-pay],[data-psheet],[data-fx-skip],.gv-fx";
  var FX = null, CUR = "BRL", busy = false;

  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function pref(v) { try { if (v === undefined) return localStorage.getItem(PICK); localStorage.setItem(PICK, v); } catch (e) { return null; } }
  // "1.234,50" → 1234.5
  function brl(s) { return Number(String(s).replace(/\./g, "").replace(",", ".")); }
  function fmt(v, cur) {
    var n = Math.ceil(v); // siempre hacia arriba, igual que el cobro de Mercado Pago
    try { return new Intl.NumberFormat(cur === "ARS" ? "es-AR" : LOC, { style: "currency", currency: cur, currencyDisplay: cur === "USD" ? "symbol" : "narrowSymbol", maximumFractionDigits: 0 }).format(n).replace(/^\$\s?(?=\d)/, cur === "USD" ? "US$ " : "$ "); }
    catch (e) { return cur + " " + n; }
  }
  function conv(text) {
    if (CUR === "BRL") return text;
    var r = FX.rates[CUR];
    return text.replace(RE, function (m, a, n) { return a + fmt(brl(n) * r, CUR); });
  }
  function apply(root) {
    if (!FX || busy) return;
    busy = true;
    var w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) {
      var orig = n.__gvO !== undefined && n.nodeValue === n.__gvS ? n.__gvO : n.nodeValue;
      if (!orig || orig.indexOf("R$") < 0) continue;
      var el = n.parentElement;
      if (!el || el.closest(SKIP)) continue;
      list.push([n, orig]);
    }
    for (var i = 0; i < list.length; i++) {
      var t = list[i][0], o = list[i][1], v = conv(o);
      t.__gvO = o; t.__gvS = v;
      if (t.nodeValue !== v) t.nodeValue = v;
    }
    busy = false;
  }
  function pill() {
    var lab = { pt: ["Moeda", "Valores aproximados. Você paga em reais com Pix ou em pesos com Mercado Pago."], es: ["Moneda", "Valores aproximados. Pagás en reales con Pix o en pesos con Mercado Pago."], en: ["Currency", "Approximate amounts. You pay in Brazilian reais with Pix or in Argentine pesos with Mercado Pago."] }[G.lang === "es" ? "es" : G.lang === "en" ? "en" : "pt"];
    var d = document.createElement("label");
    d.className = "gv-fx"; d.title = lab[1];
    var BASE = "display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:#fff;font:600 13px/1 system-ui,sans-serif;color:#1d2b3a;";;
    var s = document.createElement("select");
    s.setAttribute("aria-label", lab[0]);
    s.setAttribute("style", "border:0;background:transparent;font:inherit;color:inherit;cursor:pointer");
    [["BRL", "R$ BRL"], ["ARS", "$ ARS"], ["USD", "US$ USD"]].forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; if (o[0] === CUR) op.selected = true; s.appendChild(op); });
    s.addEventListener("change", function () { CUR = s.value; pref(CUR); share(); apply(); });
    d.appendChild(s);
    document.body.appendChild(d);
    // En el celular, la ficha tiene abajo la barra fija "A partir de … · Reservar": el selector va encima de la barra,
    // nunca sobre el precio (antes lo tapaba).
    function place() {
      try {
        // En el celular flotando tapaba textos y enlaces ("Ver outras datas"): va quieto, junto al precio si la página tiene un lugar
        // marcado (data-fx-slot) y si no al final, en el pie. En la computadora sigue abajo a la izquierda.
        if (window.matchMedia && window.matchMedia("(max-width: 1023.98px)").matches) {
          var home = document.querySelector("[data-fx-slot]") || document.querySelector("footer .tw-wrap") || document.querySelector("footer");
          if (home) { d.setAttribute("style", BASE + "border:1px solid rgba(7,26,51,.18)"); if (d.parentNode !== home) home.appendChild(d); return; }
        }
        d.setAttribute("style", BASE + "position:fixed;left:12px;bottom:12px;z-index:40;box-shadow:0 2px 10px rgba(0,0,0,.15)");
        if (d.parentNode !== document.body) document.body.appendChild(d);
        var bars = document.querySelectorAll(".fixed.inset-x-0.bottom-0"), h = 0;
        for (var i = 0; i < bars.length; i++) { var b = bars[i], cs = getComputedStyle(b); if (b !== d && b.offsetHeight && cs.display !== "none" && cs.visibility !== "hidden") h = Math.max(h, b.offsetHeight); }
        d.style.bottom = (h ? h + 10 : 12) + "px";
      } catch (e) {}
    }
    place();
    try { window.addEventListener("resize", place); setTimeout(place, 800); } catch (e) {}
  }
  // El formulario de reserva (conv.js) lee esto: en pesos, y sin Pix, solo si hay cobro en pesos (j.mp).
  function share() {
    window.__GVFX = { cur: CUR, rates: FX.rates, mp: !!FX.mp };
    try { document.dispatchEvent(new CustomEvent("gv-fx")); } catch (e) {}
  }
  function start(j) {
    if (!j || !j.on || !j.rates || !(j.rates.ARS > 0) || !(j.rates.USD > 0)) return;
    FX = j;
    var p = pref();
    // En portugués se arranca siempre en reales, aunque se entre desde Argentina: es el brasileño que ya está de viaje y paga con Pix.
    // Si el visitante elige otra moneda en el selector, se respeta.
    CUR = p === "BRL" || p === "ARS" || p === "USD" ? p : G.lang !== "es" && G.lang !== "en" ? "BRL" : j.cur || "BRL";
    pill();
    share();
    apply();
    // Lo que se dibuja después (filtros, calendario, relacionados) también se convierte.
    var t = null;
    new MutationObserver(function () { if (busy) return; clearTimeout(t); t = setTimeout(function () { apply(); }, 60); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function load() {
    var c = store(KEY), j = null;
    try { j = c ? JSON.parse(c) : null; } catch (e) { j = null; }
    if (j && j.t && Date.now() - j.t < TTL) return start(j);
    fetch("/api/fx", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return;
      j.t = Date.now(); store(KEY, JSON.stringify(j));
      start(j);
    }).catch(function () {});
  }
  if (/^\/admin/.test(location.pathname)) return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
})();
