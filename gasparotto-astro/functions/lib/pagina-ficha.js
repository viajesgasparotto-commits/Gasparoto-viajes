// Página de un paquete o servicio: cabecera, tarjeta de reserva, formulario (pasos, pago y confirmación) y contenido.
// El comportamiento vive en public/assets/conv.js (formulario y pago) y public/assets/ficha.js (ventana, fechas rápidas y tarjeta).
import { asset } from "./assets.js";
import { videoBlock, esc, labels, CARD_GRID, waLink, pkgCard, priceHtml, discountPct, WA_ICON, bundleSection, kindText, unitLabel } from "./html.js";
import { catPath } from "./categories.js";
import { parsePrice, priceCurrency, siteUrl, absUrl, sanitizeHtml, ldScript, packageLd, packageSeo, tituloConPrecio } from "./seo.js";
import { flatUpTo, fichaHtml, kindOf, partsOf, timesOf, galleryOf, isVideoUrl, optionsOf, optionTimes, cheapestOption, policiesOf, qtyTable, parseMeta, priceCents } from "./ficha.js";
import { bookingConfig, holdMinutes, kidsPolicy, kidsScope, kidsTiersFor } from "./booking.js";
import { bundleKidTable, bundlePolicies, curOf, fmtMoney, kidsText, servicePolicies, spanOf, winOf } from "./bundle.js";
import { pixEnabled } from "./pix.js";
import { renderPage } from "./render.js";
import { pick } from "./i18n.js";

// Traducción de los ítems rápidos de "Qué incluye" del panel (admin.js · DET).
const INCL_PT = { "traslado incluido": "Traslado incluído", "desayuno": "Café da manhã", "almuerzo": "Almoço", "cena": "Jantar", "open bar": "Open bar", "guía en portugués": "Guia em português", "guía en español": "Guia em espanhol", "entradas incluidas": "Ingressos incluídos", "impuestos incluidos": "Impostos incluídos" };
const INCL_EN = { "traslado incluido": "Hotel transfer included", "desayuno": "Breakfast", "almuerzo": "Lunch", "cena": "Dinner", "open bar": "Open bar", "guía en portugués": "Portuguese-speaking guide", "guía en español": "Spanish-speaking guide", "entradas incluidas": "Tickets included", "impuestos incluidos": "Taxes included" };

