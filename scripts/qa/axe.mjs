/**
 * Comprobación automática de accesibilidad con axe-core (informe de pruebas, §2.4).
 *
 *   npx -y -p playwright-core@1.63.0 -p axe-core@4.14.1 node scripts/qa/axe.mjs <sitio> <carpeta> [ruta…]
 *
 * Solo LEE: abre cada página sin sesión, le pasa axe con las reglas de WCAG 2.1 A y AA y anota
 * las infracciones. Una página cada vez y con un navegador nuevo por página, que se cierra al
 * acabar (la memoria del equipo es escasa). No envía formularios ni guarda el HTML.
 *
 * `AXE_VISTAS=1440,390` (por defecto, las dos). Sin rutas, las 14 plantillas principales.
 * Escribe `axe.json` y `axe.md` en la carpeta, que va FUERA del repositorio. Sale con 1 si hay
 * alguna infracción. Va con el turno de MEDICION.
 *
 * Límite: axe detecta una parte de los fallos de WCAG (los que se pueden comprobar con reglas);
 * que no encuentre ninguno no equivale a cumplir WCAG 2.1 AA.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { instalarDerivacion, origenDePreview } from "../../src/lib/preview/derivacion.mjs";

/**
 * Busca un paquete en las carpetas de npx y, si no está, en el proyecto. npx no instala en su
 * carpeta un paquete que el proyecto ya tiene en esa versión: axe-core llega por las reglas de
 * accesibilidad de ESLint.
 */
function requerir(paquete) {
  const bins = (process.env.PATH || "").split(path.delimiter).filter((p) => /_npx/.test(p));
  const candidatos = [
    ...bins.map((bin) => createRequire(path.join(bin, "..", "x.js"))),
    createRequire(import.meta.url),
  ];
  for (const req of candidatos) {
    try {
      req.resolve(paquete);
      return req;
    } catch {
      /* siguiente */
    }
  }
  throw new Error(
    `No encuentro ${paquete}: lánzalo con npx -y -p playwright-core@1.63.0 -p axe-core@4.14.1`,
  );
}
const pw = requerir("playwright-core")("playwright-core");
const reqAxe = requerir("axe-core");
const fuenteAxe = fs.readFileSync(reqAxe.resolve("axe-core/axe.min.js"), "utf8");
const versionAxe = reqAxe("axe-core/package.json").version;
if (versionAxe !== "4.14.1") throw new Error(`axe-core ${versionAxe}: se esperaba la 4.14.1`);

/** Las plantillas principales: una página de cada una (las mismas de `desbordes.mjs`). */
const RUTAS = [
  "/",
  "/nosotros/",
  "/contactanos/",
  "/maquinaria-pesada/maquinaria-pesada-nueva/tipos/",
  "/maquinaria-pesada/maquinaria-pesada-nueva/marcas/case-construction/excavadoras/excavadora-case-construction-cx-130d-tier4/",
  "/maquinaria-pesada/maquinaria-pesada-usada/",
  "/maquinaria-pesada/maquinaria-pesada-usada/excavadoras/",
  "/maquinaria-pesada/maquinaria-pesada-usada/bulldozer/bulldozer-caterpillar-d3c-1996/",
  "/repuestos-maquinaria-pesada-colombia/",
  "/repuestos-maquinaria-pesada-colombia/repuestos-maquinaria-pesada-marcas/repuestos-para-maquinaria-pesada-hitachi-landcros/",
  "/lubricantes/",
  "/lubricantes/lubricantes-eni/",
  "/servicio-tecnico/",
  "/noticias/",
];
const ETIQUETAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const [base, carpeta, ...rutasArg] = process.argv.slice(2);
if (!base || !carpeta) throw new Error("Uso: axe.mjs <sitio> <carpeta> [ruta…]");
const origen = new URL(base).origin;
const raiz = path.resolve(import.meta.dirname, "../..");
const comparable = (p) => (process.platform === "win32" ? p.toLowerCase() : p);
if (comparable(path.resolve(carpeta)).startsWith(comparable(raiz)))
  throw new Error("La carpeta de salida va fuera del repositorio.");
const rutas = rutasArg.length > 0 ? rutasArg : RUTAS;
const vistas = (process.env.AXE_VISTAS?.split(",") ?? ["1440", "390"]).map((v) => Number(v.trim()));
const secreto = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";

fs.mkdirSync(carpeta, { recursive: true });
const ficheroJson = path.join(carpeta, "axe.json");
// Las tandas se acumulan: lo ya medido de otras rutas o vistas se conserva.
const previos = fs.existsSync(ficheroJson) ? JSON.parse(fs.readFileSync(ficheroJson, "utf8")) : [];
const resultados = previos.filter(
  (r) => !(r.origen === origen && rutas.includes(r.ruta) && vistas.includes(r.ancho)),
);

