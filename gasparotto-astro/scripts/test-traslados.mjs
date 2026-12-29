// Traslados: página propia por ciudad, precios por tramo, fuera de los listados de paseos y ofrecidos después de reservar.
// Uso: npm run test:traslados
import assert from "node:assert/strict";
import { esTraslado, sinTraslados, tramos, trasladoPara, trasladosBody } from "../functions/lib/traslados.js";
import { perfilar } from "../functions/lib/recomendar.js";

const q = (l, o = "") => l.map((c, i) => [i + 1, c, o]);
const aep = { id: 1, slug: "transfer-aep", title: "Transfer Privativo – AEP", category: "buenos-aires", subcategory: "traslados", price: "R$ 145", booking_enabled: 1, meta: JSON.stringify({ kind: "servicio", qty: q(["R$ 145", "R$ 145", "R$ 145", "R$ 145", "R$ 205", "R$ 205"]) }) };
const rio = { id: 2, slug: "transfer-in-rio", title: "Transfer IN no Rio", category: "rio-de-janeiro", price: "R$ 350,00", booking_enabled: 1, meta: JSON.stringify({ options: [["Regular – por pessoa", "R$ 350,00"], ["Privativo – total do veículo", "R$ 353,34"]], qty: q(["R$ 353,34", "R$ 353,34"], "Privativo – total do veículo") }) };
const tango = { id: 3, slug: "tango", title: "Tango Porteño", category: "buenos-aires", subcategory: "shows-de-tango", price: "R$ 210", booking_enabled: 1, meta: "{}" };
const pack = { id: 4, slug: "pacotes-traslados-bariloche", title: "Pacotes de passeios e traslados", category: "bariloche", price: "R$ 293", booking_enabled: 1, meta: JSON.stringify({ kind: "paquete", parts: [] }) };
const packTr = { id: 5, slug: "pacote-rio", title: "Pacote Rio", category: "rio-de-janeiro", price: "R$ 1000", booking_enabled: 1, meta: JSON.stringify({ kind: "paquete", parts: ["transfer-in-rio"] }) };
const cristo = { id: 6, slug: "cristo", title: "Cristo Redentor", category: "rio-de-janeiro", price: "R$ 400", booking_enabled: 1, meta: "{}" };
const all = [aep, rio, tango, pack, packTr, cristo];

assert.ok(!esTraslado({ title: "Jantar com traslado", meta: "{}" })); assert.deepEqual(all.filter(esTraslado).map((x) => x.id), [1, 2], "ni un tango con traslado ni un paquete son un traslado");
assert.deepEqual(sinTraslados(all).map((x) => x.id), [3, 4, 5, 6]); assert.deepEqual(sinTraslados([aep]), [aep], "una categoría solo de traslados no queda vacía");
assert.deepEqual(tramos(aep, "pt-BR"), [["1 a 4 pessoas", "R$ 145", "preço total"], ["5 a 6 pessoas", "R$ 205", "preço total"]]);
assert.deepEqual(tramos(rio, "es"), [["Compartido", "R$ 350,00", "por persona"], ["Privado, 1 a 2 personas", "R$ 353,34", "precio total"]]);
const h = trasladosBody([rio, aep], [{ kind: "packages", slug: "buenos-aires", label: "Buenos Aires" }, { kind: "packages", slug: "rio-de-janeiro", label: "Rio de Janeiro" }], "pt-BR");
assert.ok(h.indexOf('id="buenos-aires"') < h.indexOf('id="rio-de-janeiro"') && h.includes("/paquetes/transfer-aep/#pedir")); assert.equal(trasladosBody([], [], "pt-BR"), "");
const list = perfilar(all);
assert.deepEqual(trasladoPara(tango, list), { zona: "buenos-aires", price: "R$ 145" }); assert.equal(trasladoPara(cristo, list).zona, "rio-de-janeiro");
assert.equal(trasladoPara(aep, list), null); assert.equal(trasladoPara(packTr, list), null, "si el paquete ya lo trae, no se ofrece"); assert.equal(trasladoPara(pack, list), null);
console.log("✓ traslados: cuáles son, precios por tramo, página por ciudad y oferta después de reservar");
