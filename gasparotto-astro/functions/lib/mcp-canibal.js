// Conector de Claude: control de canibalización (dos notas que responden la misma búsqueda de Google y se quitan lugar entre sí).
// Compara el tema de cada nota (dirección + título) con palabras equivalentes, intención (comer, dormir, llegar…) y destino. Es una alarma,
// no un veredicto: marca los pares a mirar y quien escribe decide si una misma persona quedaría conforme con cualquiera de las dos.
// Calibrado el 2/1/2027 con las 497 notas del blog y las búsquedas reales de Search Console.
const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const set = (s) => new Set(s.split(" "));

export const ALTA = 0.7, IGUAL = 0.85, MEDIA = 0.42; // ALTA: frena la creación (se puede explicar la diferencia). IGUAL: casi idénticas, frena la publicación en lote. MEDIA: temas cercanos, hay que mirar.

// No dicen de qué trata la nota (Buenos Aires es el lugar por defecto de todo el blog).
const NADA = set("a o as os e de da do das dos em no na nos nas um uma para por pra com sem que se ao aos ou mais menos muito seu sua minha meu sao ser ter tem ja nao sim ate entre sobre desde saindo la el los las del y buenos aires ba argentina argentino argentinos argentinas portenho portenha portena porteno br brasil brasileiros brasileiro viagem viajar ano todo cada real verdade posso pode precisa capital");
// Dicen poco: aparecen en notas de cualquier tema.
const FLOJAS = set("guia completo definitivo dica preco horario visita visitar ingresso entrada data como onde qual quando quanto quanta quantas melhor vale pena fazer ver conhecer lugar opcao passeio historia funciona ir chegar escolher tudo bairro cidade perto hoje vez primeira gratis levar");
const ZONA = set("rio janeiro bariloche mendoza ushuaia calafate patagonia chalten santiago chile iguacu iguazu foz catarata cataratas puerto montevideu colonia sacramento uruguai tigre delta parana plata lujan");
const BARRIO = set("palermo recoleta madero telmo san boca centro belgrano retiro abasto");
const peso = (w) => (FLOJAS.has(w) ? 0.15 : ZONA.has(w) ? 0.2 : BARRIO.has(w) ? 0.45 : 1);
// Distintas palabras para buscar lo mismo.
const IGUALES = new Map(Object.entries({
  hospedar: "hoteis hotel hospedagem ficar", comer: "restaurante restaurantes almoco jantar gastronomico gastronomia comida comidas", levar: "trazer", roupa: "mala bagagem roupas vestir",
  comprar: "compras loja lojas", vinicola: "bodegas vinicolas", vinho: "vinhos", economico: "barato baratos baratas economizar", clima: "temperatura epoca mes meses", degustacao: "degustar",
  estadio: "estadios bombonera monumental", voo: "voos passagens aereas", balada: "boates", secreto: "segredos secretos escondidos", parrilla: "parrillas carne carnes asado churrasco churrascaria",
  dinheiro: "dolar cambio pagar pix pesos", seguranca: "perigoso perigosa", crianca: "familia filhos criancas", transporte: "metro uber taxi", documento: "documentos passaporte rg", chip: "esim internet celular",
  romantico: "casal romanticos mel lua", neve: "neva", pizzaria: "pizza pizzarias", cafe: "cafes", sorvete: "heladerias", cerveja: "cervejarias",
}).flatMap(([a, l]) => l.split(" ").map((w) => [w, a])));
const FRASES = [[/\bbate volta\b|\b(passeio|viagem) de (um|1) dia\b/g, " batevolta "], [/\bcomo (ir|chegar)\b/g, " comollegar "], [/\be seguro\b|\bseguro viajar\b/g, " seguranca "]];
const INTENCION = [["comer", /\b(onde comer|restaurante|comida|gastronom|almoco|parrilla)/], ["dormir", /\b(onde ficar|hote(l|is)|hosped|airbnb|dormir)/], ["comprar", /\b(comprar|compras|outlet|shopping)/], ["llegar", /\b(como (ir|chegar)|onibus|aeroporto|voos?|passagens)/],
  ["clima", /\b(clima|epoca|mes a mes|roupa|mala|neva|no (inverno|verao))/], ["costo", /\b(quanto custa)/], ["elegir", /( ou | x )/]];
