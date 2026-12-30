"use strict";
var X = {
  h: ["O que você quer viver em Buenos Aires?", "¿Qué querés vivir en Buenos Aires?", "What do you want to do in Buenos Aires?"], b: ["Buscar tango, Tigre, Colonia", "Buscar tango, Tigre, Colonia", "Search tango, Tigre, Colonia"],
  temas: [["show-de-tango", ["Tango", "Tango", "Tango"]], ["city-tour", ["City tour", "City tour", "City tour"]], ["paseos", ["Passeios", "Paseos", "Day trips"]], ["colonia-del-sacramento", ["Colonia", "Colonia", "Colonia"]], ["bariloche", ["Bariloche"]], ["puerto-iguazu", ["Iguazú"]], ["rio-de-janeiro", ["Rio"]], ["mendoza", ["Mendoza"]]],
  vistos: ["Vistos há pouco", "Vistos hace poco", "Recently viewed"], mas: ["Os mais procurados", "Los más buscados", "Most popular"], noche: ["Noite de tango", "Noche de tango", "A night of tango"], cerca: ["Um dia fora da cidade", "Un día fuera de la ciudad", "A day out of town"],
  packs: ["Pacotes que saem por menos", "Paquetes que salen menos", "Packages that cost less"], otros: ["Siga viagem", "Seguí viaje", "Travel further"], todo: ["Ver todos", "Ver todos", "See all"],
  n: [["passeio", "passeios"], ["paseo", "paseos"], ["tour", "tours"]], resenas: ["avaliações no Google", "opiniones en Google", "Google reviews"],
  ayuda: ["Ficou em dúvida?", "¿Tenés dudas?", "Not sure yet?"], ayudaTx: ["A gente ajuda a escolher.", "Te ayudamos a elegir.", "We can help you choose."]
};
$("#h").textContent = T(X.h); $("#b").innerHTML = I.lupa + "<span>" + esc(T(X.b)) + "</span>"; $("#b").onclick = function () { avisar({ t: "buscar" }); };
var D = null, CAT = {}, DEST = null, REP = null, avisoRed = false, pintado = "";
function porSlug(l) { var m = {}; D.l.forEach(function (x) { m[x.s] = x; }); return l.map(function (s) { return m[s]; }).filter(Boolean); }
function bloque(t, l, cls, ver) { return l.length ? '<section class="' + (cls || "") + '"><div class="titulo"><h2>' + esc(t) + "</h2>" + (ver ? '<a href="' + PRE + "/paquetes/" + ver + '">' + esc(T(X.todo)) + "</a>" : "") + '</div><ul class="fila paseos">' + l.map(tarjeta).join("") + "</ul></section>" : ""; }
function deDestino(slug) { // los paseos de un destino, por el nombre que muestra la web
  var n = (D.c.filter(function (c) { return c[0] === slug; })[0] || [])[1]; if (!n || !DEST) return [];
  return D.l.filter(function (x) { return plano(DEST.m[x.s]) === plano(n); });
}
function pintar() {
  if (!D) return;
  var h = "", usados = {}, sin = function (l) { return l.filter(function (x) { return !usados[x.s] && (usados[x.s] = 1); }); };
  if (avisoRed) h += '<p class="viejo" role="status">' + esc(SIN_RED) + "</p>";
  var temas = X.temas.map(function (t) { var l = CAT[t[0]] ? porSlug(CAT[t[0]].l) : deDestino(t[0]); return l[0] && [t, l[0]]; }).filter(Boolean);
  if (temas.length) h += '<nav class="fila temas">' + temas.map(function (t) { return '<a href="' + PRE + "/paquetes/categoria/" + t[0][0] + '/">' + img(t[1]) + esc(t[0][1][K] || t[0][1][0]) + "</a>"; }).join("") + "</nav>";
  var vis = porSlug((guardado("vistos") || []).slice(0, 8));
  if (vis.length) h += '<section><div class="titulo"><h2>' + esc(T(X.vistos)) + '</h2></div><ul class="fila vistos">' + vis.map(function (x) { return '<li><a href="' + enlace(x) + '">' + img(x) + "<div><h3>" + esc(x.t) + "</h3>" + precio(x) + "</div></a></li>"; }).join("") + "</ul></section>";
  h += bloque(T(X.mas), sin(D.l.filter(function (x) { return x.k !== "paquete"; }).slice(0, 8)), "", "");
  if (CAT["show-de-tango"]) h += bloque(T(X.noche), porSlug(CAT["show-de-tango"].l).slice(0, 8), "noche", "categoria/show-de-tango/");
  if (CAT.paseos) h += bloque(T(X.cerca), sin(porSlug(CAT.paseos.l).concat(CAT["colonia-del-sacramento"] ? porSlug(CAT["colonia-del-sacramento"].l) : deDestino("colonia-del-sacramento"))).slice(0, 10), "", "categoria/paseos/");
  h += bloque(T(X.packs), D.l.filter(function (x) { return x.k === "paquete" && x.d; }).slice(0, 8), "", "?tipo=paquete");
  var ds = D.c.filter(function (c) { return !/^(buenos-aires|colonia-del-sacramento)$/.test(c[0]); }).map(function (c) { return [c, deDestino(c[0])]; }).filter(function (d) { return d[1].length; });
  if (ds.length) h += '<section><div class="titulo"><h2>' + esc(T(X.otros)) + '</h2></div><ul class="destinos">' + ds.map(function (d) {
    var min = d[1].slice().sort(function (a, b) { return numero(a.p) - numero(b.p); }).filter(function (x) { return numero(x.p); })[0], n = d[1].length;
    return '<li><a href="' + PRE + "/paquetes/categoria/" + d[0][0] + '/">' + img(d[1][0]) + "<div><h3>" + esc(d[0][1]) + "</h3><p>" + n + " " + T(X.n)[n === 1 ? 0 : 1] + (min ? ", " + esc(T(TX.desde)) + " " + esc(plata(min.p)) : "") + "</p></div>" + I.sigue + "</a></li>";
  }).join("") + "</ul></section>";
  h += '<section style="margin-bottom:28px">' + (REP && REP.r ? '<div class="resena"><b>' + esc(REP.r) + '</b><div><span aria-hidden="true">★★★★★</span><p>' + esc(REP.n + " " + T(X.resenas)) + "</p></div></div>" : "") +
    '<div class="ayuda"><div><h3>' + esc(T(X.ayuda)) + "</h3><p>" + esc(T(X.ayudaTx)) + '</p></div><button class="verde" id="wa">WhatsApp</button></div></section>';
  if (h === pintado) return; pintado = h;
  // Se conserva dónde estaba cada carrusel al actualizar los precios.
  var pos = $$(".fila").map(function (f) { return f.scrollLeft; }); $("#m").innerHTML = h; $$(".fila").forEach(function (f, i) { if (pos[i]) f.scrollLeft = pos[i]; });
  $("#wa").onclick = function () { avisar({ t: "whatsapp" }); };
}
var turno = 0; function luego() { clearTimeout(turno); turno = setTimeout(pintar, 30); } // junta los datos que llegan juntos
function cargar() {
  moneda();
  if (!D) $("#m").innerHTML = '<div class="fila temas">' + '<div class="espera" style="width:84px;height:84px"></div>'.repeat(5) + '</div><section><div class="espera" style="width:200px;height:24px;margin:0 16px 14px"></div><div class="fila paseos">' + '<div class="espera" style="width:min(64vw,256px);height:250px"></div>'.repeat(3) + "</div></section>";
  catalogo(function (d, n) { D = d; if (n) avisoRed = false; luego(); }, function (hay) { if (hay) { avisoRed = true; luego(); } else if (!D) sinDatos($("#m"), cargar); });
  ["show-de-tango", "city-tour", "paseos"].forEach(function (c) { categoria(c, function (d) { CAT[c] = d; luego(); }); });
  destinos(function (d) { DEST = d; luego(); }); traerMoneda(luego);
  dato("opiniones", 24 * HORA, function () { return pagina("/").then(function (d) { var m = /(\d,\d)\s*·\s*(\d+)/.exec(texto($("[data-hero]", d))) || [], w = $('a[href*="writereview"]', d); return { r: m[1] || "", n: m[2] || "", w: w ? w.href : "" }; }); }, function (d) { REP = d; if (d.w) avisar({ t: "resena", url: d.w }); luego(); });
}
addEventListener("scroll", function () { document.body.classList.toggle("fijo", scrollY > 168); }, { passive: true });
window.gvMostrar = function () { cargar(); };
cargar();
