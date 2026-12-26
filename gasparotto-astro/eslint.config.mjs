// npm run lint: variables perdidas o sin usar, claves repetidas y código que nunca corre. Sin reglas de estilo.
import globals from "globals";

const rules = {
  "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }], "no-undef": "error", "no-redeclare": "error", "no-dupe-keys": "error",
  "no-dupe-else-if": "error", "no-unreachable": "error", "no-self-assign": "error", "no-fallthrough": "error", "no-constant-condition": "error",
  "no-unsafe-finally": "error", "no-async-promise-executor": "error", "no-loss-of-precision": "error", "no-sparse-arrays": "error",
  "use-isnan": "error", "valid-typeof": "error", "no-empty": ["error", { allowEmptyCatch: true }],
};
export default [
  { ignores: ["dist/**", ".astro/**", ".wrangler/**", "public/assets/fx.js", "scripts/local/**"] },
  { files: ["functions/**/*.js", "scripts/**/*.mjs", "cron/**/*.js"], languageOptions: { ecmaVersion: 2024, sourceType: "module", globals: { ...globals.node, ...globals.serviceworker } }, rules },
  { files: ["public/assets/*.js"], languageOptions: { ecmaVersion: 2022, sourceType: "script", globals: globals.browser }, rules },
  // El panel declara "dirty" en window (cambios sin guardar) y usa nombres propios que coinciden con los del navegador (history, when).
  { files: ["public/admin/*.js"], languageOptions: { ecmaVersion: 2022, sourceType: "script", globals: { ...globals.browser, dirty: "writable", history: "off", when: "off" } }, rules },
];
