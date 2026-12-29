// Blog ↔ paseos: cada nota muestra paseos de su lugar y su tema, y cada ficha enlaza notas de su lugar. Páginas de destino con textos propios.
// Uso: npm run test:notas
import assert from "node:assert/strict";
import { notasPara, paraNota, temaDe } from "../functions/lib/notas.js";
import { perfilar } from "../functions/lib/recomendar.js";
import { landing, landingBody } from "../functions/lib/landing.js";
import { DESTINOS } from "../functions/lib/destinos.js";

let id = 0;
const p = (slug, category, subcategory = "", o = {}) => ({ id: ++id, slug, title: slug.replace(/-/g, " "), price: "R$ 200", category, subcategory, booking_enabled: 1, featured: 0, meta: "{}", ...o });
const list = perfilar([
  p("city-tour-clasico", "buenos-aires", "city-tour", { featured: 1 }), p("tango-porteno", "buenos-aires", "shows-de-tango"), p("passeio-tigre-delta-navegacao", "buenos-aires", "tigre-e-delta"),
  p("experiencia-boca-juniors", "buenos-aires", "boca-juniors-river-plate"), p("transfer-aeroparque", "buenos-aires", "traslados", { title: "Transfer AEP" }), p("tour-de-sabores-vinhos-e-parrilla", "buenos-aires", "passeios"),
  p("bodegas-e-oliveiras-mendoza", "mendoza"), p("alta-montanha-e-puente-del-inca-mendoza", "mendoza"), p("city-tour-mendoza-e-arredores", "mendoza"),
  p("circuito-chico-bariloche-regular-e-privativo", "bariloche"), p("el-chalten-full-day-saida-de-el-calafate", "el-chalten"), p("glaciar-perito-moreno-el-calafate", "el-calafate"), p("todo-glaciares-navegacao-em-el-calafate", "el-calafate"),
  p("colonia-del-sacramento", "colonia-del-sacramento"), p("reveillon-2027-no-catulo", "buenos-aires", "shows-de-tango", { meta: JSON.stringify({ facts: [["Data exclusiva", "31/12/2026"]] }) }),
]);
const de = (slug, hoy = "2026-12-29") => paraNota({ slug, title: slug.replace(/-/g, " ") }, list, null, hoy).map((x) => x.slug);

let r = de("vinicolas-em-mendoza"); assert.equal(r[0], "bodegas-e-oliveiras-mendoza"); assert.ok(r.every((s) => s.includes("mendoza")), "una nota de Mendoza no ofrece paseos de Buenos Aires");
r = de("buenos-aires-ou-mendoza"); assert.equal(r.filter((s) => s.includes("mendoza")).length, 2); assert.equal(r[2], "city-tour-clasico", "si compara dos ciudades, muestra de las dos");
assert.deepEqual(new Set(de("trilhas-em-el-chalten").slice(1)), new Set(["glaciar-perito-moreno-el-calafate", "todo-glaciares-navegacao-em-el-calafate"]), "si falta, completa con la ciudad vecina");
assert.equal(de("melhor-show-de-tango-em-buenos-aires")[0], "tango-porteno"); assert.equal(de("jogo-na-bombonera")[0], "experiencia-boca-juniors"); assert.equal(de("aeroparque-jorge-newbery-guia")[0], "transfer-aeroparque");
assert.equal(de("wine-bars-em-buenos-aires")[0], "tour-de-sabores-vinhos-e-parrilla"); assert.equal(de("bate-volta-colonia-del-sacramento-vale-a-pena")[0], "colonia-del-sacramento");
assert.equal(de("reveillon-em-buenos-aires")[0], "reveillon-2027-no-catulo"); assert.ok(!de("reveillon-em-buenos-aires", "2027-01-02").includes("reveillon-2027-no-catulo"), "pasada la fecha no se ofrece");
assert.ok(!de("melhor-show-de-tango-em-buenos-aires").includes("reveillon-2027-no-catulo"));
assert.equal(new Set(de("documentos-para-viajar-para-argentina")).size, 3);
console.log("✓ notas: paseos del lugar y tema de cada nota");

const nota = (i, slug) => { const { z, k } = temaDe(slug); return { id: i, slug, title: slug, z, k, w: slug.split("-") }; };
const idx = ["vinicolas-em-mendoza", "o-que-fazer-em-bariloche", "melhor-show-de-tango-em-buenos-aires", "alfajor-argentino", "alta-montanha-mendoza"].map((s, i) => nota(i + 1, s)), en = (s) => notasPara(list.find((x) => x.slug === s), idx).map((x) => x.slug);
assert.deepEqual(en("alta-montanha-e-puente-del-inca-mendoza"), ["alta-montanha-mendoza", "vinicolas-em-mendoza"]); assert.deepEqual(en("tango-porteno"), ["melhor-show-de-tango-em-buenos-aires"]); assert.deepEqual(en("colonia-del-sacramento"), []);
console.log("✓ fichas: notas del mismo lugar o tema");

for (const [slug, o] of Object.entries(DESTINOS)) for (const k of ["pt", "es", "en"]) {
  const P = o[k]({ n: 9, min: "R$ 186,67", max: "R$ 1.220" }), en = `${slug} ${k}`;
  assert.ok(P.title.length <= 55, `${en}: título de ${P.title.length}`); assert.ok(P.desc.length >= 100 && P.desc.length <= 160, `${en}: descripción de ${P.desc.length}`);
  assert.ok(P.pick.every(([s, t]) => /^[a-z0-9-]+$/.test(s) && t.includes(": ")) && P.faq.length >= 2, en);
  assert.ok(k === "pt" || !P.posts, `${en}: las notas están solo en portugués`);
}
const L = [{ id: 1, slug: "puerto-blest-e-cascata-los-cantaros-bariloche", title: "Puerto Blest", price: "R$ 443,34", meta: JSON.stringify({ options: [["Adulto", "R$ 883,34"], ["Criança", "R$ 443,34"], ["Privativo (TOTAL DO VEÍCULO)", "R$ 6000,00"]] }) }];
const P = landing("bariloche", "pt-BR", L, new Map([[1, L[0].slug]]));
assert.ok(P.lead.includes("a partir de R$ 883,34"), "ni la tarifa de niño ni el total del vehículo fijan el 'a partir de'"); assert.equal(P.pick.length, 1);
assert.ok(landingBody(P, L).includes("exceto onde diz"));
console.log("✓ destinos: títulos, descripciones y precios por adulto");
