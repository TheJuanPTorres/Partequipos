/**
 * LA LANDING DE PRUEBA DE LOS WIDGETS EN PANTALLA (tanda 28, tarea 2), SIN SESIÓN.
 *
 *   npm run qa:landing-widgets -- <preview> [ruta]   (por defecto /prueba-t28-landing/)
 *
 * A 1440 y a 390, una vista cada vez y cerrando el contexto entre una y otra:
 * - captura de la página entera (en `Desktop\partequipos-cierre\capturas\landing-widgets-…`);
 * - SIN la cabecera ni el pie del sitio, CON «Saltar al contenido», el WhatsApp flotante y la línea
 *   mínima con © y la política de datos; el formulario real está;
 * - los dos widgets: iframe con `sandbox="allow-scripts"` exacto, `loading="lazy"` y `title`, su
 *   ruta con la CSP propia y `noindex`, y el alto ajustado por mensaje;
 * - AISLAMIENTO en los iframes reales: dentro de cada uno, `document.cookie`, `parent.document`,
 *   `fetch("/api/marcas/")` y `window.open` fallan;
 * - ninguna infracción de la CSP en la página ni desbordamiento horizontal.
 * Sale con 1 si algo falla. Navegador: con el turno de MEDICION.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { instalarDerivacion } from "../../src/lib/preview/derivacion.mjs";

function cargarPlaywright() {
  const bins = (process.env.PATH || "").split(path.delimiter).filter((p) => /_npx/.test(p));
  for (const bin of bins) {
    try {
      return createRequire(path.join(bin, "..", "x.js"))("playwright-core");
    } catch {
      /* siguiente */
    }
  }
  throw new Error("No encuentro playwright-core. Ejecuta: npm run qa:landing-widgets -- <url>");
}

const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!/^https:\/\/partequipos-[a-z0-9]+-thejuanptorres-projects\.vercel\.app$/.test(base))
  throw new Error(
    "Uso: npm run qa:landing-widgets -- https://partequipos-<id>-….vercel.app [ruta]",
  );
const ruta = process.argv[3] ?? "/prueba-t28-landing/";
const { origin } = new URL(base);
const salida = path.join(
  os.homedir(),
  "Desktop",
  "partequipos-cierre",
  "capturas",
  `landing-widgets-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}`,
);
fs.mkdirSync(salida, { recursive: true });

const VISTAS = [
  { nombre: "1440", viewport: { width: 1440, height: 900 }, movil: false },
  { nombre: "390", viewport: { width: 390, height: 844 }, movil: true },
];

const { chromium } = cargarPlaywright();
const navegador = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const fallos = [];
const hallazgos = [];
const bien = (cond, que, vista) => {
  console.error(`${cond ? "✓" : "✗"} [${vista}] ${que}`);
  if (!cond) fallos.push(`[${vista}] ${que}`);
};

