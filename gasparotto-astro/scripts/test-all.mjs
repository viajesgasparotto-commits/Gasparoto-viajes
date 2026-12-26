// Corre todas las pruebas "test:*" de package.json (una prueba nueva entra sola) y muestra solo lo que falla.
//   npm test              todas        npm test -- ia pix    solo las que contienen esos nombres
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const want = process.argv.slice(2);
const names = Object.keys(scripts).filter((n) => n.startsWith("test:") && (!want.length || want.some((w) => n.includes(w))));
const bad = [];
for (const n of names) {
  const t = Date.now(), r = spawnSync("npm", ["run", "-s", n], { encoding: "utf8", cwd: new URL("..", import.meta.url) });
  console.log(`${r.status === 0 ? "✓" : "✗"} ${n} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
  if (r.status !== 0) { bad.push(n); console.log((r.stdout + r.stderr).split("\n").slice(-25).join("\n")); }
}
console.log(bad.length ? `\nFallaron ${bad.length} de ${names.length}: ${bad.join(", ")}` : `\nTodo OK: ${names.length} pruebas`);
process.exit(bad.length || !names.length ? 1 : 0);
