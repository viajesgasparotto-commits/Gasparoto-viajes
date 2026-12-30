// Ficha de un paseo dentro de la app: rearma la página de la web con diseño de app. No copia datos ni precios: los toma de la página
// ya cargada y usa sus mismos botones (fechas, opciones, galería, reserva y pago). Si algo no está como se espera, queda la página de la web.
(function () {
  "use strict";
  var m = /^(?:\/(es|en))?\/paquetes\/([^\/]+)\/$/.exec(location.pathname);
  if (window.top !== window || !m || m[2] === "categoria" || window.__gvFicha) return;
  window.__gvFicha = 1;
  var K = m[1] === "es" ? 1 : m[1] === "en" ? 2 : 0, raiz = document.documentElement, doc = document;
  function T(a) { return a[K]; }
  function send(o) { try { window.GVApp.postMessage(JSON.stringify(o)); } catch (e) { /* fuera de la app */ } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function tx(x) { return x ? x.textContent.replace(/\s+/g, " ").trim() : ""; }
  function crear(cls, html) { var d = doc.createElement("section"); d.className = cls; d.innerHTML = html || ""; return d; }
  var estilo = doc.createElement("style"); estilo.textContent = window.__gvFichaCss || "";
  function antes() { if (!doc.documentElement) return false; raiz = doc.documentElement; raiz.classList.add("fa"); (doc.head || raiz).appendChild(estilo); return true; }
  if (!antes()) new MutationObserver(function (x, o) { if (antes()) o.disconnect(); }).observe(doc, { childList: true });
  window.gvArriba = function (px) { raiz.style.setProperty("--arriba", px + "px"); try { localStorage.setItem("gvapp_arriba", px); } catch (e) { /* sin lugar */ } };

  function armar() {
    var pag = $("main .tw-page") || $(".tw-page"), art = $("article", pag), h1 = $("h1", art), pie0 = $("[data-gv-sticky]"), abrir0 = $('a[href="#pedir"]', pie0) || $("a:last-child", pie0);
    if (!art || !h1 || !abrir0) throw new Error("la página cambió");
    var fa = doc.createElement("div"); fa.id = "fa";
    function sumar(x) { if (x) fa.appendChild(x); return x; }

    // Fotos y videos: al tocar se abre el visor de la web
    var g = $$(".gvg-t", art), una = !g.length && $(".gvg-hero img, article img", art);
    if (g.length || una) {
      var fotos = crear("fa-fotos", "<ul></ul>" + (g.length > 1 ? "<span>1/" + g.length + "</span>" : "")), tira = $("ul", fotos);
      (g.length ? g : [una]).forEach(function (t, i) {
        var li = doc.createElement("li"), b = doc.createElement("button"), im = t.tagName === "IMG" ? t : $("img", t), v = $("video", t);
        b.type = "button"; b.setAttribute("aria-label", t.getAttribute("aria-label") || tx(h1));
        b.innerHTML = im ? '<img src="' + esc(im.getAttribute("src")) + '" srcset="' + esc(im.getAttribute("srcset") || "") + '" sizes="100vw" alt="' + esc(im.alt) + '"' + (i ? ' loading="lazy"' : "") + ' decoding="async">'
          : v ? '<video muted playsinline preload="metadata" src="' + esc(v.getAttribute("src")) + '"></video><i aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></i>' : "";
        b.onclick = function () { if (g.length) t.click(); }; li.appendChild(b); tira.appendChild(li);
      });
      if (g.length > 1) tira.addEventListener("scroll", function () { $("span", fotos).textContent = Math.min(g.length, Math.round(tira.scrollLeft / tira.clientWidth) + 1) + "/" + g.length; }, { passive: true });
      sumar(fotos);
    }

    // Nombre, opiniones y de qué se trata
    var nota = $(".gvg-l", art), lead = $(".gvh-e", art), cab = crear("fa-b", "<h1>" + esc(tx(h1)) + "</h1>");
    if (nota) cab.insertAdjacentHTML("beforeend", '<p class="fa-nota"><i aria-hidden="true">★</i><b>' + esc(tx($("b", nota))) + "</b><span>" + esc(tx($("span:last-child", nota)).replace(/^·\s*/, "")) + "</span></p>");
    if (lead) cab.insertAdjacentHTML("beforeend", '<p class="fa-lead">' + esc(tx(lead)) + "</p>");
    var mejor = $(".gvben .is-hi", art);
    if (mejor) cab.insertAdjacentHTML("beforeend", '<p class="fa-mejor"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/></svg><span><b>' + esc(tx($("b", mejor))) + "</b><small>" + esc(tx($("small", mejor))) + "</small></span></p>");
    sumar(cab);

    // Días con lugar: el mismo bloque de la web, con sus botones
    var dias = $("[data-qdays]", art) || $("[data-qdays]"); // las fechas se dibujan cuando responde la disponibilidad: ahí ya va a pedir siete
    if (dias) { dias.setAttribute("data-qdays", "7"); var bd = sumar(crear("fa-b")); bd.appendChild(dias); var ver = function () { bd.hidden = dias.hidden; }; new MutationObserver(ver).observe(dias, { attributes: true, attributeFilter: ["hidden"] }); ver(); }

    // Opciones: elegir una la deja marcada y abre la reserva
    var ops = $$(".gvo-table > li", art), pack = $(".gvs-pk"), op = null;
    if (ops.length) {
      op = crear("fa-b", "<h2>" + T(["Escolha a sua opção", "Elegí tu opción", "Choose your option"]) + '</h2><ul class="fa-op"></ul>');
      ops.forEach(function (o) {
        var ir = $("[data-pick-option]", o), pr = $(".gvo-tp", o), li = doc.createElement("li"), n = $(".gvo-tn > span", o);
        li.innerHTML = '<button type="button"><h3>' + esc(tx($(".gvo-tn b", o))) + "</h3>" + (n ? "<p>" + esc(tx(n)) + "</p>" : "") + "<div><span>" + ($("s", pr) ? "<s>" + esc(tx($("s", pr))) + "</s>" : "") + "<b>" + esc(tx($("b", pr))) + "</b> " + esc(tx($("small", pr))) + "</span>" + (ir ? "<em>" + esc(tx(ir)) + "</em>" : "") + "</div></button>";
        if (ir) $("button", li).onclick = function () { ir.click(); };
        $("ul", op).appendChild(li);
      });
    }
    if (pack) { op = op || crear("fa-b"); op.insertAdjacentHTML("beforeend", '<a class="fa-pack" href="' + esc(pack.getAttribute("href")) + '" data-rec="' + esc(pack.getAttribute("data-rec") || "") + '"><div><span>' + esc(tx($("span", pack))) + "</span><b>" + esc(tx($("b", pack))) + "</b><small>" + esc(tx($("small", pack)).split(/\s*·\s*/).slice(1).join(", ") || tx($("small", pack))) + '</small></div><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a>'); }
    sumar(op);

    // El resto, en el orden que pide la decisión: qué incluye, datos, horarios, descripción y lo que tenga de propio cada paseo
    var S = { incluye: [], datos: [], horas: [], otros: [], texto: [], faq: [], pol: [] };
    $$("section", art).filter(function (s) { return !s.parentNode.closest("section"); }).forEach(function (s) {
      if ($(".gvo-table", s) || (pack && $("article[data-kind]", s))) return; // las opciones y el paquete ya están arriba
      var k = $("dl.gvf-l", s) ? "datos" : s.id === "politicas" ? "pol" : $("[data-more]", s) ? "texto" : $("details", s) ? "faq" : $("ul time", s) ? "horas" : $("ul li svg", s) && $(".border-t-2", s) ? "incluye" : "otros";
      S[k].push(s);
    });
    S.incluye.forEach(function (s) {
      var b = crear("fa-b", "<h2>" + esc(tx($("h2", s))) + "</h2>");
      $$("ul", s).forEach(function (u) { var no = !!$(".text-mute", u); b.insertAdjacentHTML("beforeend", '<ul class="fa-si' + (no ? " no" : "") + '"></ul>'); $$("li", u).forEach(function (l) { b.lastElementChild.appendChild(l); }); if (no) b.lastElementChild.setAttribute("aria-label", tx($$("h2", s)[1])); });
      sumar(b);
    });
    S.datos.forEach(function (s) {
      var b = crear("fa-b", "<h2>" + T(["Sobre o passeio", "Sobre el paseo", "At a glance"]) + '</h2><dl class="fa-datos"></dl>');
      $$(".gvf-i", s).forEach(function (i) { var t = tx($("dt", i)), d = tx($("dd", i)); if (d) $("dl", b).insertAdjacentHTML("beforeend", "<div" + (d.length > 42 ? ' class="largo"' : "") + "><dt>" + esc(t) + "</dt><dd>" + esc(d) + "</dd></div>"); });
      sumar(b);
    });
    S.horas.forEach(function (s) { sumar(crear("fa-b", "<h2>" + esc(tx($("h2", s))) + '</h2><ul class="fa-horas">' + $$("li", s).map(function (l) { return "<li><time>" + esc(tx($("time", l))) + "</time><span>" + esc($$("span", l).map(tx).filter(Boolean).join(" ")) + "</span></li>"; }).join("") + "</ul>")); });
    S.otros.forEach(function (s) { var b = crear("fa-b fa-suelta"); s.removeAttribute("data-fx"); s.style.cssText = "opacity:1;transform:none"; b.appendChild(s); sumar(b); });
    S.texto.forEach(function (s) {
      var b = crear("fa-b", "<h2>" + esc(tx($("h2", s))) + '</h2><div class="fa-txt"></div>'), t = $(".fa-txt", b), o = $("[data-more]", s); while (o.firstChild) t.appendChild(o.firstChild);
      sumar(b);
      if (tx(t).length > 420) {
        t.classList.add("corto"); var bt = doc.createElement("button"); bt.type = "button"; bt.className = "fa-mas"; bt.textContent = o.getAttribute("data-more-l") || T(["Ler mais", "Leer más", "Read more"]); bt.setAttribute("aria-expanded", "false");
        bt.onclick = function () { var c = t.classList.toggle("corto"); bt.textContent = o.getAttribute(c ? "data-more-l" : "data-less-l") || ""; bt.setAttribute("aria-expanded", String(!c)); if (c) b.scrollIntoView({ block: "start" }); }; b.appendChild(bt);
      }
    });
    if (S.pol.length || S.faq.length) {
      var q = crear("fa-b", "<h2>" + T(["Bom saber antes de reservar", "Bueno saber antes de reservar", "Good to know before booking"]) + "</h2>");
      S.pol.forEach(function (s) { q.id = "politicas"; s.removeAttribute("id"); $$("dl > div", s).forEach(function (d) { var x = doc.createElement("details"), y = doc.createElement("div"); x.innerHTML = "<summary>" + esc(tx($("dt", d))) + "</summary>"; $$("dd", d).forEach(function (z) { while (z.firstChild) y.appendChild(z.firstChild); }); x.appendChild(y); q.appendChild(x); }); });
      S.faq.forEach(function (s) { $$("details", s).forEach(function (d) { var x = doc.createElement("details"), y = doc.createElement("div"); x.innerHTML = "<summary>" + esc(tx($("summary", d))) + "</summary>"; $$(":scope > :not(summary)", d).forEach(function (z) { z.removeAttribute("class"); y.appendChild(z); }); x.appendChild(y); q.appendChild(x); }); });
      sumar(q);
    }
    var wa = $("a[data-gv-bar]", pie0) || $('a[href*="wa.me/"]');
    if (wa) sumar(crear("fa-b", '<div class="fa-ayuda"><div><b>' + T(["Ficou em dúvida?", "¿Tenés dudas?", "Not sure yet?"]) + "</b><span>" + T(["A gente ajuda a escolher.", "Te ayudamos a elegir.", "We can help you choose."]) + '</span></div><a data-gv-wa="' + esc(tx(h1)) + '" href="' + esc(wa.getAttribute("href")) + '" target="_blank" rel="noopener">WhatsApp</a></div>'));
    var rel = $$("article[data-rec]").filter(function (a) { return !art.contains(a); });
    if (rel.length) sumar(crear("fa-b fa-otras", "<h2>" + T(["Combina com este passeio", "Va bien con este paseo", "Goes well with this tour"]) + "</h2><ul>" + rel.map(function (a) {
      var e = $("h3 a", a), i = $("img", a), pr = $("strong", a), s = pr && $("s", pr.parentNode), u = pr && pr.parentNode.lastElementChild, c = i && (/^(\S+) 480w/.exec(i.getAttribute("srcset") || "") || [])[1];
      return e ? '<li data-rec="' + esc(a.getAttribute("data-rec")) + '"><a href="' + esc(e.getAttribute("href")) + '">' + (i ? '<img loading="lazy" alt="" src="' + esc(c || i.getAttribute("src")) + '">' : "") + "<h3>" + esc(tx(e)) + "</h3>" + (pr ? "<p>" + (s ? "<s>" + esc(tx(s)) + "</s> " : "") + "<b>" + esc(tx(pr)) + "</b> " + (u !== pr ? esc(tx(u)) : "") + "</p>" : "") + "</a></li>" : "";
    }).join("") + "</ul>"));

    // Precio y reservar, siempre a la vista
    var sm = $("small", pie0), st = $("strong", pie0), pie = doc.createElement("div"); pie.className = "fa-pie";
    pie.innerHTML = "<div>" + (sm ? esc(tx(sm)) : "") + "<b>" + esc(tx(st)) + '</b></div><button type="button">' + esc(tx(abrir0)) + "</button>";
    $("button", pie).onclick = function () { abrir0.click(); };
    fa.appendChild(pie);

    pag.parentNode.insertBefore(fa, pag); raiz.classList.add("fa-lista");
  }
  function listo() {
    try { var a = Number(localStorage.getItem("gvapp_arriba")); if (a > 0) window.gvArriba(a); } catch (e) { /* sin lugar */ }
    try { armar(); } catch (e) { var x = doc.getElementById("fa"); if (x) x.remove(); raiz.classList.remove("fa", "fa-lista"); send({ t: "ficha", v: false }); return; }
    send({ t: "ficha", v: true });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", listo); else listo();
})();