for (const ruta of rutas) {
  for (const ancho of vistas) {
    const movil = ancho < 768;
    const navegador = await pw.chromium.launch({
      executablePath:
        process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true,
    });
    const fila = { origen, ruta, ancho, axe: versionAxe, estado: 0, infracciones: [], error: "" };
    try {
      const contexto = await navegador.newContext({
        viewport: { width: ancho, height: movil ? 844 : 900 },
        isMobile: movil,
        hasTouch: movil,
        locale: "es-CO",
      });
      if (origenDePreview(origen)) await instalarDerivacion(contexto, origen, secreto);
      const pagina = await contexto.newPage();
      const respuesta = await pagina.goto(origen + ruta, { waitUntil: "load", timeout: 60_000 });
      fila.estado = respuesta?.status() ?? 0;
      await pagina.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
      // Recorre la página para que se pinte lo que carga al acercarse, y vuelve arriba.
      await pagina.evaluate(async () => {
        const alto = document.documentElement.scrollHeight;
        for (let y = 0; y < alto; y += 600) {
          window.scrollTo(0, y);
          await new Promise((ok) => setTimeout(ok, 120));
        }
        window.scrollTo(0, 0);
      });
      await pagina.waitForTimeout(800);
      await pagina.evaluate(fuenteAxe);
      const informe = await pagina.evaluate(
        (etiquetas) =>
          window.axe.run(document, {
            runOnly: { type: "tag", values: etiquetas },
            resultTypes: ["violations", "incomplete"],
          }),
        ETIQUETAS,
      );
      fila.infracciones = informe.violations.map((v) => ({
        regla: v.id,
        gravedad: v.impact,
        ayuda: v.help,
        criterios: v.tags.filter((t) => /^wcag\d/.test(t) && !ETIQUETAS.includes(t)),
        nodos: v.nodes.length,
        ejemplos: v.nodes.slice(0, 3).map((n) => ({
          selector: n.target.join(" "),
          motivo: (n.failureSummary ?? "").split("\n").slice(1, 3).join(" ").trim().slice(0, 240),
        })),
      }));
      fila.porRevisar = informe.incomplete.map((v) => ({ regla: v.id, nodos: v.nodes.length }));
    } catch (error) {
      fila.error = String(error instanceof Error ? error.message : error)
        .split("\n")[0]
        .slice(0, 200);
    } finally {
      await navegador.close();
    }
    resultados.push(fila);
    const total = fila.infracciones.reduce((n, v) => n + v.nodos, 0);
    process.stdout.write(
      `${fila.error ? "!" : total ? "✗" : "✓"} ${String(ancho).padEnd(5)} ${ruta}  ${
        fila.error || `HTTP ${fila.estado} · ${fila.infracciones.length} reglas, ${total} nodos`
      }\n`,
    );
    fs.writeFileSync(ficheroJson, JSON.stringify(resultados, null, 2));
  }
}

const porRegla = new Map();
for (const r of resultados)
  for (const v of r.infracciones) {
    const x = porRegla.get(v.regla) ?? { ...v, nodos: 0, paginas: new Set() };
    x.nodos += v.nodos;
    x.paginas.add(r.ruta);
    porRegla.set(v.regla, x);
  }
const md = [
  `# axe-core ${versionAxe} — ${origen}`,
  "",
  `Reglas: ${ETIQUETAS.join(", ")}. Medidas: ${resultados.length} (${new Set(resultados.map((r) => r.ruta)).size} páginas).`,
  "",
  "## Por regla",
  "",
  "| Regla | Gravedad | Criterios | Nodos | Páginas | Qué es |",
  "| --- | --- | --- | --- | --- | --- |",
  ...[...porRegla.values()]
    .sort((a, b) => b.nodos - a.nodos)
    .map(
      (v) =>
        `| ${v.regla} | ${v.gravedad} | ${v.criterios.join(", ")} | ${v.nodos} | ${v.paginas.size} | ${v.ayuda} |`,
    ),
  "",
  "## Por página",
  "",
  "| Página | Ancho | HTTP | Infracciones |",
  "| --- | --- | --- | --- |",
  ...resultados.map(
    (r) =>
      `| ${r.ruta} | ${r.ancho} | ${r.estado} | ${
        r.error
          ? `ERROR: ${r.error}`
          : r.infracciones.map((v) => `${v.regla} (${v.nodos})`).join(", ") || "ninguna"
      } |`,
  ),
  "",
  "## Ejemplos",
  "",
  ...resultados.flatMap((r) =>
    r.infracciones.flatMap((v) =>
      v.ejemplos.map(
        (e) => `- ${r.ruta} · ${r.ancho} · ${v.regla}: \`${e.selector}\` — ${e.motivo}`,
      ),
    ),
  ),
  "",
];
fs.writeFileSync(path.join(carpeta, "axe.md"), md.join("\n"));
const conFallo = resultados.filter((r) => r.error || r.infracciones.length > 0).length;
process.stdout.write(
  `\n${conFallo === 0 ? "✓" : "✗"} ${conFallo} de ${resultados.length} medidas con infracciones o error. Detalle en ${carpeta}\n`,
);
if (conFallo > 0) process.exitCode = 1;