export function packagePage(env, shellHtml, p, related = [], c = null, _blogPkgs = [], _catMap = null, extra = { parts: [], inBundles: [] }) {
  const L = labels(shellHtml);
  const cat = c ? { label: c.label, listing: catPath("packages", c) } : null;
  const canonical = `${siteUrl(env)}/paquetes/${p.slug}/`;
  const image = absUrl(env, p.image);
  // Imágenes para compartir (WhatsApp, Facebook, etc.): la portada y las fotos de la galería, sin videos; hasta 4.
  const shareImgs = [...new Set([image, ...galleryOf(p).filter((g) => !isVideoUrl(g.src)).map((g) => absUrl(env, g.src))].filter(Boolean))].slice(0, 4);
  const pct = discountPct(p.price_old, p.price);
  // Los botones rápidos del panel ("Traslado incluido", "Cena"…) se guardan en español: en la web se muestran en el idioma de la página.
  const INCL = /^pt/i.test(L.lang) ? INCL_PT : L.lang === "en" ? INCL_EN : null;
  const details = (p.details || "").split("\n").map((x) => x.trim()).filter(Boolean).map((x) => (INCL && INCL[x.toLowerCase()]) || x);
  // Paquete que combina servicios: las políticas que el paquete no tenga escritas se arman solas con las de cada servicio.
  // Servicio suelto: la de menores sale sola de la tabla de precios de niños si no la escribieron.
  const bPols = extra.items && extra.items.length ? bundlePolicies(p, extra.items, L) : servicePolicies(p, L);
  const F = fichaHtml(p, details, L, bPols);
  const waFor = (x) => waLink(env, x.title, L.waTitle), K = kindText(L.lang);
  // SEO de la ficha: título y descripción propios; si la agencia no los escribió, se arman con el nombre, la categoría, el tipo y el precio.
  const SEO = packageSeo(p, { kindLabel: K[kindOf(p)] || "", catLabel: cat ? cat.label : "", priceTxt: p.price ? String(p.price).trim() : "", lang: L.lang });
  const desc = SEO.desc;
  const bItems = extra.items || [], bMeta = parseMeta(p.meta), bAuto = !!(extra.quote && extra.quote.ok && bMeta.auto === 1 && !optionsOf(p).length);
  const bundle = bundleSection(p, extra.parts, L, waFor, { items: bItems, quote: bAuto ? extra.quote : null });
  const inB = extra.inBundles.length
    ? `<section data-fx="up" class="mt-16"><h2 class="m-0 font-display text-h3 font-semibold text-ink">${esc(K.inH)}</h2><p class="m-0 mb-6 mt-2 max-w-2xl text-mute">${esc(K.inP)}</p><div class="${CARD_GRID}">${extra.inBundles.map((x, i) => pkgCard(x, waFor(x), L, i)).join("")}</div></section>`
    : "";

  // Formulario de reserva en 2 pasos: 1) Tu viaje (fecha + personas + resumen) y 2) Tus datos (nombre, teléfono, comentarios). conv.js abre wa.me con los datos y guarda la consulta en el panel.
  // Contrato con conv.js (no renombrar): form[data-gv-lead] con data-package y data-slug; [data-fields] (el formulario) y [data-sent] (la confirmación, empieza hidden);
  // campos date, pax, name, message (opcional), el honeypot "website" y phone (SOLO si no hay WHATSAPP_NUMBER o el paquete tiene reserva por fecha);
  // en reserva por fecha, [data-booking] (referencia + cuenta regresiva [data-hold] + [data-hold-note]) y [data-release] (liberar la retención) van dentro de [data-sent];
  // pasos: paneles [data-step="1|2"] (el 2 empieza hidden), indicador [data-steps] > [data-stepi], botones [data-next-step] / [data-back-step] / [data-edit-step], resumen [data-recap] con [data-rc="date|pax|total"];
  // botones [data-pax="-1|1"] (stepper de personas), [data-again]; enlace [data-wa-again]; errores [data-err="name|phone"]; estado .gv-lead-msg.
  // El teléfono del visitante NO se pide: le llega a la agencia con el mensaje de WhatsApp. Estilos: .tw-lead en src/styles/tw.css. Animaciones: src/scripts/fx.ts.
  // Con reserva por fecha (bk.enabled) el teléfono SÍ se pide: la reserva queda guardada en el panel y la agencia necesita cómo contactar al cliente.
  const bk = bookingConfig(p);
  const needPhone = bk.enabled || !String(env.WHATSAPP_NUMBER || "").replace(/\D/g, "");
  // Opciones con precio (ej. Solo show · Jantar show · Platea VIP): el cliente elige una en el paso 1 y el total usa su precio.
  // Todas comparten fecha, horario y cupo. Por defecto queda elegida la más barata (la del "a partir de").
  const opts = optionsOf(p), best = cheapestOption(opts);
  const unitNum = best ? best.cents / 100 : Number(parsePrice(p.price)), unitC = Number.isFinite(unitNum) && unitNum > 0 ? Math.round(unitNum * 100) : 0; // precio por persona en centavos (mismo cálculo que createBooking)
  const payPix = bk.pay === "pix" && pixEnabled(env); // el paquete cobra online y el servidor tiene el cobro Pix configurado (Woovi o Mercado Pago)
  const payMp = bk.pay === "pix" && !!(extra && extra.mpOn); // además, en español: Mercado Pago Argentina (pesos)
  const mpBtn = bk.pay === "pix" && !!(extra && (extra.mpOn || extra.mpBtn)); // botón de Mercado Pago (oculto hasta que la reserva lo habilite)
  const BT = pick(L.lang,
    { send: "Reservar minha vaga", legal: payPix ? "Sua vaga fica reservada por alguns minutos. Nenhuma cobrança neste passo: depois você paga com Pix ou confirma pelo WhatsApp." : "Sua vaga fica reservada por alguns minutos enquanto você confirma. Nenhuma cobrança neste passo." },
    { send: "Reservar mi lugar", legal: payMp ? `Tu lugar queda retenido unos minutos. En este paso no se cobra nada: después pagás con Mercado Pago${payPix ? " o Pix" : ""}, o confirmás por WhatsApp.` : payPix ? "Tu lugar queda retenido unos minutos. En este paso no se cobra nada: después podés pagar con Pix o confirmar por WhatsApp." : "Tu lugar queda retenido unos minutos mientras confirmás. En este paso no se cobra nada." },
    { send: "Hold my spot", legal: payPix ? "Your spot is held for a few minutes. Nothing is charged at this step: then you can pay with Pix or confirm on WhatsApp." : "Your spot is held for a few minutes while you confirm. Nothing is charged at this step." });
  // Reserva con fecha: el botón no abre WhatsApp (crea la reserva con retención), así que lleva ícono de calendario y color primario.
  const BOOK_ICON = '<svg class="size-5 shrink-0" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  // Ventana de pago Pix: los textos los pone conv.js (cambian según el estado y el dispositivo); acá solo las etiquetas fijas.
  const PXT = pick(L.lang, { close: "Fechar", dialog: "Pagamento com Pix" }, { close: "Cerrar", dialog: "Pago con Pix" }, { close: "Close", dialog: "Pix payment" });
  const ST = pick(L.lang,
    { aria: "Etapas da reserva", s1: "Sua viagem", s2: "Seus dados", h1: "Data e pessoas", h2: "Dados de contato", next: "Continuar", back: "Voltar", change: "Alterar", rcDate: "Data", rcPax: "Pessoas", rcTotal: "Total" },
    { aria: "Pasos de la reserva", s1: "Tu viaje", s2: "Tus datos", h1: "Fecha y personas", h2: "Datos de contacto", next: "Continuar", back: "Volver", change: "Cambiar", rcDate: "Fecha", rcPax: "Personas", rcTotal: "Total" },
    { aria: "Booking steps", s1: "Your trip", s2: "Your details", h1: "Date and people", h2: "Contact details", next: "Continue", back: "Back", change: "Change", rcDate: "Date", rcPax: "People", rcTotal: "Total" });
  const NEXT_ICON = '<svg class="size-5 shrink-0" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const BACK_ICON = '<svg class="size-4 shrink-0" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  const stepH = "m-0 font-display text-lg font-semibold leading-tight text-ink";
  const rcRow = (k, lbl, hide) => `<div${hide ? ' data-rc-row="' + k + '" hidden' : ""} class="flex items-baseline justify-between gap-4"><dt class="text-mute">${esc(lbl)}</dt><dd data-rc="${k}" class="m-0 text-right font-semibold text-ink"></dd></div>`;
  const field = "tw-field";
  const label = "tw-label-f";
  const err = "m-0 mt-1.5 text-sm font-semibold text-bad";
  const stepBtn = "tw-step";
  const phoneField = needPhone
    ? `<div><label for="gv-phone" class="${label}">${esc(L.fPhone)}</label><input id="gv-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="40" placeholder="${pick(L.lang, "+55 11 9…", "+54 9 11 …", "+1 555 …")}" class="${field}"><p data-err="phone" id="gv-phone-err" class="${err}" hidden></p></div>`
    : "";
  // Reserva por fecha (se activa por paquete en el panel > Disponibilidad): calendario con los días abiertos y personas dentro del mínimo/máximo.
  // Si está apagada, queda el campo de fecha de siempre. conv.js (initCal) pide los días a /api/avail y llena el campo oculto "date".
  const paxVal = bk.enabled ? Math.min(bk.max_pax, Math.max(2, bk.min_pax)) : 2;
  // Paquete/servicio que acepta niños (se marca en el panel al crearlo): en vez de "Personas" se piden Adultos y Niños por separado.
  // El campo "pax" pasa a ser oculto y conv.js lo mantiene como adultos + niños, así el cupo, el mínimo/máximo y el total siguen igual.
  // Un paquete que combina servicios acepta niños si los acepta él o alguno de sus servicios.
  const kids = Number(p.accepts_children) === 1 || bItems.some((i) => Number(i.svc.accepts_children) === 1);
  const KT = pick(L.lang,
    { ad: "Adultos", ch: "Crianças", chHint: "Menores que viajam com você", adLess: "Menos adultos", adMore: "Mais adultos", chLess: "Menos crianças", chMore: "Mais crianças" },
    { ad: "Adultos", ch: "Niños", chHint: "Menores de edad que viajan con vos", adLess: "Menos adultos", adMore: "Más adultos", chLess: "Menos niños", chMore: "Más niños" },
    { ad: "Adults", ch: "Children", chHint: "Under 18, traveling with you", adLess: "Fewer adults", adMore: "More adults", chLess: "Fewer children", chMore: "More children" });
  // Precio de niños por edad (se configura en el panel al crear el paquete/servicio): conv.js pide la edad de cada niño y calcula el total con estos tramos.
  // Paquete que combina servicios: cada niño paga según la política de cada servicio (tabla por edad, ver bundleKidTable).
  const kidTab = kids && bItems.length && !opts.length ? bundleKidTable(bItems) : null;
  const kidTiers = kidTab ? kidTab.map((pct, a) => ({ from: a, to: a, pct })) : kids ? kidsPolicy(p).tiers : [];
  // Si la política de menores es solo de algunas opciones, los tramos valen solo ahí (data-kid-scope: índices de esas opciones; vacío = todas).
  const kidScope = !kidTab && kidTiers.length && opts.length ? (() => { const sc = kidsScope(p); return sc.length ? opts.filter((o) => sc.includes(o.name.toLowerCase())).map((o) => String(o.i)) : []; })() : [];
  // Precio por cantidad (panel, ej. 2x1): {personas: centavos}; el formulario y la tarjeta muestran ese total (el servidor cobra lo mismo).
  // Con opciones, una tabla por opción (clave = índice de la opción); "" = sin opciones.
  const qtObj = (t) => (t ? Object.fromEntries([...t].map(([n, r]) => [n, r.cents])) : null);
  const qtMap = opts.length ? Object.fromEntries(opts.map((o) => [String(o.i), qtObj(qtyTable(p, o.name))]).filter((x) => x[1])) : (qtyTable(p) ? { "": qtObj(qtyTable(p)) } : {});
  const optT = Object.fromEntries(opts.filter((o) => o.times.length).map((o) => [String(o.i), optionTimes(p, o.name)]));
  const optTimesAttr = Object.keys(optT).length ? ` data-opt-times="${esc(JSON.stringify(Object.fromEntries(opts.map((o) => [String(o.i), optionTimes(p, o.name)]))))}"` : "";
  const qtyAttr = Object.keys(qtMap).length ? ` data-qty-table="${esc(JSON.stringify(qtMap))}"` : "";
  const scopeAttr = kidScope.length ? ` data-kid-scope="${esc(JSON.stringify(kidScope))}"` : "";
  const KP = pick(L.lang,
    { full: "Nesta opção, as crianças pagam tarifa de adulto.", title: "Tarifa para crianças", free: "grátis", pays: "pagam", yrs: (a, b) => (a === b ? `${a} ${a === 1 ? "ano" : "anos"}` : `${a} a ${b} anos`), adult: (n) => `A partir de ${n} anos: tarifa de adulto`, ages: "Idade de cada criança", fullP: "preço cheio" },
    { full: "En esta opción, los niños pagan tarifa de adulto.", title: "Tarifa para niños", free: "gratis", pays: "pagan", yrs: (a, b) => (a === b ? `${a} ${a === 1 ? "año" : "años"}` : `${a} a ${b} años`), adult: (n) => `Desde ${n} años: tarifa de adulto`, ages: "Edad de cada niño", fullP: "precio completo" },
    { full: "With this option, children pay the adult rate.", title: "Children's rates", free: "free", pays: "pay", yrs: (a, b) => (a === b ? `${a} ${a === 1 ? "year" : "years"}` : `${a} to ${b} years`), adult: (n) => `${n} years and older: adult rate`, ages: "Age of each child", fullP: "full price" });
  const kidLines = kidTab ? bItems.filter((i) => Number(i.svc.accepts_children) === 1 && kidsTiersFor(i.svc, i.option).length).map((i) => `${i.title}: ${kidsText(kidsTiersFor(i.svc, i.option), L.lang, curOf(i.txt || i.svc.price))}`) : kidTiers.map((t) => `${KP.yrs(t.from, t.to)}: ${t.amt != null && t.amt > 0 ? `${KP.pays} ${fmtMoney(curOf((cheapestOption(opts) || {}).price || p.price), t.amt)}` : t.pct === 0 ? KP.free : t.pct === 100 ? KP.fullP : `${KP.pays} ${t.pct}%`}`);
  if (!kidTab && kidTiers.length && kidTiers[kidTiers.length - 1].to < 17) kidLines.push(KP.adult(kidTiers[kidTiers.length - 1].to + 1));
  const kidInfo = kidLines.length
    ? `<div data-kid-info class="rounded-lg bg-mist px-4 py-3"><p class="m-0 text-sm font-semibold text-ink">${esc(KP.title)}</p><ul class="m-0 mt-1 grid list-none gap-0.5 p-0 text-sm leading-snug text-mute">${kidLines.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${kidScope.length ? `<p data-kid-full class="m-0 mt-1 text-sm leading-snug text-mute" hidden>${esc(KP.full)}</p>` : ""}</div>`
    : "";
  const agesBlock = kidTiers.length
    ? `<div data-ages hidden class="grid gap-3 rounded-lg border border-ink/25 p-4"><p class="m-0 text-[0.9375rem] font-semibold text-ink">${esc(KP.ages)}</p><div data-ages-list class="grid grid-cols-2 gap-3"></div><p data-err="ages" id="gv-ages-err" class="${err}" hidden></p></div>`
    : "";
  const qty = (id, name, lbl, hint, val, min, kind, less, more) => `<div class="flex items-center justify-between gap-3 rounded-lg border border-ink/25 py-1.5 pl-4 pr-1.5"><div class="min-w-0"><label for="${id}" class="block text-[0.9375rem] font-semibold text-ink">${esc(lbl)}</label>${hint ? `<small class="block text-xs leading-tight text-mute">${esc(hint)}</small>` : ""}</div><div class="flex items-center gap-1"><button type="button" data-qty="${kind}:-1" aria-label="${esc(less)}" class="${stepBtn}">−</button><input id="${id}" name="${name}" type="number" min="${min}" max="99" value="${val}" inputmode="numeric" class="h-11 w-12 border-0 bg-transparent p-0 text-center font-display text-xl font-semibold text-ink focus:outline-3 focus:outline-primary/20"><button type="button" data-qty="${kind}:1" aria-label="${esc(more)}" class="${stepBtn}">+</button></div></div>`;
  const paxBlock = kids
    ? `${qty("gv-adults", "adults", KT.ad, "", paxVal, 1, "adults", KT.adLess, KT.adMore)}${qty("gv-children", "children", KT.ch, KT.chHint, 0, 0, "children", KT.chLess, KT.chMore)}${kidInfo}${agesBlock}<input type="hidden" name="pax" value="${paxVal}">`
    : `<div class="flex items-center justify-between gap-3 rounded-lg border border-ink/25 py-1.5 pl-4 pr-1.5"><label for="gv-pax" class="text-[0.9375rem] font-semibold text-ink">${esc(L.fPax)}</label><div class="flex items-center gap-1"><button type="button" data-pax="-1" aria-label="${esc(L.fPaxLess)}" class="${stepBtn}">−</button><input id="gv-pax" name="pax" type="number" min="${bk.enabled ? bk.min_pax : 1}" max="${bk.enabled ? bk.max_pax : 99}" value="${paxVal}" inputmode="numeric" class="h-11 w-12 border-0 bg-transparent p-0 text-center font-display text-xl font-semibold text-ink focus:outline-3 focus:outline-primary/20"><button type="button" data-pax="1" aria-label="${esc(L.fPaxMore)}" class="${stepBtn}">+</button></div></div>`;
  // Reserva por horario (el panel la prende y el paquete tiene horarios): al elegir el día, conv.js muestra un botón por horario; el horario viaja en el campo oculto "time".
  const TT = pick(L.lang, { label: "Horário de saída", hint: "Escolha um horário", rc: "Horário" }, { label: "Horario de salida", hint: "Elegí un horario", rc: "Horario" }, { label: "Departure time", hint: "Choose a time", rc: "Time" });
  const timeBlock = bk.enabled && bk.byTime ? `<div data-times hidden><span class="${label}">${esc(TT.label)}</span><small class="mt-0.5 block text-xs leading-tight text-mute">${esc(TT.hint)}</small><div data-time-list class="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3"></div><input type="hidden" name="time"><p data-err="time" id="gv-time-err" class="${err}" hidden></p></div>` : "";
  const TOTAL_RE = /total (?:d[oe]l?|per) /i; // "Privativo – TOTAL DO VEÍCULO": ese precio no es por persona
  const OT = pick(L.lang, { pick: "Escolher", picked: "Escolhida", rc: "Opção", list: "Opções e preços", listP: "Mesmo dia, horário e vagas: só muda o que cada opção inclui.", per: "por pessoa", tot: "preço total" },
    { pick: "Elegir", picked: "Elegida", rc: "Opción", list: "Opciones y precios", listP: "Mismo día, horario y cupo: solo cambia lo que incluye cada opción.", per: "por persona", tot: "precio total" },
    { pick: "Choose", picked: "Chosen", rc: "Option", list: "Options and prices", listP: "Same day, time and availability: only what each option includes changes.", per: "per person", tot: "total price" });
  // Políticas (menores, cancelación, etc.): la sección va en la ficha (F.pl, #politicas). Acá: aviso en cada opción que tiene una propia y un enlace en el formulario.
  const pols = bPols || policiesOf(p, L);
  const PO = pick(L.lang, { see: "Ver política", form: "Antes de reservar, confira as políticas" }, { see: "Ver política", form: "Antes de reservar, revisá las políticas" }, { see: "See policy", form: "Before booking, check the policies" });
  const polFor = (o) => pols.filter((x) => x.option === o.name).map((x) => x.title);
  const polLink = (o) => (polFor(o).length ? `<a href="#politicas" class="gvo-pol">${esc(PO.see)}: ${esc(polFor(o).join(", "))}</a>` : "");
  // Cada política con la opción a la que aplica (data-pol-opt = índice; vacío = todas): ficha.js muestra solo las de la opción elegida.
  const polIdx = (x) => { const o = x.option ? opts.find((y) => y.name === x.option) : null; return o ? String(o.i) : ""; };
  const polKeys = [...new Map(pols.map((x) => [x.title + "|" + polIdx(x), x])).values()];
  const polForm = pols.length ? `<p class="gvp-form" data-pol-form><a href="#politicas">${esc(PO.form)}</a> (<span>${polKeys.map((x) => `<span data-pol-opt="${polIdx(x)}">${esc(x.title)}</span>`).join("")}</span>)</p>` : "";
  const optBlock = opts.length
    ? `<fieldset data-options class="gvo"><legend class="${label}">${esc(L.options)}</legend><div class="gvo-list">${opts.map((o) => `<label class="gvo-o"><input type="radio" name="option" value="${o.i}" data-unit="${o.cents}" data-cur="${esc(priceCurrency(env, o.price))}" data-label="${esc(o.name)}"${best && o.i === best.i ? " checked" : ""}><span class="gvo-b"><span class="gvo-n">${esc(o.name)}</span>${o.times.length ? `<small class="gvo-time">🕗 ${esc(o.times.join(" · "))}</small>` : ""}${o.note ? `<small>${esc(o.note)}</small>` : ""}${polFor(o).length ? `<small class="gvo-polf">${esc(polFor(o).join(", "))}</small>` : ""}</span><span class="gvo-p">${o.old ? `<s>${esc(o.old)}</s>` : ""}<b>${esc(o.price)}</b></span></label>`).join("")}</div></fieldset>`
    : "";
  // Bloque de la ficha con todas las opciones y su precio; "Escolher" marca la opción en el formulario y lleva hasta él (conv.js: data-pick-option).
  const optSection = opts.length
    ? `<section data-fx="up" class="mt-16"><h2 class="m-0 font-display text-h3 font-semibold text-ink">${esc(OT.list)}</h2><p class="m-0 mb-6 mt-2 max-w-2xl text-mute">${esc(OT.listP)}</p><ul class="gvo-table">${opts.map((o) => `<li><div class="gvo-tn"><b>${esc(o.name)}</b>${o.times.length ? `<span class="gvo-time">🕗 ${esc(o.times.join(" · "))}</span>` : ""}${o.note ? `<span>${esc(o.note)}</span>` : ""}${polLink(o)}</div><div class="gvo-tp">${o.old ? `<s>${esc(o.old)}</s>` : ""}<b>${esc(o.price)}</b><small>${esc(TOTAL_RE.test(o.name) ? OT.tot : OT.per)}</small></div><a href="#pedir" data-pick-option="${o.i}" class="tw-btn tw-btn--line tw-btn--sm"><span>${esc(OT.pick)}</span></a></li>`).join("")}</ul></section>`
    : "";
  // Paquete que combina servicios y se reserva por fecha: después de elegir el inicio, conv.js pide el itinerario (/api/avail?start=) y muestra
  // un renglón por servicio (día y horario). En modo "libre" el cliente puede mover cada servicio de día; si la agencia no fijó el horario, lo elige él.
  const bundleOn = bk.enabled && bItems.length > 0;
  const IT = pick(L.lang, { h: "Roteiro", hint: "Escolha a data de início para ver em que dia é cada serviço.", rc: "Roteiro" }, { h: "Itinerario", hint: "Elegí la fecha de inicio para ver qué día va cada servicio.", rc: "Itinerario" }, { h: "Itinerary", hint: "Choose the start date to see which day each service is on.", rc: "Itinerary" });
  const bundleData = bundleOn ? JSON.stringify({ mode: bMeta.pmode === "libre" ? "libre" : "fijo", span: bMeta.pmode === "libre" ? winOf(p, bItems) : spanOf(bItems), disc: bAuto ? extra.quote.disc : 0, sum: bAuto ? extra.quote.sum : 0,
    comp: bAuto ? bItems.map((i) => ({ t: i.title, o: i.option, u: i.unit })) : null }) : "";
  const itinBlock = bundleOn ? `<div data-itin class="gvi"><span class="${label}">${esc(IT.h)}</span><p data-itin-hint class="m-0 mt-0.5 text-xs leading-tight text-mute">${esc(IT.hint)}</p><ol data-itin-list class="gvi-list" hidden></ol><p data-err="plan" id="gv-plan-err" class="${err}" hidden></p><input type="hidden" name="plan" value=""></div>` : "";
  // Pie del formulario: total + botón, siempre a la vista (conv.js completa data-ft-total).
  const ftOpen = `<div class="gv-ft">${bk.enabled && unitC ? `<div class="gv-ft-t"><small>${esc(pick(L.lang, "Total", "Total", "Total"))}</small><strong data-ft-total></strong></div>` : ""}`;
  // Forma de pago antes de reservar: solo si hay Pix y Mercado Pago. conv.js la muestra cuando hay cobro en pesos.
  const VT = pick(L.lang, { h: "Como prefere pagar?", p: "Em reais, confirmação na hora", m: "Cartão ou Mercado Pago", mp: "Em pesos argentinos" }, { h: "¿Cómo preferís pagar?", p: "En reales, confirmación al instante", m: "Tarjeta o Mercado Pago", mp: "En pesos argentinos" }, { h: "How would you like to pay?", p: "In Brazilian reais, instant confirmation", m: "Card or Mercado Pago", mp: "In Argentine pesos" });
  const viaBlock = bk.enabled && payPix && mpBtn ? `<fieldset data-payvia hidden class="gv-via"><legend>${esc(VT.h)}</legend><label><input type="radio" name="payvia" value="pix"><span><b>Pix</b><small>${esc(VT.p)}</small></span></label><label><input type="radio" name="payvia" value="mp"><span><b>${esc(VT.m)}</b><small>${esc(VT.mp)}</small></span></label></fieldset>` : "";
  const dateBlock = bk.enabled
    ? `<div data-cal><span class="${label}">${esc(L.fDateExact)}</span><div class="tw-cal mt-1.5"><div class="tw-cal-head"><button type="button" data-cal-nav="-1" class="tw-cal-nav" aria-label="${esc(L.calPrev)}">‹</button><p data-cal-title class="tw-cal-title" aria-live="polite"></p><button type="button" data-cal-nav="1" class="tw-cal-nav" aria-label="${esc(L.calNext)}">›</button></div><div data-cal-grid class="tw-cal-grid"></div><p data-cal-note class="tw-cal-note" role="status" aria-live="polite"></p></div><input type="hidden" name="date"><p data-err="date" id="gv-date-err" class="${err}" hidden></p></div>`
    : `<div><label for="gv-date" class="${label}">${esc(L.fDate)}</label><input id="gv-date" name="date" type="date" class="${field}"></div>`;
  const lead = `<form id="pedir" class="tw-lead relative scroll-mt-24" data-gv-lead data-package="${esc(p.title)}" data-slug="${esc(p.slug)}"${kids ? ' data-kids="1"' : ""}${kidTiers.length ? ` data-kid-tiers="${esc(JSON.stringify(kidTiers))}"` : ""}${scopeAttr}${qtyAttr}${optTimesAttr}${kidTab ? ' data-kid-mode="tab"' : ""}${bk.enabled ? ` data-min-pax="${bk.min_pax}" data-max-pax="${bk.max_pax}" data-hold-min="${holdMinutes(env)}"${unitC ? ` data-unit="${unitC}" data-cur="${priceCurrency(env, best ? best.price : p.price)}"` : ""}${payPix ? ' data-paymode="pix"' : ""}` : ""}${bundleOn ? ` data-bundle="${esc(bundleData)}"` : ""} novalidate>
<div data-fields>
<h3 class="m-0 font-display text-[1.65rem] font-semibold leading-tight text-ink">${esc(L.formTitle)}</h3>
<p class="m-0 mt-1.5 text-[0.95rem] leading-snug text-mute">${esc(bk.enabled ? (opts.length ? pick(L.lang, "Escolha a opção, a data e quantas pessoas viajam. Você vê o total antes de confirmar.", "Elegí la opción, la fecha y cuántos viajan. Ves el total antes de confirmar.", "Choose the option, the date and how many people are traveling. You see the total before confirming.") : pick(L.lang, "Escolha a data e quantas pessoas viajam. Você vê o total antes de confirmar.", "Elegí la fecha y cuántos viajan. Ves el total antes de confirmar.", "Choose the date and how many people are traveling. You see the total before confirming.")) : L.formSub)}</p>
<ol data-steps aria-label="${esc(ST.aria)}" class="tw-steps"><li data-stepi="1" data-s="now" aria-current="step"><span data-sdot class="tw-steps-dot">1</span><span>${esc(ST.s1)}</span></li><li data-stepi="2" data-s="todo"><span data-sdot class="tw-steps-dot">2</span><span>${esc(ST.s2)}</span></li></ol>
<div data-step="1" tabindex="-1" aria-labelledby="gv-st1" class="mt-6 outline-none">
<h4 id="gv-st1" class="${stepH}">${esc(bundleOn ? pick(L.lang, "Início, roteiro e pessoas", "Inicio, itinerario y personas", "Start, itinerary and people") : opts.length ? pick(L.lang, "Opção, data e pessoas", "Opción, fecha y personas", "Option, date and people") : ST.h1)}</h4>
<div class="mt-4 grid gap-5">
${optBlock}
${dateBlock}
${itinBlock}
${timeBlock}
${paxBlock}
</div>
<p class="gv-lead-msg" role="status" aria-live="polite"></p>
${ftOpen}<button type="button" data-next-step class="tw-btn tw-btn--primary min-h-14 text-base"><span>${esc(ST.next)}</span>${NEXT_ICON}</button></div>
</div>
<div data-step="2" hidden tabindex="-1" aria-labelledby="gv-st2" class="mt-6 outline-none">
<h4 id="gv-st2" class="${stepH}">${esc(ST.h2)}</h4>
<div data-recap class="mt-4 flex items-start justify-between gap-4 rounded-lg bg-mist p-4"><dl class="m-0 grid min-w-0 flex-1 gap-1.5 text-sm">${opts.length ? rcRow("option", OT.rc) : ""}${rcRow("date", bundleOn ? pick(L.lang, "Início", "Inicio", "Start") : ST.rcDate)}${rcRow("time", TT.rc, true)}${bundleOn ? rcRow("itin", IT.rc, true) : ""}${rcRow("pax", ST.rcPax)}${rcRow("total", ST.rcTotal, true)}</dl><button type="button" data-edit-step class="tw-link min-h-11 shrink-0 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-primary">${esc(ST.change)}</button></div>
<div class="mt-5 grid gap-5">
<div><label for="gv-name" class="${label}">${esc(L.fName)}</label><input id="gv-name" name="name" autocomplete="name" maxlength="80" class="${field}"><p data-err="name" id="gv-name-err" class="${err}" hidden></p></div>
${phoneField}
<details class="gv-note"><summary>${esc(pick(L.lang, "Adicionar um comentário", "Agregar un comentario", "Add a comment"))}</summary><label for="gv-msg" class="sr-only">${esc(L.fMsg)}</label><textarea id="gv-msg" name="message" rows="2" maxlength="300" placeholder="${esc(L.fMsgPh)}" class="${field} min-h-24 resize-y leading-snug"></textarea></details>
${viaBlock}
</div>
${polForm}
<div data-summary hidden class="mt-5 rounded-lg bg-mist p-4" aria-live="polite"><p data-sum-pkg class="m-0 font-display text-lg font-semibold leading-tight text-ink"></p><div class="mt-2 flex items-baseline justify-between gap-3 text-sm text-ink"><span data-sum-line></span><span data-sum-date class="text-right text-mute"></span></div><dl data-sum-break class="gvb" hidden></dl><div class="mt-1.5 flex items-baseline justify-between gap-3"><span data-sum-label class="text-sm font-semibold text-ink"></span><span data-sum-total class="font-display text-2xl font-semibold leading-none text-primary"></span></div><p data-sum-note class="m-0 mt-2 text-xs leading-snug text-mute"></p><p data-sum-hold class="m-0 mt-2 text-xs font-semibold leading-snug text-primary"></p></div>
<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="absolute -left-[9999px] size-px opacity-0">
<p class="gv-lead-msg" role="status" aria-live="polite"></p>
<p class="m-0 mt-4 text-xs leading-relaxed text-mute" data-legal>${esc(bk.enabled ? BT.legal : L.legal)}</p>
<button type="button" data-back-step class="tw-link mx-auto mt-2 flex min-h-11 cursor-pointer items-center gap-1.5 border-0 bg-transparent px-4 text-sm font-semibold text-mute">${BACK_ICON}<span>${esc(ST.back)}</span></button>
${ftOpen}<button type="submit" class="${bk.enabled ? "tw-btn tw-btn--primary" : "tw-btn tw-btn--wa"} min-h-14 text-base">${bk.enabled ? BOOK_ICON : WA_ICON}<span data-submit-l>${esc(bk.enabled ? BT.send : L.fSend)}</span></button></div>
</div>
</div>
<div data-sent hidden tabindex="-1" class="py-4 text-center outline-none">
<span data-badge class="mx-auto grid size-16 place-items-center rounded-full bg-cta/10 text-cta"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path data-check d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
<ol data-track hidden class="mx-auto mt-5 flex max-w-sm list-none items-start gap-1 p-0">${[1, 2, 3].map((n) => `<li data-tstep data-s="todo" class="tw-tstep"><span data-tdot>${n}</span><span data-tlabel></span></li>`).join("")}</ol>
<p data-sent-title class="m-0 mt-4 font-display text-2xl font-semibold text-ink"></p>
<p data-sent-body class="m-0 mt-2 text-[0.95rem] leading-relaxed text-mute"></p>
<div data-booking hidden class="mt-4 rounded-lg bg-mist p-4 text-left"><p data-ref class="m-0 text-sm font-semibold leading-snug text-ink"></p><p data-hold class="m-0 mt-1 font-display text-3xl font-semibold text-primary" role="timer"></p><p data-hold-note class="m-0 mt-1 text-sm leading-snug text-mute"></p></div>
<dl data-detail hidden class="m-0 mt-4 grid gap-2.5 rounded-lg bg-mist p-4 text-left text-sm"><div class="flex justify-between gap-4"><dt data-dl="pkg" class="text-mute"></dt><dd data-dv="pkg" class="m-0 text-right font-semibold text-ink"></dd></div><div class="flex justify-between gap-4"><dt data-dl="date" class="text-mute"></dt><dd data-dv="date" class="m-0 text-right font-semibold text-ink"></dd></div><div class="flex justify-between gap-4" data-time-row hidden><dt data-dl="time" class="text-mute"></dt><dd data-dv="time" class="m-0 text-right font-semibold text-ink"></dd></div><div class="gvd-it" hidden><dt data-dl="itin" class="text-mute"></dt><dd data-dv="itin" class="m-0 font-semibold text-ink"></dd></div><div class="flex justify-between gap-4"><dt data-dl="pax" class="text-mute"></dt><dd data-dv="pax" class="m-0 text-right font-semibold text-ink"></dd></div><div class="flex justify-between gap-4"><dt data-dl="total" class="text-mute"></dt><dd data-dv="total" class="m-0 text-right font-semibold text-ink"></dd></div><div class="flex justify-between gap-4"><dt data-dl="ref" class="text-mute"></dt><dd data-dv="ref" class="m-0 text-right font-semibold text-ink"></dd></div></dl><p data-next hidden class="m-0 mt-4 text-center text-sm font-semibold leading-snug text-primary"></p>
<div data-pay hidden class="mt-4 text-left">${mpBtn ? `<button type="button" data-mp-btn hidden class="tw-btn tw-btn--primary min-h-14 w-full text-base"><span></span></button><p data-mp-note hidden class="m-0 mb-3 mt-1.5 text-center text-xs text-mute">${pick(L.lang, "Em pesos argentinos: cartão de crédito ou débito, ou saldo no Mercado Pago.", "En pesos argentinos: tarjeta de crédito o débito, o dinero en Mercado Pago.", "In Argentine pesos: credit or debit card, or Mercado Pago balance.")}</p>` : ""}<button type="button" data-pay-btn class="tw-btn tw-btn--primary min-h-14 w-full text-base"><span></span></button></div>
<a data-wa-again data-gv-nolog href="#" target="_blank" rel="noopener" class="tw-btn tw-btn--wa mt-5 min-h-14 w-full">${WA_ICON}<span>${esc(L.sentOpen)}</span></a>
<a data-ics hidden href="#" class="tw-btn tw-btn--line mt-3 min-h-12 w-full"><span></span></a>
<button type="button" data-release hidden class="tw-link mt-1 min-h-11 cursor-pointer border-0 bg-transparent px-4 text-sm font-semibold text-mute"></button>
${bk.enabled && related.length ? `<div data-after hidden class="gv-after"><h4>${esc(pick(L.lang, "E nos outros dias?", "¿Y los otros días?", "What about the other days?"))}</h4><ul>${related.slice(0, 3).map((x) => `<li><a href="/paquetes/${esc(x.slug)}/" data-rec="d:${p.id}:${x.id}" data-track="despues-de-pagar"><span><b>${esc(x.title)}</b>${x.price ? `<small>${esc(x.price)} ${esc(unitLabel(x, L))}</small>` : ""}</span><em>${esc(pick(L.lang, "Ver datas", "Ver fechas", "See dates"))}</em></a></li>`).join("")}</ul></div>` : ""}
<button type="button" data-again class="tw-link mt-2 min-h-11 cursor-pointer border-0 bg-transparent px-4 text-sm font-semibold text-primary">${esc(L.sentAgain)}</button>
</div>
${bk.enabled ? `<div data-psheet hidden class="gv-ps" role="dialog" aria-modal="true" aria-label="${esc(PXT.dialog)}"><div class="gv-ps-bg" data-ps-close></div><div class="gv-ps-card" data-ps-card tabindex="-1"><div class="gv-ps-top"><span class="gv-ps-lock"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><span data-ps-kick></span></span><button type="button" class="gv-ps-x" data-ps-close aria-label="${esc(PXT.close)}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div data-ps-load class="gv-ps-state gv-ps-center"><span class="gv-ps-spin" aria-hidden="true"></span><p data-ps-ltext class="gv-ps-muted"></p></div><div data-ps-main hidden class="gv-ps-state"><p data-ps-title class="gv-ps-h"></p><div class="gv-ps-sum"><div class="gv-ps-sum-l"><p data-ps-pkg class="gv-ps-pkg"></p><p data-ps-when class="gv-ps-muted"></p></div><p data-ps-amt class="gv-ps-amt"></p></div><div data-ps-qrbox hidden class="gv-ps-qr"><img data-ps-qr alt="QR Code Pix" width="208" height="208"><p data-ps-qrtip class="gv-ps-muted"></p></div><button type="button" data-ps-copy class="tw-btn tw-btn--primary gv-ps-copy"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span></span></button><p data-ps-code class="gv-ps-code"></p><ol data-ps-steps class="gv-ps-steps"></ol><p data-ps-payee hidden class="gv-ps-payee"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5L15.5 10"/></svg><span></span></p><div class="gv-ps-live" role="status" aria-live="polite"><span class="gv-ps-dot" aria-hidden="true"></span><span data-ps-live></span></div><p data-ps-timer class="gv-ps-timer"></p><button type="button" data-ps-qrtoggle class="gv-ps-alt"></button><p class="gv-ps-help"><a data-ps-wa data-gv-nolog href="#" target="_blank" rel="noopener"></a></p></div><div data-ps-done hidden class="gv-ps-state gv-ps-center"><span class="gv-ps-ok"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><p data-ps-dtitle class="gv-ps-h"></p><p data-ps-dbody class="gv-ps-muted"></p><a data-ps-voucher href="#" target="_blank" rel="noopener" class="tw-btn tw-btn--primary gv-ps-copy"><span></span></a><a data-ps-ics hidden href="#" class="tw-btn tw-btn--line gv-ps-btn2"><span></span></a><button type="button" data-ps-close class="gv-ps-alt"></button></div><div data-ps-over hidden class="gv-ps-state gv-ps-center"><p data-ps-otitle class="gv-ps-h"></p><p data-ps-obody class="gv-ps-muted"></p><button type="button" data-ps-again class="tw-btn tw-btn--primary gv-ps-copy"><span></span></button></div><div data-ps-err hidden class="gv-ps-state gv-ps-center"><p data-ps-etitle class="gv-ps-h"></p><p data-ps-ebody class="gv-ps-muted"></p><button type="button" data-ps-retry class="tw-btn tw-btn--primary gv-ps-copy"><span></span></button><a data-ps-ewa data-gv-nolog href="#" target="_blank" rel="noopener" class="tw-btn tw-btn--line gv-ps-btn2"><span></span></a></div></div></div>` : ""}
</form>`;

  const crumbLink = (href, text) => `<a href="${esc(href)}" class="no-underline"><span class="transition duration-200 hover:text-ink">${text}</span></a><span aria-hidden="true">›</span>`;
  const catHref = cat ? cat.listing || `/paquetes/categoria/${cat.slug}/` : "";
  const crumb = `<div class="gvcr-w"><nav aria-label="${esc(L.crumb)}" class="gvcr flex flex-wrap items-center gap-x-2 gap-y-1 py-5 text-sm text-mute">${crumbLink("/", L.home)}${cat ? crumbLink(catHref, esc(cat.label)) : ""}${cat && extra.sub ? crumbLink(extra.sub.path || `${catHref}?sub=${encodeURIComponent(extra.sub.slug)}`, esc(extra.sub.label)) : ""}<span aria-current="page" class="text-ink">${esc(p.title)}</span></nav><span data-fx-slot></span></div>`;

  // Barra fija en móvil: precio + botón que lleva al formulario de reserva (data-gv-sticky).
  const barPrice = p.price
    ? `<small class="block text-xs text-mute">${esc(L.from)}</small><strong class="block truncate font-display text-xl font-semibold text-primary">${esc(p.price)}</strong>`
    : `<strong class="font-display text-base font-semibold text-primary">${esc(L.askPrice)}</strong>`;
  const bar = `<div data-gv-sticky class="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-ink/15 bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md lg:hidden"><div class="mr-auto min-w-0 leading-tight">${barPrice}</div><a href="${esc(waFor(p))}" data-gv-wa="${esc(p.title)}" data-gv-bar target="_blank" rel="noopener" class="gvbar-wa" aria-label="${esc(pick(L.lang, "Dúvidas? Fale no WhatsApp", "¿Dudas? Escribinos por WhatsApp", "Questions? Message us on WhatsApp"))}">${WA_ICON}</a><a href="#pedir" class="tw-btn tw-btn--primary min-h-12"><span>${esc(L.formCta)}</span></a></div>`;

  // "Otras experiencias"
  const rel = related.length
    ? `<section data-fx="up" class="border-t border-ink/10 bg-mist tw-section"><div class="tw-wrap"><h2 class="m-0 font-display text-h2 font-semibold text-ink">${esc(pick(L.lang, "Complete sua viagem", "Completá tu viaje", "Complete your trip"))}</h2><div class="${CARD_GRID} mt-10">${related.map((x) => pkgCard(x, waLink(env, x.title, L.waTitle), L).replace("<article ", `<article data-rec="f:${p.id}:${x.id}" `)).join("")}</div></div></section>`
    : "";

  // Notas del blog sobre este lugar o paseo (solo en portugués): ayudan a decidir y conectan el blog con lo que se vende.
  const notas = extra.notas?.length
    ? `<section class="tw-section"><div class="tw-wrap"><h2 class="m-0 font-display text-h3 font-semibold text-ink">Leia antes de reservar</h2><ul class="m-0 mt-6 grid list-none gap-x-10 gap-y-3 p-0 sm:grid-cols-2">${extra.notas.map((x) => `<li><a href="/blog/${esc(x.slug)}/" class="tw-link font-semibold text-primary">${esc(x.title)}</a></li>`).join("")}</ul></div></section>`
    : "";

  // Cabecera: título, resumen y una línea con lo clave (horario, duración, lugar). Debajo, la galería en mosaico (la foto principal primero).
  const lg = L.lang;
  const FX = parseMeta(p.meta).facts || [], tms = timesOf(p);
  const quick = [
    tms.length ? [L.timesShort || "Horários", tms.slice(0, 3).map((r) => r[0]).join(" · ")] : null,
    FX.find((r) => /dura[cç]/i.test(r[0])), FX.find((r) => /ubica|locali|regi/i.test(r[0])),
  ].filter(Boolean).slice(0, 3);
  const CLK = '<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const PIN = '<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  const quickRow = quick.length ? `<ul class="gvh-q">${quick.map(([k, v]) => `<li>${/ubica|locali|regi/i.test(k) ? PIN : CLK}<span>${esc(v)}</span></li>`).join("")}</ul>` : "";
  // Tarjeta de la derecha (fija al bajar): precio, botón que abre la reserva y lo que da confianza. El formulario va en una ventana aparte.
  const MB = parseMeta(p.meta), isBest = MB.best === 1 || MB.best === true, boxP = String(MB.box || "").trim();
  const TR = pick(lg,
    { book: bk.enabled ? "Ver datas disponíveis" : "Consultar disponibilidade", pix: "Pagamento seguro com Pix", inst: "Reserva na hora", nopay: "Você escolhe a data e só depois paga", lang: "Atendimento em português", ask: "Dúvidas? Fale no WhatsApp", close: "Fechar",
        best: "Melhor preço do mercado", bestP: "Mais barato que comprar direto no local", box: "Na bilheteria", save: "Você economiza", per: "por pessoa", pax: "Pessoas", adults: "Adultos", total: "Total", choose: "Escolha sua opção", proof: "Mais de 100.000 viajantes desde 2006", less: "Menos pessoas", more: "Mais pessoas", kids: "Crianças", kidsH: "Até 17 anos", kLess: "Menos crianças", kMore: "Mais crianças", age: "Idade", child: "Criança {n}", less1: "Menos de 1 ano", one: "1 ano", yrs: "{n} anos", askAge: "Informe a idade: crianças pagam menos", kidsTab: "Até 17 anos · o preço depende da idade" },
    { book: bk.enabled ? "Ver fechas disponibles" : "Consultar disponibilidad", pix: "Pago seguro con Pix", inst: "Reserva al instante", nopay: "Elegís la fecha y recién después pagás", lang: "Atención en español y portugués", ask: "¿Dudas? Escribinos por WhatsApp", close: "Cerrar",
        best: "Mejor precio del mercado", bestP: "Más barato que comprar directo en el lugar", box: "En la boletería", save: "Ahorrás", per: "por persona", pax: "Personas", adults: "Adultos", total: "Total", choose: "Elegí tu opción", proof: "Más de 100.000 viajeros desde 2006", less: "Menos personas", more: "Más personas", kids: "Niños", kidsH: "Hasta 17 años", kLess: "Menos niños", kMore: "Más niños", age: "Edad", child: "Niño {n}", less1: "Menos de 1 año", one: "1 año", yrs: "{n} años", askAge: "Indicá la edad: los niños pagan menos", kidsTab: "Hasta 17 años · el precio depende de la edad" },
    { book: bk.enabled ? "See available dates" : "Check availability", pix: "Secure payment with Pix", inst: "Instant booking", nopay: "Pick the date first, pay afterwards", lang: "Personal support on WhatsApp", ask: "Questions? Message us on WhatsApp", close: "Close",
        best: "Best price on the market", bestP: "Cheaper than buying at the venue", box: "At the box office", save: "You save", per: "per person", pax: "People", adults: "Adults", total: "Total", choose: "Choose your option", proof: "Over 100,000 travelers since 2006", less: "Fewer people", more: "More people", kids: "Children", kidsH: "Up to 17 years old", kLess: "Fewer children", kMore: "More children", age: "Age", child: "Child {n}", less1: "Under 1 year", one: "1 year", yrs: "{n} years", askAge: "Enter the age: children pay less", kidsTab: "Up to 17 years old · price depends on age" });
  const TICK = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  if (payMp) TR.pix = payPix ? "Pago seguro con Mercado Pago o Pix" : "Pago seguro con Mercado Pago";
  const ticks = [(payPix || payMp) && TR.pix, bk.enabled && TR.inst, bk.enabled && TR.nopay, TR.lang].filter(Boolean);
  // Ahorro: contra el precio anterior y, si el panel lo tiene, contra la boletería del lugar (misma moneda).
  const numP = (x) => Number(parsePrice(x)) || 0, curP = (x) => String(x || "").match(/^[^\d]*/)[0].trim();
  const baseP = best ? best.price : p.price, baseOld = best ? best.old : p.price_old;
  const saveOld = numP(baseOld) > numP(baseP) && numP(baseP) > 0 ? numP(baseOld) - numP(baseP) : 0;
  // Con varias opciones no se sabe a cuál corresponde la boletería: ahí no se calcula ahorro (el panel lo explica).
  const saveBox = opts.length <= 1 && boxP && numP(boxP) > numP(baseP) && numP(baseP) > 0 && curP(boxP) === curP(baseP) ? numP(boxP) - numP(baseP) : 0;
  const money = (n) => `${curP(baseP)} ${Math.round(n).toLocaleString("es-AR")}`.trim();
  const ribbon = isBest ? `<div class="gvs-best"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/></svg><span><b>${esc(TR.best)}</b><small>${esc(TR.bestP)}</small></span></div>` : "";
  const saveLine = saveBox ? `<p class="gvs-save"><span>${esc(TR.box)}: <s>${esc(boxP)}</s></span><b>${esc(TR.save)} ${esc(money(saveBox))}</b></p>`
    : saveOld ? `<p class="gvs-save"><b>${esc(TR.save)} ${esc(money(saveOld))}${flatUpTo(p) ? "" : ` ${esc(TR.per)}`}</b></p>` : "";
  // Selección rápida en la tarjeta (opción y personas): ficha.js la pasa al formulario al abrir la reserva (compromiso pequeño antes del calendario).
  const kidsForm = kids;
  const qOpts = opts.length > 1 ? `<fieldset class="gvs-o"><legend>${esc(TR.choose)}</legend>${opts.map((o) => `<label><input type="radio" name="q-opt" value="${o.i}" data-unit="${o.cents}"${best && o.i === best.i ? " checked" : ""}><span class="gvs-on">${esc(o.name)}</span><span class="gvs-op">${o.old ? `<s>${esc(o.old)}</s>` : ""}<b>${esc(o.price)}</b></span></label>`).join("")}</fieldset>` : "";
  const qPax = `<div class="gvs-x"><span>${esc(kidsForm ? TR.adults : TR.pax)}</span><div><button type="button" data-q-pax="-1" aria-label="${esc(TR.less)}">−</button><output data-q-n>${paxVal}</output><button type="button" data-q-pax="1" aria-label="${esc(TR.more)}">+</button></div></div>`;
  // Niños en la tarjeta: el cliente ve el total con los chicos incluidos antes de abrir la reserva (misma regla de precio por edad que el formulario).
  // Texto corto bajo "Crianças": la regla por edad; en un paquete que combina servicios (cada uno con su regla) solo "precio según la edad".
  const kidHintOn = kidTab ? TR.kidsTab : kidLines.length ? kidLines.join(" · ") : TR.kidsH;
  const qKids = kidsForm
    ? `<div class="gvs-x"><span>${esc(TR.kids)}<small data-q-khint data-on="${esc(kidHintOn)}" data-off="${esc(KP.full)}">${esc(kidHintOn)}</small></span><div><button type="button" data-q-kid="-1" aria-label="${esc(TR.kLess)}" disabled>−</button><output data-q-k>0</output><button type="button" data-q-kid="1" aria-label="${esc(TR.kMore)}">+</button></div></div>${kidTiers.length ? `<div class="gvs-ages" data-q-ages hidden data-l="${esc(JSON.stringify({ age: TR.age, child: TR.child, less1: TR.less1, one: TR.one, n: TR.yrs, ask: TR.askAge }))}"></div>` : ""}`
    : "";
  const qTotal = unitC ? `<p class="gvs-tot" data-q-total${qtyAttr}${kidsForm ? ` data-kid-tiers="${esc(JSON.stringify(kidTiers))}"${scopeAttr}` : ""} data-cur="${esc(curP(baseP))}" data-unit="${unitC}" data-min="${bk.enabled ? bk.min_pax : 1}" data-max="${bk.enabled ? bk.max_pax : 20}"><span>${esc(TR.total)}</span><b></b></p>` : "";
  // Calificación de Google (solo si hay al menos 5 opiniones): junto al título, en la tarjeta de reserva y con los comentarios al final.
  const gR = Number(extra.g?.rating) || 0, gN = Number(extra.g?.count) || 0, gOk = gR >= 1 && gN >= 5;
  const gTxt = gOk ? { n: gR.toFixed(1).replace(".", ","), c: pick(lg, `${gN} avaliações no Google`, `${gN} opiniones en Google`, `${gN} Google reviews`) } : null;
  const STAR5 = `<span class="gvg-st" aria-hidden="true">★★★★★</span>`;
  const gLine = gOk ? `<a data-fx="hero" href="#avaliacoes" class="gvg-l">${STAR5}<b>${esc(gTxt.n)}</b><span>· ${esc(gTxt.c)}</span></a>` : "";
  const gCard = gOk ? `<a href="#avaliacoes" class="gvg-c">${STAR5}<span><b>${esc(gTxt.n)}</b> · ${esc(gTxt.c)}</span></a>` : "";
  // Fotos reales de clientes (panel → Nuestros clientes), desde 4 fotos.
  const cli = (extra.fotosCli || []).length >= 4 ? `<ul class="gvcl">${extra.fotosCli.slice(0, 8).map((f, i) => `<li${i >= 4 ? ' class="hidden md:block"' : ""}><img src="${esc(f.image)}" alt="${esc(f.caption || pick(lg, "Cliente da Gasparotto Viajes", "Cliente de Gasparotto Viajes", "Gasparotto Viajes customer"))}" loading="lazy" decoding="async"></li>`).join("")}</ul><a class="gvcl-more" href="/clientes/">${esc(pick(lg, "Ver todas as fotos de clientes", "Ver todas las fotos de clientes", "See all customer photos"))}</a>` : "";
  const gSec = extra.gBlock || cli ? `<section id="avaliacoes" data-fx="up" class="tw-wrap mt-16 scroll-mt-24"><h2 class="m-0 mb-6 font-display text-h3 font-semibold text-ink">${esc(pick(lg, "Quem viajou com a gente", "Quienes viajaron con nosotros", "Travelers who went with us"))}</h2>${extra.gBlock || ""}${cli}</section>` : "";
  const qd5 = bk.enabled ? `<div data-qdays="5" class="gv-qd" hidden><p>${esc(pick(lg, "Que dia?", "¿Qué día?", "Which day?"))}</p><div></div><a href="#pedir" data-bk-open>${esc(pick(lg, "Ver outras datas", "Ver otras fechas", "See other dates"))}</a></div>` : "";
  // El paquete que trae este mismo servicio, con el ahorro que muestra su propia ficha (precio anterior = suma de los servicios por separado).
  const pk = kindOf(p) === "paquete" ? null : extra.inBundles.find((x) => priceCents(x.price) > 0), pkOld = pk ? priceCents(pk.price_old) : 0, pkSave = pk ? pkOld - priceCents(pk.price) : 0;
  const pkBox = pk ? `<a href="/paquetes/${esc(pk.slug)}/" data-rec="k:${p.id}:${pk.id}" data-track="paquete-en-tarjeta" class="gvs-pk"><span>${esc(pkSave > 0 ? pick(lg, "Combine e pague menos", "Combiná y pagá menos", "Combine and save") : pick(lg, "Também em pacote", "También en paquete", "Also in a package"))}</span><b>${esc(pk.title)}</b><small>${esc(pick(lg, "Inclui este passeio", "Incluye este paseo", "Includes this tour"))} · ${esc(pk.price)} ${esc(unitLabel(pk, L))}${pkSave > 0 ? ` · ${esc(pick(lg, "economize", "ahorrás", "save"))} ${esc(money(pkSave / 100))}` : ""}</small></a>` : "";
  const card = `<div class="gvs" data-q>${ribbon}<div class="gvs-in"><div class="gvs-p">${priceHtml(p, L, true)}${pct ? `<span class="gvs-off">-${pct}%</span>` : ""}</div>${saveLine}${qOpts}${qd5}${qPax}${qKids}${qTotal}<a href="#pedir" data-bk-open data-q-cta data-next-l="${esc(pick(lg, "Continuar", "Continuar", "Continue"))}" class="tw-btn tw-btn--primary gvs-cta"><span>${esc(TR.book)}</span><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>${pkBox}<ul class="gvs-t">${ticks.map((t) => `<li>${TICK}<span>${esc(t)}</span></li>`).join("")}</ul><p class="gvs-proof">${esc(TR.proof)}</p>${gCard}<a href="${esc(waFor(p))}" data-gv-wa="${esc(p.title)}" target="_blank" rel="noopener" class="gvs-wa">${esc(TR.ask)}</a></div></div>`;
  // Compra arriba, junto al título: precio, botón y 3 garantías (antes en la PC había que bajar hasta la tarjeta y en el celular
  // el precio solo estaba en la barra de abajo). Abre la misma ventana de reserva (#pedir).
  // Próximas fechas con lugar: ficha.js las dibuja con lo que ya pidió el calendario del formulario (sin otra lectura de la base).
  const QD = pick(lg, { q: "Quando você quer ir?", o: "Ver outras datas", t: "Amanhã" }, { q: "¿Cuándo querés ir?", o: "Ver otras fechas", t: "Mañana" }, { q: "When would you like to go?", o: "See other dates", t: "Tomorrow" });
  const qDays = (n) => (bk.enabled ? `<div data-qdays="${n}" data-tomorrow="${esc(QD.t)}" class="gv-qd" hidden><p>${esc(QD.q)}</p><div></div><a href="#pedir" data-bk-open>${esc(QD.o)}</a></div>` : "");
  const heroBuy = `<div data-fx="hero" class="gvh-buy"><div class="gvh-buy-r"><div class="gvh-buy-p">${priceHtml(p, L, true)}${pct ? `<span class="gvs-off">-${pct}%</span>` : ""}</div><a href="#pedir" data-bk-open data-track="reservar-arriba" class="tw-btn tw-btn--primary gvh-buy-cta"><span>${esc(TR.book)}</span><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></div>${qDays(3)}${pkBox}${ticks.length ? `<ul class="gvh-buy-t">${ticks.slice(0, 3).map((t) => `<li>${TICK}<span>${esc(t)}</span></li>`).join("")}</ul>` : ""}</div>`;
  // Franja de beneficios debajo de la galería: lo que nos diferencia, bien visible antes de leer la ficha.
  const BI = { star: '<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>' };
  const benef = [
    isBest && ["star", TR.best, saveBox ? `${TR.box}: ${boxP} · ${TR.save} ${money(saveBox)}` : TR.bestP, true],
    (payPix || payMp) && ["shield", TR.pix, payMp ? (payPix ? "En pesos con Mercado Pago, o en reales con Pix" : "En pesos, con tarjeta o dinero en Mercado Pago") : pick(lg, "Você paga em reais, sem surpresas", "Pagás en reales, sin sorpresas", "You pay in Brazilian reais, no surprises")],
    bk.enabled && ["bolt", TR.inst, pick(lg, `Seguramos sua vaga por ${holdMinutes(env)} minutos, sem cobrar nada`, `Te guardamos el lugar ${holdMinutes(env)} minutos, sin cobrar nada`, `We hold your spot for ${holdMinutes(env)} minutes, free of charge`)],
    ["chat", TR.lang, TR.proof],
  ].filter(Boolean);
  const benefits = `<ul class="gvben">${benef.map(([ic, t, d, hi]) => `<li${hi ? ' class="is-hi"' : ""}><span class="gvben-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="${ic === "star" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${BI[ic]}</svg></span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></li>`).join("")}</ul>`;
  // Ventana de reserva: en PC se abre centrada sobre la ficha; en el celular, como hoja a pantalla completa (public/assets/ficha.js).
  // Sin JavaScript queda como bloque normal debajo de la tarjeta.
  const modal = `<div data-bk class="gvbk"><div class="gvbk-back" data-bk-close></div><div class="gvbk-panel" role="dialog" aria-modal="true" aria-labelledby="gvbk-t"><div class="gvbk-top"><div class="min-w-0"><p class="gvbk-k">${esc(L.formTitle)}</p><p id="gvbk-t" class="gvbk-t">${esc(p.title)}</p></div><button type="button" data-bk-close class="gvbk-x" aria-label="${esc(TR.close)}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="gvbk-body">${lead}</div></div></div>`;

  const body = `<div class="tw tw-page bg-white">
<link rel="stylesheet" href="${asset("ficha.css")}"><link rel="stylesheet" href="${asset("options.css")}"><link rel="stylesheet" href="${asset("gallery.css")}"><link rel="stylesheet" href="${asset("google.css")}">
<div class="tw-wrap">
${crumb}
<div class="gvcols">
<article class="gvart min-w-0">
<header class="gvh">
${kindOf(p) === "paquete" ? `<p data-fx="hero" class="gvh-k">${esc(K.paquete)}${partsOf(p).length ? ` · ${esc(K.includesN(extra.parts.length || partsOf(p).length))}` : ""}</p>` : ""}
<h1 data-fx="hero" class="gvh-t">${esc(p.title)}</h1>
${p.excerpt ? `<p data-fx="hero" class="gvh-e">${esc(p.excerpt)}</p>` : ""}
${gLine}
${quickRow}
${heroBuy}
</header>
${F.ga}
${benefits}
${F.top}
${videoBlock(p, "mt-10")}
${optSection}
${F.inc}
${p.content ? `<section data-fx="up" class="mt-16"><h2 class="m-0 mb-6 font-display text-h3 font-semibold text-ink">${esc(L.about)}</h2><div data-more data-more-l="${pick(lg, "Ler mais", "Leer más", "Read more")}" data-less-l="${pick(lg, "Ler menos", "Leer menos", "Read less")}" class="tw-prose">${sanitizeHtml(p.content)}</div></section>` : ""}
${F.st}${bundle}${opts.length ? "" : F.tb}${F.pl}${F.fq}${inB}
</article>
<aside class="gv-aside lg:sticky lg:top-24">${card}${modal}</aside>
</div>
</div>
${gSec}
${notas}
${rel}
${bar}
<script src="${asset("ficha.js")}" defer></script>
</div>`;
  return renderPage(shellHtml, { env,
    title: tituloConPrecio(SEO.title, baseP, L.lang),
    desc,
    body,
    canonical,
    image: shareImgs[0] || image,
    images: shareImgs,
    imageAlt: p.image_alt || p.title,
    ogType: "website",
    // Píxel de Meta: qué paquete se está viendo (ViewContent) con el mismo id que el catálogo (/meta-catalogo.csv) para los anuncios dinámicos.
    metaExtra: `<script>window.__GVP=${JSON.stringify({ id: p.slug, name: p.title, value: Number(parsePrice(cheapestOption(opts)?.price || p.price)) || 0, currency: priceCurrency(env, cheapestOption(opts)?.price || p.price) }).replace(/</g, "\\u003c")}</script>`,
    ld: ldScript(packageLd(env, p, { url: canonical, desc, image, images: shareImgs, listing: cat, lang: L.lang, times: timesOf(p).map((r) => r[0]), kind: kindOf(p), options: opts })) + (F.ld ? ldScript(F.ld) : ""),
  });
}
