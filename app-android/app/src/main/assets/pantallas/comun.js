// Datos de las pantallas propias: salen de las páginas públicas de la web, en el idioma de la app, y quedan guardados
// para que la app abra al instante (y también sin conexión) mientras se actualizan por detrás.
"use strict";
var LG = (/^\/_app\/(pt|es|en)\//.exec(location.pathname) || [0, "pt"])[1], PRE = LG === "pt" ? "" : "/" + LG, K = { pt: 0, es: 1, en: 2 }[LG];
var T = function (o) { return o[K]; };
document.documentElement.lang = LG === "pt" ? "pt-BR" : LG;
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function plano(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
function texto(x) { return x ? x.textContent.replace(/\s+/g, " ").trim() : ""; }
function avisar(o) { try { window.GVApp.postMessage(JSON.stringify(o)); } catch (e) { /* fuera de la app */ } }
function guardado(k) { try { return JSON.parse(localStorage.getItem("gvapp_" + k) || "null"); } catch (e) { return null; } }
function guardar(k, v) { try { localStorage.setItem("gvapp_" + k, JSON.stringify(v)); } catch (e) { /* sin lugar */ } }
var I = {
  lupa: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  corazon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.4.5.4-.5a4.9 4.9 0 0 1 7 0 4.9 4.9 0 0 1 0 7z"/></svg>',
  sigue: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  cruz: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

// ---- Traer y guardar
function bajar(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }); }
function pagina(u) { return bajar(u).then(function (h) { return new DOMParser().parseFromString(h, "text/html"); }); }
function slugDe(h) { return (/\/paquetes\/([^\/#?]+)\//.exec(h || "") || [])[1] || ""; }
function leerLista(d) {
  var l = $$("article[data-kind]", d).map(function (a) {
    var e = $("h3 a", a), i = $("img", a), p = $("strong", a), m = p && p.parentNode, q = $(".absolute.inset-x-3", a);
    if (!e) return null;
    var u = m && texto(m.lastElementChild), ch = i && (/^(\S+) 480w/.exec(i.getAttribute("srcset") || "") || [])[1];
    return { s: slugDe(e.getAttribute("href")), t: texto(e), i: i ? ch || i.getAttribute("src") : "", p: texto(p), o: texto(m && $("s", m)), u: u && m.lastElementChild !== p ? u : "", k: a.getAttribute("data-kind"), m: texto($("p.text-sm", a)), d: (/-(\d+)%/.exec(texto(q)) || [])[1] || "", b: /★/.test(texto(q)) ? 1 : 0 };
  }).filter(function (x) { return x && x.s && x.s !== "categoria"; });
  var c = [], v = {};
  $$('main a[href*="/paquetes/categoria/"]', d).forEach(function (a) { var s = (/categoria\/([^\/?#]+)\/$/.exec(a.getAttribute("href")) || [])[1]; if (s && !v[s] && texto(a)) { v[s] = 1; c.push([s, texto(a)]); } });
  var w = $('a[href*="wa.me/"]', d);
  if (w) avisar({ t: "pagina", url: location.href, titulo: "", foto: "", wa: w.href.split("?")[0] });
  if (!l.length) throw new Error("sin paseos");
  return { t: Date.now(), l: l, c: c };
}
var MIN = 60000, HORA = 60 * MIN, pidiendo = {};
// Devuelve lo guardado enseguida (si hay) y, si está viejo, lo nuevo cuando llega. ver(dato, esNuevo); falla() solo si no hay nada.
function dato(k, vida, traer, ver, falla) {
  var g = guardado(k);
  if (g) ver(g, false);
  if (g && Date.now() - g.t < vida) return;
  if (!pidiendo[k]) { pidiendo[k] = traer().then(function (v) { v.t = Date.now(); guardar(k, v); return v; }); pidiendo[k].then(function () { delete pidiendo[k]; }, function () { delete pidiendo[k]; }); }
  pidiendo[k].then(function (v) { ver(v, true); }, function () { if (falla) falla(!!g); });
}
function catalogo(ver, falla) { dato("lista_" + LG, 10 * MIN, function () { return pagina(PRE + "/paquetes/").then(leerLista); }, ver, falla); }
// Qué paseos hay en una categoría, en el orden del panel.
function categoria(c, ver, falla) {
  dato("cat_" + c, 6 * HORA, function () { return pagina("/paquetes/categoria/" + c + "/").then(function (d) { var v = {}; return { l: $$('main a[href^="/paquetes/"]', d).map(function (a) { return slugDe(a.getAttribute("href")); }).filter(function (s) { return s && s !== "categoria" && !v[s] && (v[s] = 1); }) }; }); }, ver, falla);
}
// Destino de cada paseo: del catálogo público que ya usa Meta.
function destinos(ver) {
  dato("destinos", 24 * HORA, function () { return bajar("/meta-catalogo.csv").then(function (t) { var m = {}; t.split("\n").slice(1).forEach(function (x) { var f = x.split('","'); if (f[10]) m[f[0].replace(/^"/, "")] = f[10]; }); return { m: m }; }); }, ver);
}

// ---- Precios en la moneda elegida (la misma cuenta que assets/moneda.js de la web)
var FX = guardado("fx"), CUR = "BRL";
function moneda() {
  var p = localStorage.getItem("gv_cur"), on = FX && FX.on && FX.rates;
  CUR = !on ? "BRL" : p === "BRL" || p === "ARS" || p === "USD" ? p : LG === "pt" ? "BRL" : FX.cur || "BRL";
  window.__GVFX = on ? { cur: CUR, rates: FX.rates } : undefined;
}
function traerMoneda(listo) { if (FX && Date.now() - FX.t < 30 * MIN) return; fetch("/api/fx", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { j.t = Date.now(); var a = CUR; FX = j; guardar("fx", j); moneda(); if (a !== CUR) listo(); }).catch(function () {}); }
function numero(s) { var m = /\d[\d.,]*/.exec(s || ""); if (!m) return 0; return /,\d{1,2}$/.test(m[0]) ? Number(m[0].replace(/\./g, "").replace(",", ".")) : Number(m[0].replace(/[.,](?=\d{3})/g, "")); }
function plata(s) {
  if (!s) return "";
  if (CUR === "BRL" || !/^R\$/.test(s)) return /^\d/.test(s) ? "R$ " + s : s;
  return (CUR === "USD" ? "US$ " : "$ ") + Math.ceil(numero(s) * FX.rates[CUR]).toLocaleString("es-AR");
}
moneda();

// ---- Tarjetas
var TX = { desde: ["a partir de", "desde", "from"], guardar: ["Salvar nos favoritos", "Guardar en favoritos", "Save to favorites"] }, FAV = {};
function precio(x) { return x.p ? '<p class="precio">' + (x.o ? "<s>" + esc(plata(x.o)) + "</s>" : esc(T(TX.desde)) + " ") + "<b>" + esc(plata(x.p)) + "</b> " + esc(x.u) + "</p>" : ""; }
function corazon(x) { return '<button class="corazon" data-fav="' + esc(x.s) + '" aria-label="' + esc(T(TX.guardar) + ": " + x.t) + '" aria-pressed="' + !!FAV[x.s] + '">' + I.corazon + "</button>"; }
// Sin conexión y sin la foto guardada: queda el fondo celeste en lugar de un hueco blanco.
addEventListener("error", function (e) { var i = e.target; if (i && i.tagName === "IMG" && i.src.slice(0, 5) !== "data:") i.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="; }, true);
function img(x) { return '<img src="' + esc(x.i) + '" alt="" loading="lazy" decoding="async">'; }
function enlace(x) { return PRE + "/paquetes/" + esc(x.s) + "/"; }
function tarjeta(x) { return '<li class="paseo"><a href="' + enlace(x) + '"><div class="foto">' + img(x) + (x.d ? '<span class="oferta">-' + x.d + "%</span>" : "") + '</div><div class="dato"><h3>' + esc(x.t) + "</h3>" + precio(x) + "</div></a>" + corazon(x) + "</li>"; }
document.addEventListener("error", function (e) { if (e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);
document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-fav]"); if (!b) return;
  e.preventDefault(); var s = b.getAttribute("data-fav"), x = (guardado("lista_" + LG) || { l: [] }).l.filter(function (y) { return y.s === s; })[0]; if (!x) return;
  b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta");
  avisar({ t: "favorito", url: location.origin + PRE + "/paquetes/" + s + "/", titulo: x.t, foto: new URL(x.i, location.origin).href, precio: /^R\$|^\d/.test(x.p) ? numero(x.p) : 0 });
});
// La app manda qué está guardado cada vez que cambia o se vuelve a esta pantalla.
window.gvFavoritos = function (l) { FAV = {}; l.forEach(function (s) { FAV[s] = 1; }); $$("[data-fav]").forEach(function (b) { b.setAttribute("aria-pressed", !!FAV[b.getAttribute("data-fav")]); }); };
window.gvArriba = function (px) { document.documentElement.style.setProperty("--arriba", px + "px"); guardar("arriba", px); };
if (guardado("arriba")) window.gvArriba(guardado("arriba"));
var SIN_RED = T(["Sem conexão. Mostrando os últimos preços salvos.", "Sin conexión. Se muestran los últimos precios guardados.", "No connection. Showing the last saved prices."]);
function sinDatos(caja, otra) {
  caja.innerHTML = '<div class="nada"><h2>' + esc(T(["Sem conexão", "Sin conexión", "No connection"])) + "</h2><p>" + esc(T(["Confira o Wi-Fi ou os dados do celular.", "Revisá el wifi o los datos del celular.", "Check your Wi-Fi or mobile data."])) + "</p><button>" + esc(T(["Tentar de novo", "Probar de nuevo", "Try again"])) + "</button></div>";
  $("button", caja).onclick = otra;
}
