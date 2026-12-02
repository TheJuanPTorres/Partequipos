/**
 * MONACO SIN SESIÓN, CON LA CSP REAL DEL PANEL (2026-12-02, #648).
 *
 *   npm run qa:monaco-sin-sesion -- <preview>
 *
 * En `/admin/login` (la única pantalla del panel sin sesión, con la MISMA CSP aplicada) carga
 * Monaco como lo hace el campo propio (`CampoMonaco`): `loader.js` de `/panel-monaco/<versión>/vs`,
 * `require.config` con esa ruta y `vs/editor/editor.main`. Crea un editor HTML y otro CSS, escribe
 * y mide que colorean. Falla si se pide algo a un CDN, si hay infracciones de la CSP o si el
 * editor no se crea. Necesita navegador: con el turno de MEDICION.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { instalarDerivacion } from "../../src/lib/preview/derivacion.mjs";

// La versión declarada exacta (la misma que `src/lib/panel/monaco.ts`, lo vigila su prueba).
const MONACO_VERSION = JSON.parse(readFileSync("package.json", "utf8")).dependencies[
  "monaco-editor"
];
function cargarPlaywright() {
  const bins = (process.env.PATH || "").split(path.delimiter).filter((p) => /_npx/.test(p));
  for (const bin of bins) {
    try {
      return createRequire(path.join(bin, "..", "x.js"))("playwright-core");
    } catch {
      /* siguiente */
    }
  }
  throw new Error("No encuentro playwright-core. Ejecuta: npm run qa:monaco-sin-sesion -- <url>");
}

const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!/^https:\/\/partequipos-[a-z0-9]+-thejuanptorres-projects\.vercel\.app$/.test(base))
  throw new Error("Uso: npm run qa:monaco-sin-sesion -- https://partequipos-<id>-….vercel.app");
const { origin } = new URL(base);
const vs = `/panel-monaco/${MONACO_VERSION}/vs`;

const { chromium } = cargarPlaywright();
const navegador = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const fallos = [];
try {
  const contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
  await instalarDerivacion(contexto, origin, process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "");
  const pagina = await contexto.newPage();
  const pedidas = [];
  pagina.on("request", (r) => {
    const u = new URL(r.url());
    pedidas.push(u.origin === origin ? `mismo-origen${u.pathname}` : `${u.origin}${u.pathname}`);
  });
  const consolaCsp = [];
  pagina.on("console", (m) => {
    if (/Content[- ]Security[- ]Policy|Refused to/i.test(m.text()))
      consolaCsp.push(m.text().slice(0, 200));
  });
  await contexto.addInitScript(() => {
    window.__violaciones = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      window.__violaciones.push(`${e.effectiveDirective} ← ${e.blockedURI} (${e.disposition})`),
    );
  });
  const r = await pagina.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
  const csp = r?.headers()["content-security-policy"] ?? "";
  console.error(`/admin/login: HTTP ${r?.status()} · CSP aplicada: ${csp ? "sí" : "NO"}`);
  if (!csp) fallos.push("la página no lleva la CSP aplicada");

  const resultado = await pagina.evaluate(async (ruta) => {
    await new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = `${ruta}/loader.js`;
      s.onload = ok;
      s.onerror = () => mal(new Error("loader.js no cargó"));
      document.body.appendChild(s);
    });
    const req = window.require;
    req.config({ paths: { vs: ruta } });
    await new Promise((ok, mal) => req(["vs/editor/editor.main"], ok, mal));
    const crear = (lenguaje, valor) => {
      const div = document.createElement("div");
      div.style.cssText = "width:600px;height:200px";
      document.body.prepend(div);
      const ed = window.monaco.editor.create(div, { value: valor, language: lenguaje });
      ed.setPosition({ lineNumber: 1, column: 1 });
      ed.trigger("qa", "type", { text: "<!-- QA -->\n" });
      return div;
    };
    const html = crear("html", '<section class="x"><h2>Hola</h2></section>');
    const css = crear("css", ".x { color: red; }");
    await new Promise((ok) => setTimeout(ok, 2500));
    const colores = (div) =>
      new Set(
        [...div.querySelectorAll(".view-line span span")]
          .filter((s) => s.textContent.trim())
          .map((s) => getComputedStyle(s).color),
      ).size;
    return {
      monaco: Boolean(window.monaco?.editor),
      htmlColores: colores(html),
      cssColores: colores(css),
      escrito: html.textContent.includes("QA"),
    };
  }, vs);
  console.error(`Monaco: ${JSON.stringify(resultado)}`);
  if (!resultado.monaco) fallos.push("Monaco no se cargó");
  if (resultado.htmlColores < 2) fallos.push("HTML en un solo color");
  if (resultado.cssColores < 2) fallos.push("CSS en un solo color");
  if (!resultado.escrito) fallos.push("no se pudo escribir");

  const violaciones = [...new Set(await pagina.evaluate(() => window.__violaciones))];
  const cdn = pedidas.filter((p) => /jsdelivr|unpkg|cdnjs/.test(p));
  const monaco = [
    ...new Set(pedidas.filter((p) => p.includes("panel-monaco")).map((p) => p.split("/vs/")[1])),
  ];
  console.error(
    `Peticiones de Monaco (${monaco.length}): ${monaco.slice(0, 8).join(", ")}${monaco.length > 8 ? "…" : ""}`,
  );
  console.error(`A un CDN: ${cdn.length ? cdn.join(", ") : "ninguna"}`);
  console.error(`Infracciones de CSP: ${violaciones.length ? violaciones.join(" | ") : "ninguna"}`);
  if (consolaCsp.length) console.error(`Consola: ${consolaCsp.join(" | ")}`);
  if (cdn.length) fallos.push("se pidió algo a un CDN");
  if (violaciones.length) fallos.push(`${violaciones.length} infracciones de CSP`);
  await pagina.screenshot({ path: path.join(os.tmpdir(), "monaco-sin-sesion.png") });
} finally {
  await navegador.close();
}
if (fallos.length) throw new Error(`Monaco sin sesión: ${fallos.join("; ")}`);
console.error("Monaco sin sesión: todo en verde.");