// Otro destino es otra búsqueda. Sin destino = Buenos Aires.
const DESTINOS = [["rio", /\brio de janeiro\b|\b[nd]o rio\b|cristo redentor|pao de acucar|maracana|\blapa\b/], ["bariloche", /bariloche/], ["mendoza", /mendoza/], ["ushuaia", /ushuaia|beagle|terra do fogo/], ["calafate", /calafate|perito moreno|patagoni/], ["chalten", /chalten/],
  ["santiago", /santiago|\bchile\b/], ["iguazu", /iguacu|iguazu|cataratas|\bfoz\b/], ["montevideo", /montevid/], ["colonia", /\bcolonia\b/], ["uruguay", /uruguai(?!a)/], ["tigre", /\btigre\b|\bdelta\b/], ["punta", /punta del este/], ["laplata", /(?<!mar de)\bla plata\b/], ["lujan", /lujan/], ["areco", /areco/], ["campanopolis", /campanopolis/]];
const raiz = (w) => (w.length > 4 ? w.replace(/(oes|aes)$/, "ao").replace(/ns$/, "m").replace(/([rz])es$/, "$1").replace(/s$/, "") : w);

function temaDe(slug, title, cola, destino) {
  const s = fold(slug).replace(/-/g, " "), [cab, ...resto] = fold(title).split(/[:?(]/), t = new Map(), todo = `${s} ${fold(title)}`;
  const suma = (txt, k) => {
    for (const [r, x] of FRASES) txt = txt.replace(r, x);
    for (let w of txt.split(/[^a-z0-9]+/)) {
      if (!w || NADA.has(w) || /^20\d\d$/.test(w)) continue;
      w = IGUALES.get(w) || raiz(w); w = IGUALES.get(w) || w;
      if (w.length < 2 && !/\d/.test(w)) continue;
      t.set(w, Math.max(t.get(w) || 0, k * peso(w)));
    }
  };
  suma(s, 1); suma(cab, 1); suma(resto.join(" "), cola); // lo que va después de los dos puntos suele ser un detalle
  return { t, dias: (todo.match(/\b(\d{1,2}) dias?\b/) || [])[1] || "", intencion: INTENCION.filter(([, r]) => r.test(`${s} ${cab}`)).map(([n]) => n), dest: destino };
}
// Cada nota tiene uno o dos temas: el del título visible y el del título para Google cuando es otro. Se comparan por separado: mezclados
// se diluyen, y el de Google es el que de verdad compite ("O que trazer da Argentina: quantos vinhos e alfajores?" se pisaba con la nota del vino).
export function huella({ slug, title, seo_title }) {
  const todo = `${fold(slug).replace(/-/g, " ")} ${fold(title)} ${fold(seo_title)}`, dest = DESTINOS.filter(([, r]) => r.test(todo)).map(([n]) => n).join("+");
  return [temaDe(slug, title, 0.35, dest), ...(seo_title && fold(seo_title) !== fold(title) ? [temaDe("", seo_title, 0.7, dest)] : [])];
}
const palabras = (h) => new Set(h.flatMap((x) => [...x.t.keys()]));
// Las palabras raras pesan más que las que están en muchas notas.
export function indice(notas) {
  const h = notas.map(huella), df = new Map();
  for (const x of h) for (const w of palabras(x)) df.set(w, (df.get(w) || 0) + 1);
  return { h, idf: (w) => Math.log(1 + Math.max(50, h.length) / (1 + (df.get(w) || 0))) };
}
function comparar(a, b, idf) {
  let com = 0, ta = 0, tb = 0, fuerte = false;
  for (const [w, k] of a.t) { const v = idf(w), kb = b.t.get(w); ta += k * v; if (kb) { const m = Math.min(k, kb); com += m * v; if (m >= 0.35) fuerte = true; } }
  for (const [w, k] of b.t) tb += k * idf(w);
  const mismo = a.dest === b.dest;
  if (!com || (!fuerte && !(mismo && a.dest))) return 0;
  let s = com / (ta + tb - com) + 0.15 * (com / Math.min(ta, tb));
  if (!mismo) s *= 0.4;
  if (a.dias && b.dias && a.dias !== b.dias) s *= 0.5;
  const ia = a.intencion, ib = b.intencion;
  if (ia.length && ib.length && !ia.some((x) => ib.includes(x))) s *= 0.55; else if (!ia.length !== !ib.length) s *= 0.85;
  return Math.min(1, s);
}
export const parecido = (x, y, idf) => { let m = 0; for (const a of x) for (const b of y) m = Math.max(m, comparar(a, b, idf)); return m; };
const nivel = (s) => (s >= ALTA ? "misma búsqueda" : s >= MEDIA ? "tema muy cercano" : "tema vecino");
const slugDe = (t) => fold(t).replace(/[^a-z0-9]+/g, "-");

// Notas más parecidas a una idea o a una nota. lista = [{ id, slug, title, … }]
export function parecidas(nota, lista, min = MEDIA, max = 6) {
  const otras = lista.filter((p) => !nota.id || p.id !== nota.id), ix = indice(otras), h = huella({ ...nota, slug: nota.slug || slugDe(nota.title) });
  return otras.map((p, i) => ({ p, s: parecido(h, ix.h[i], ix.idf) })).filter((x) => x.s >= min).sort((x, y) => y.s - x.s).slice(0, max);
}
export const leerTemas = async (db) => (await db.prepare("SELECT id, slug, title, seo_title, published, publish_date FROM posts").all()).results;

// Subtítulos de una nota que ya contestan el tema: así se pisan casi todas las notas del blog, no por el título.
const fuertes = (t, idf) => [...t.t].filter(([, k]) => k >= 0.35).map(([w, k]) => [w, k * idf(w)]);
function secciones(tema, html, idf) {
  const pide = tema.map((t) => fuertes(t, idf)).filter((l) => l.length);
  return [...new Set([...String(html || "").matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)].map((m) => m[1].replace(/<[^>]*>/g, "").trim()))].filter((t) => {
    const h = temaDe("", t.replace(/[:?(]/g, " "), 1, "").t;
    return pide.some((l) => l.reduce((n, [w, v]) => n + (h.has(w) ? v : 0), 0) / l.reduce((n, [, v]) => n + v, 0) >= 0.6);
  }).slice(0, 4);
}
// Las dos palabras que más distinguen un título, como están escritas (con tildes, sin la "s" del plural), para buscarlas dentro de los textos.
function claves(titulo, idf) {
  return [...new Set(String(titulo).toLowerCase().split(/[^\p{L}\d]+/u))].filter((w) => w.length > 3).map((w) => [w.replace(/s$/, ""), fuertes(temaDe("", w, 1, ""), idf)[0]?.[1] || 0])
    .filter(([, v]) => v).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([w]) => w);
}

