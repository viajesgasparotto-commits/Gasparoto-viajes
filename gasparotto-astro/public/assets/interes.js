// "Para você": al volver a la portada o a la lista de paseos, muestra lo último que miró y otros del mismo tipo (tango, city tour, una ciudad…).
// Solo si aceptó las cookies con el texto que lo explica (gv_consent.p). Lo mirado queda en este navegador 30 días; al servidor van nombres de páginas,
// sin ningún dato de la persona. Si rechaza, se borra. El criterio está en functions/lib/recomendar.js (interes).
(function () {
  var doc = document, KEY = "gv_visto", DIAS = 30 * 864e5, MAX = 10;
  function get(st, k) { try { return JSON.parse(st.getItem(k) || "null"); } catch (e) { return null; } }
  function ok() { try { var c = get(localStorage, "gv_consent"); return !!(c && c.a === 1 && c.p === 1); } catch (e) { return false; } }
  function lista() { var l = get(localStorage, KEY); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x.k === "string" && Date.now() - x.t < DIAS; }) : []; }
  function anotar(k) {
    if (!ok()) return;
    var l = lista().filter(function (x) { return x.k !== k; }); l.unshift({ k: k, t: Date.now() });
    try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, MAX))); } catch (e) {}
  }
  var m = /^(\/es|\/en)?(\/.*)$/.exec(location.pathname) || [], pre = m[1] || "", path = m[2] || "/";
  var ficha = /^\/paquetes\/([\w-]+)\/$/.exec(path), cat = /^\/paquetes\/categoria\/([\w-]+)\/$/.exec(path);
  function pagina() {
    if (ficha && window.__GVP) anotar("p:" + ficha[1]);
    else if (cat) { var s = new URLSearchParams(location.search).get("sub"); anotar("c:" + cat[1] + (s && /^[\w-]+$/.test(s) ? "/" + s : "")); }
  }

  function avisar() { try { doc.dispatchEvent(new CustomEvent("gv-rec")); } catch (e) {} } // conv.js cuenta cuáles se ven
  function pintar(html) {
    var t = doc.createElement("div"); t.innerHTML = html;
    var sec = t.querySelector("[data-para]"); if (!sec || doc.querySelector("[data-para]")) return;
    // Portada: cambian las tarjetas principales (misma cantidad y lugar, así la página no salta). Lista: un bloque arriba de los destinos.
    if (path === "/") {
      var home = doc.getElementById("paquetes"), g = home && home.querySelector(".tw-carril article"), nuevas = sec.querySelectorAll("article"), h = home && home.querySelector("h2");
      g = g && g.parentNode; if (!g || nuevas.length < g.children.length) return;
      var n = g.children.length; g.innerHTML = ""; for (var i = 0; i < n; i++) g.appendChild(nuevas[i]);
      if (h) h.textContent = sec.getAttribute("data-home");
      home.setAttribute("data-para", ""); avisar();
      return;
    }
    var fila = doc.querySelector(".tw-seg, .tw-dest");
    if (fila) { sec.className = "mb-12"; sec.firstElementChild.className = ""; fila.parentNode.insertBefore(sec, fila); avisar(); }
  }
  function mostrar() {
    if (path !== "/" && path !== "/paquetes/" || location.search.indexOf("tipo=") > 0 || !ok()) return;
    var l = lista(); if (!l.length) return;
    var url = pre + "/paquetes/?para=" + encodeURIComponent(l.map(function (x) { return x.k; }).join(","));
    // Guardado 10 min en esta pestaña: se dibuja de una y la página no salta.
    var g = get(sessionStorage, "gv-para");
    if (g && g.u === url && Date.now() - g.t < 6e5) return pintar(g.h);
    fetch(url).then(function (r) { return r.ok ? r.text() : ""; }).then(function (h) {
      if (!h) return;
      try { sessionStorage.setItem("gv-para", JSON.stringify({ u: url, t: Date.now(), h: h })); } catch (e) {}
      pintar(h);
    }).catch(function () {});
  }

  mostrar(); pagina();
  // Buscador de la lista: lo que escribió, al salir del campo.
  var q = doc.querySelector("[data-gv-filter] [data-q]");
  if (q) q.addEventListener("change", function () { var v = q.value.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").trim().slice(0, 30); if (v.length > 2 && !/\d{4}/.test(v)) anotar("q:" + v); });
  // Ya compró esto: se deja de insistir con lo mismo y se ofrece lo que lo completa.
  doc.addEventListener("gv:paid", function () { if (ficha) anotar("b:" + ficha[1]); });
  doc.addEventListener("gv-consent", function (e) { if (e.detail && e.detail.ok) pagina(); else try { localStorage.removeItem(KEY); sessionStorage.removeItem("gv-para"); } catch (x) {} });
})();
