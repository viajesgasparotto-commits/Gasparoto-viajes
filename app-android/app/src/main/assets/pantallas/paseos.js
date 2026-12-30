"use strict";
var X = {
  h: ["Passeios", "Paseos", "Tours"], q: ["Buscar passeios", "Buscar paseos", "Search tours"], x: ["Limpar busca", "Borrar búsqueda", "Clear search"], todo: ["Tudo", "Todo", "All"], packs: ["Pacotes", "Paquetes", "Packages"],
  o: ["Ordenar", "Ordenar", "Sort"], orden: [["rel", ["Mais procurados", "Más buscados", "Most popular"]], ["men", ["Menor preço", "Menor precio", "Lowest price"]], ["may", ["Maior preço", "Mayor precio", "Highest price"]], ["des", ["Maior desconto", "Mayor descuento", "Biggest discount"]]],
  n: [["passeio", "passeios"], ["paseo", "paseos"], ["tour", "tours"]], nada: ["Nenhum passeio com essa busca", "Ningún paseo con esa búsqueda", "No tours match your search"], nadaTx: ["Tente outra palavra ou veja todos.", "Probá con otra palabra o mirá todos.", "Try another word or see them all."], ver: ["Ver todos", "Ver todos", "See all"],
  fijas: [["show-de-tango", ["Tango", "Tango", "Tango"]], ["city-tour", ["City tour", "City tour", "City tour"]], ["paseos", ["Perto da cidade", "Cerca de la ciudad", "Near the city"]]]
};
var D = null, SEL = null, S = { c: "", q: "", o: "rel" };
$("#h").textContent = T(X.h); $("#lu").innerHTML = I.lupa; $("#q").placeholder = T(X.q); $("#q").setAttribute("aria-label", T(X.q)); $("#x").innerHTML = I.cruz; $("#x").setAttribute("aria-label", T(X.x));
$("#o").setAttribute("aria-label", T(X.o)); $("#o").innerHTML = X.orden.map(function (o) { return '<option value="' + o[0] + '">' + esc(T(o[1])) + "</option>"; }).join("");
function chips() {
  if (!D) return;
  var f = X.fijas.map(function (x) { return [x[0], T(x[1])]; }), l = [["", T(X.todo)]].concat(f, [["k:paquete", T(X.packs)]], D.c.filter(function (c) { return c[0] !== "buenos-aires" && !f.some(function (y) { return y[0] === c[0]; }); }));
  if (S.c && !l.some(function (x) { return x[0] === S.c; })) l.splice(1, 0, [S.c, (D.c.filter(function (c) { return c[0] === S.c; })[0] || [0, S.c.replace(/-/g, " ")])[1]]);
  $("#c").innerHTML = l.map(function (x) { return '<button data-c="' + esc(x[0]) + '" aria-pressed="' + (x[0] === S.c) + '">' + esc(x[1]) + "</button>"; }).join("");
  var a = $("[aria-pressed=true]", $("#c")); if (a) $("#c").scrollLeft = Math.max(0, a.offsetLeft - 60);
}
function lista() {
  if (!D) return;
  var l = D.l, q = plano(S.q).split(/\s+/).filter(Boolean);
  if (S.c === "k:paquete") l = l.filter(function (x) { return x.k === "paquete"; });
  else if (S.c && SEL) { var m = {}; l.forEach(function (x) { m[x.s] = x; }); l = SEL.map(function (s) { return m[s]; }).filter(Boolean); }
  if (q.length) l = l.filter(function (x) { var t = plano(x.t + " " + x.s.replace(/-/g, " ")); return q.every(function (w) { return t.indexOf(w) >= 0; }); });
  if (S.o !== "rel") l = l.slice().sort(function (a, b) { var x = numero(a.p) || (S.o === "men" ? 1e9 : 0), y = numero(b.p) || (S.o === "men" ? 1e9 : 0); return S.o === "men" ? x - y : S.o === "may" ? y - x : (b.d || 0) - (a.d || 0); });
  $("#n").textContent = l.length + " " + T(X.n)[l.length === 1 ? 0 : 1];
  $("#l").innerHTML = l.length ? l.map(function (x) { return '<li><a href="' + enlace(x) + '"><div class="foto">' + img(x) + (x.d ? '<span class="oferta">-' + x.d + "%</span>" : "") + '</div><div class="dato"><h3>' + esc(x.t) + "</h3>" + (x.m ? '<p class="meta">' + esc(x.m) + "</p>" : "") + precio(x) + "</div></a>" + corazon(x) + "</li>"; }).join("")
    : '<li class="nada"><h2>' + esc(T(X.nada)) + "</h2><p>" + esc(T(X.nadaTx)) + '</p><button id="tv">' + esc(T(X.ver)) + "</button></li>";
  if ($("#tv")) $("#tv").onclick = function () { $("#q").value = S.q = ""; $("#x").hidden = true; elegir(""); };
}
function elegir(c) {
  S.c = c; SEL = null; chips(); scrollTo(0, 0);
  if (!c || c === "k:paquete") return lista();
  var g = guardado("cat_" + c); if (!g) $("#l").innerHTML = '<li class="espera" style="height:122px;margin-top:14px"></li>'.repeat(4);
  categoria(c, function (d) { if (S.c === c) { SEL = d.l; lista(); } }, function (hay) { if (!hay && S.c === c) sinDatos($("#l"), function () { elegir(c); }); });
}
$("#c").onclick = function (e) { var b = e.target.closest("[data-c]"); if (b) elegir(b.getAttribute("data-c")); };
$("#q").oninput = function () { S.q = this.value; $("#x").hidden = !S.q; lista(); };
$("#q").onkeydown = function (e) { if (e.key === "Enter") this.blur(); };
$("#x").onclick = function () { $("#q").value = S.q = ""; this.hidden = true; lista(); $("#q").focus(); };
$("#o").onchange = function () { S.o = this.value; lista(); scrollTo(0, 0); };
function cargar() {
  moneda(); if (!D) $("#l").innerHTML = '<li class="espera" style="height:122px;margin-top:14px"></li>'.repeat(5);
  catalogo(function (d) { var primera = !D; D = d; if (primera) elegir(S.c); else lista(); }, function (hay) { if (!hay && !D) sinDatos($("#l"), cargar); });
  traerMoneda(lista);
}
// Desde la app: "#c=show-de-tango", "#c=k:paquete" o vacío para ver todo.
function desdeHash() { var c = decodeURIComponent((/[#&]c=([^&]*)/.exec(location.hash) || [0, ""])[1]); if (D) { if (c !== S.c) elegir(c); } else S.c = c; }
window.addEventListener("hashchange", desdeHash); window.gvMostrar = function () { cargar(); };
window.gvBuscar = function () { scrollTo(0, 0); $("#q").focus(); };
desdeHash(); cargar();