const REGLA = "Regla: una búsqueda, una nota. Son la misma si a una persona que busca eso le sirve igual cualquiera de las dos. 'misma búsqueda': no crear otra, mejorar la que ya está. 'tema muy cercano' o una sección que ya lo contesta: se puede, si la nueva responde otra pregunta; en la nota general dejar dos líneas y un enlace a la específica.";

// a.tema o a.id → qué hay ya sobre eso. Sin nada → los pares de todo el blog que conviene mirar.
export async function canibalizacion(db, a, site, state) {
  const all = await leerTemas(db), dir = (p) => `${site}/blog/${p.slug}/`, ficha = (p) => ({ id: p.id, titulo: p.title, estado: state(p), direccion: dir(p) });
  const own = a.id ? all.find((p) => p.id === Number(a.id)) : null;
  if (a.id && !own) return { error: "No existe una nota con ese id." };
  const tema = String(a.tema || "").trim();
  if (own || tema) {
    const nota = own || { title: tema, slug: slugDe(tema) }, top = parecidas(nota, all, 0.12, 12), ix = indice(all), h = huella(nota), cl = claves(nota.seo_title || nota.title, ix.idf);
    // Además de las de título parecido, las que más nombran el tema adentro.
    const [txt, mas, pk] = await Promise.all([
      db.prepare("SELECT id, content FROM posts WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(top.map((x) => x.p.id))).all(),
      cl.length ? db.prepare(`SELECT id, content FROM posts WHERE ${cl.map(() => "instr(lower(content), ?) > 0").join(" AND ")} ORDER BY length(content) - length(replace(lower(content), ?, '')) DESC LIMIT 15`).bind(...cl, cl[0]).all() : { results: [] },
      db.prepare("SELECT id, slug, title FROM packages WHERE published=1").all(),
    ]);
    const html = new Map([...mas.results, ...txt.results].map((x) => [x.id, x.content])), en = new Set(top.map((x) => x.p.id));
    for (const x of mas.results) { const p = all.find((y) => y.id === x.id); if (!en.has(x.id) && p && p !== own) top.push({ p, s: 0 }); }
    const notas = top.map(({ p, s }) => ({ ...ficha(p), nivel: nivel(s), parecido: Math.round(s * 100), secciones_que_ya_lo_responden: secciones(h, html.get(p.id), ix.idf) }))
      .filter((n) => n.parecido >= 30 || n.secciones_que_ya_lo_responden.length).slice(0, 8);
    const s = top[0]?.s || 0, sec = notas.some((n) => n.secciones_que_ya_lo_responden.length);
    return {
      tema: nota.title, conclusion: s >= ALTA ? "Ya hay una nota para esta búsqueda: conviene mejorarla en vez de sumar otra." : s >= MEDIA || sec ? "Hay notas que tocan esto: mirá las de abajo y asegurate de que respondan otra pregunta." : "Libre: no encontré notas que respondan esto.",
      notas, productos_del_tema: parecidas({ title: nota.title, slug: nota.slug }, pk.results, 0.25, 4).map(({ p }) => ({ titulo: p.title, enlace_interno: `/paquetes/${p.slug}/` })), como_decidir: REGLA,
    };
  }
  // Todo el blog: solo se comparan notas que comparten una palabra con peso, así no hay que cruzar las 120.000 combinaciones.
  const lista = a.incluir_borradores === false ? all.filter((p) => p.published) : all, ix = indice(lista), por = new Map(), par = new Map();
  ix.h.forEach((h, i) => { for (const w of new Set(h.flatMap((t) => fuertes(t, ix.idf).map(([x]) => x)))) (por.get(w) || por.set(w, []).get(w)).push(i); });
  for (const l of por.values()) for (let x = 0; x < l.length; x++) for (let y = x + 1; y < l.length; y++) { const k = l[x] * 1e5 + l[y]; if (!par.has(k)) par.set(k, parecido(ix.h[l[x]], ix.h[l[y]], ix.idf)); }
  const top = [...par].filter(([, s]) => s >= MEDIA).sort((x, y) => y[1] - x[1]);
  const vis = new Map((await db.prepare("SELECT path, SUM(n) n FROM page_views WHERE path >= '/blog/' AND path < '/blog0' AND day >= date('now','-30 days') GROUP BY path").all()).results.map((x) => [x.path, x.n]));
  const con = (p) => ({ ...ficha(p), visitas_30_dias: vis.get(`/blog/${p.slug}/`) || 0 }), lim = Math.min(100, Math.max(1, Number(a.limite) || 40));
  return { notas_comparadas: lista.length, pares: top.length, misma_busqueda: top.filter(([, s]) => s >= ALTA).length, lista: top.slice(0, lim).map(([k, s]) => ({ nivel: nivel(s), parecido: Math.round(s * 100), notas: [con(lista[Math.floor(k / 1e5)]), con(lista[k % 1e5])] })), como_decidir: REGLA };
}
