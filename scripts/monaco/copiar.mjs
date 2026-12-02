/**
 * Copia `node_modules/monaco-editor/min/vs` a `public/panel-monaco/<versión>/vs` para que el
 * editor de código del panel se sirva desde nuestro origen (ver `src/lib/panel/monaco.ts`).
 * Corre antes de `next build` y de `next dev`. La carpeta está en `.gitignore`.
 *
 * Falla (código 1) si la versión instalada no es la declarada EXACTA en `package.json`: el
 * panel pediría una ruta que no existe y los editores se quedarían vacíos.
 */
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const raiz = process.cwd();
const leer = (p) => JSON.parse(readFileSync(path.join(raiz, p), "utf8"));

const declarada = leer("package.json").dependencies?.["monaco-editor"];
const instalada = leer("node_modules/monaco-editor/package.json").version;
if (declarada !== instalada) {
  throw new Error(
    `[monaco] package.json declara monaco-editor ${declarada} y está instalada ${instalada}. ` +
      "Tiene que ser una versión exacta e igual (src/lib/panel/monaco.ts).",
  );
}

const origen = path.join(raiz, "node_modules/monaco-editor/min/vs");
if (!existsSync(path.join(origen, "loader.js"))) {
  throw new Error(`[monaco] ${origen} no tiene loader.js: el cargador no podría arrancar.`);
}
const carpeta = path.join(raiz, "public/panel-monaco");
rmSync(carpeta, { recursive: true, force: true });
cpSync(origen, path.join(carpeta, instalada, "vs"), { recursive: true });
process.stdout.write(`[monaco] ${instalada} copiada a public/panel-monaco/${instalada}/vs
`);