try {
  for (const v of VISTAS) {
    const contexto = await navegador.newContext({
      viewport: v.viewport,
      isMobile: v.movil,
      hasTouch: v.movil,
      locale: "es-CO",
    });
    await instalarDerivacion(contexto, origin, process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "");
    await contexto.addInitScript(() => {
      window.__violaciones = [];
      document.addEventListener("securitypolicyviolation", (e) =>
        window.__violaciones.push(`${e.effectiveDirective} ← ${e.blockedURI}`),
      );
    });
    const pagina = await contexto.newPage();
    const cabecerasWidget = [];
    pagina.on("response", (r) => {
      if (r.url().includes("/widget/"))
        cabecerasWidget.push({
          ruta: new URL(r.url()).pathname,
          estado: r.status(),
          csp: r.headers()["content-security-policy"] ?? "",
          robots: r.headers()["x-robots-tag"] ?? "",
        });
    });
    const r = await pagina.goto(`${base}${ruta}`, { waitUntil: "load" });
    bien(r?.status() === 200, `la página responde 200 (${r?.status()})`, v.nombre);
    // Los iframes son lazy: se recorre la página para que carguen y se ajusten.
    await pagina.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((ok) => setTimeout(ok, 150));
      }
      window.scrollTo(0, 0);
    });
    await pagina.waitForTimeout(3000);

    const marco = await pagina.evaluate(() => {
      const visible = (el) => Boolean(el) && getComputedStyle(el).display !== "none";
      const cabeceras = [...document.querySelectorAll("header")];
      const pies = [...document.querySelectorAll("footer")];
      return {
        cabeceraVisible: cabeceras.some(visible),
        piesVisibles: pies.filter(visible).map((f) => f.textContent.trim().slice(0, 120)),
        salto: Boolean(document.querySelector('a[href="#contenido"]')),
        whatsapp: Boolean(document.querySelector('a[href*="wa.me"]')),
        formulario: Boolean(document.querySelector("form")),
        desborde: document.documentElement.scrollWidth - window.innerWidth,
        iframes: [...document.querySelectorAll("iframe")].map((f) => ({
          src: new URL(f.src).pathname,
          sandbox: f.getAttribute("sandbox"),
          loading: f.getAttribute("loading"),
          title: f.getAttribute("title"),
          alto: f.offsetHeight,
          ancho: f.offsetWidth,
        })),
      };
    });
    hallazgos.push({ vista: v.nombre, marco, cabecerasWidget });
    bien(!marco.cabeceraVisible, "sin la cabecera del sitio", v.nombre);
    bien(
      marco.piesVisibles.length === 1 &&
        /©/.test(marco.piesVisibles[0]) &&
        /tratamiento de datos/i.test(marco.piesVisibles[0]),
      `solo la línea mínima del pie: ${JSON.stringify(marco.piesVisibles)}`,
      v.nombre,
    );
    bien(marco.salto, "«Saltar al contenido» sigue", v.nombre);
    bien(marco.whatsapp, "el WhatsApp sigue", v.nombre);
    bien(marco.formulario, "el formulario real está", v.nombre);
    bien(marco.desborde <= 0, `sin desbordamiento horizontal (${marco.desborde} px)`, v.nombre);
    bien(marco.iframes.length === 2, `dos widgets (${marco.iframes.length})`, v.nombre);
    for (const f of marco.iframes) {
      bien(
        f.sandbox === "allow-scripts" && f.loading === "lazy" && Boolean(f.title),
        `${f.src}: sandbox, lazy y title`,
        v.nombre,
      );
    }
    const cuenta = marco.iframes.find((f) => f.src.includes("cuenta-atras"));
    const carrusel = marco.iframes.find((f) => f.src.includes("carrusel"));
    bien(
      cuenta && cuenta.alto !== 140,
      `la cuenta atrás ajustó su alto (${cuenta?.alto} px)`,
      v.nombre,
    );
    bien(
      carrusel && carrusel.alto !== 240,
      `el carrusel ajustó su alto (${carrusel?.alto} px)`,
      v.nombre,
    );
    for (const c of cabecerasWidget.filter((x) => x.estado === 200)) {
      bien(
        c.csp.includes("sandbox allow-scripts") &&
          c.csp.includes("default-src 'none'") &&
          c.csp.includes("connect-src 'none'") &&
          /noindex/.test(c.robots),
        `${c.ruta}: CSP propia y noindex`,
        v.nombre,
      );
    }

    // Aislamiento dentro de los iframes reales.
    for (const frame of pagina.frames().filter((f) => f.url().includes("/widget/"))) {
      const nombre = new URL(frame.url()).pathname;
      const intento = await frame.evaluate(async () => {
        const r = {};
        try {
          r.cookie = document.cookie;
        } catch (e) {
          r.cookie = `ERROR ${e.name}`;
        }
        try {
          r.padre = parent.document.title;
        } catch (e) {
          r.padre = `ERROR ${e.name}`;
        }
        try {
          const x = await fetch("/api/marcas/", { credentials: "include" });
          r.api = `HTTP ${x.status}`;
        } catch (e) {
          r.api = `ERROR ${e.name}`;
        }
        try {
          r.ventana = window.open("/abierto") ? "ABIERTA" : "null";
        } catch (e) {
          r.ventana = `ERROR ${e.name}`;
        }
        r.texto = document.body.innerText.replace(/\s+/g, " ").slice(0, 80);
        return r;
      });
      hallazgos.push({ vista: v.nombre, widget: nombre, intento });
      bien(
        String(intento.cookie).startsWith("ERROR") &&
          String(intento.padre).startsWith("ERROR") &&
          String(intento.api).startsWith("ERROR") &&
          intento.ventana !== "ABIERTA",
        `${nombre} aislado: ${JSON.stringify({ ...intento, texto: undefined })}`,
        v.nombre,
      );
    }
    const violaciones = await pagina.evaluate(() => window.__violaciones);
    bien(
      violaciones.length === 0,
      `sin infracciones de CSP en la página (${violaciones.join(" | ")})`,
      v.nombre,
    );
    await pagina.screenshot({ path: path.join(salida, `landing-${v.nombre}.png`), fullPage: true });
    console.error(`  captura: landing-${v.nombre}.png`);
    await contexto.close();
  }
} finally {
  await navegador.close();
  fs.writeFileSync(path.join(salida, "hallazgos.json"), JSON.stringify(hallazgos, null, 2));
  console.error(`Capturas y hallazgos en ${salida}`);
}
if (fallos.length) throw new Error(`Landing de widgets: ${fallos.length} fallos.`);
console.error("Landing de widgets: todo en verde.");
