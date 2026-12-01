/**
 * SUITE DE ACEPTACIÓN contra un PREVIEW (tanda 27, t7). Ejecutor propio, sin dependencias en
 * `package.json`: corre los flujos de `flujos-web.mjs` y `flujos-panel.mjs` UNO A UNO (un
 * navegador por flujo, que se cierra al acabar) y deja los resultados en el formato de Allure.
 *
 *   npm run aceptacion -- <url del preview> [ids…]        (p. ej. W01 W04, o «web», «panel»)
 *   npm run aceptacion:informe                            (Allure Report 3 → entregables\allure\)
 *
 * - Solo contra un preview del proyecto. La única excepción es el flujo de redirecciones, que
 *   mide el sitio publicado y solo con GET (en un preview no funcionan, CLAUDE.md §10.22).
 * - El secreto de derivación va solo al origen del preview (`derivacion.mjs`) y nunca al informe.
 * - Lo que escribe en el preview lleva «QA-» y lo dice el flujo.
 * - Resultados FUERA del repositorio: `Desktop\partequipos-cierre\entregables\allure-results\`
 *   (otra carpeta con `ACEPTACION_SALIDA`). Cada corrida AÑADE; el informe junta lo que haya.
 * - Con navegador: hace falta el turno de MEDICION.
 */
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import {
  fetchAlPreview,
  instalarDerivacion,
  origenDePreview,
} from "../../src/lib/preview/derivacion.mjs";
import {
  FalloDeComprobacion,
  FlujoOmitido,
  propiedadesDeEntorno,
  resultadoAllure,
  resumenDe,
  sinSecretos,
} from "../../src/lib/qa/allureResultados.mjs";
import { FLUJOS_PANEL } from "./flujos-panel.mjs";
import { FLUJOS_WEB } from "./flujos-web.mjs";

const decir = (texto) => process.stdout.write(`${texto}\n`);

// `playwright-core` lo trae `npx -p`, como en `scripts/qa/revision-panel.mjs`.
function cargarPlaywright() {
  const bins = (process.env.PATH || "").split(path.delimiter).filter((p) => /_npx/.test(p));
  for (const bin of bins) {
    try {
      return createRequire(path.join(bin, "..", "x.js"))("playwright-core");
    } catch {
      /* siguiente */
    }
  }
  throw new Error("No encuentro playwright-core: lánzalo con `npm run aceptacion -- <preview>`.");
}

const base = (process.argv[2] ?? "").replace(/\/$/, "");
const origen = origenDePreview(base);
if (!origen) {
  console.error("✗ Uso: npm run aceptacion -- <url de un PREVIEW del proyecto> [ids…]");
  process.exit(1);
}
const secreto = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
if (!secreto) {
  console.error("✗ Falta el token de la protección: ejecútalo con `npm run aceptacion`.");
  process.exit(1);
}

const TODOS = [...FLUJOS_WEB, ...FLUJOS_PANEL];
const pedidos = process.argv.slice(3).map((a) => a.trim());
const elegidos = TODOS.filter(
  (f) =>
    pedidos.length === 0 ||
    pedidos.includes(f.id) ||
    pedidos.includes(f.grupo.toLowerCase()) ||
    (pedidos.includes("web") && f.grupo !== "Panel"),
);
if (elegidos.length === 0) {
  console.error(`✗ Ningún flujo casa con: ${pedidos.join(" ")}`);
  process.exit(1);
}

const salida =
  process.env.ACEPTACION_SALIDA ||
  path.join(os.homedir(), "Desktop", "partequipos-cierre", "entregables", "allure-results");
fs.mkdirSync(salida, { recursive: true });

const git = (...args) => spawnSync("git", args, { encoding: "utf8" }).stdout?.trim() ?? "";
const entorno = {
  Preview: new URL(origen).hostname,
  "Commit local": git("rev-parse", "--short", "HEAD"),
  Rama: git("rev-parse", "--abbrev-ref", "HEAD"),
  Fecha: new Date().toISOString(),
  Navegador: "Chrome instalado (playwright-core 1.63.0)",
  Node: process.version,
};

const resultados = [];

for (const flujo of elegidos) {
  const uuid = randomUUID();
  const pasos = [];
  const adjuntos = [];
  const erroresDeConsola = [];
  let navegador = null;
  let contexto = null;
  let pagina = null;
  let vistaActual = "";

  const adjuntar = (nombre, contenido, tipo, extension) => {
    const fichero = `${uuid}-${adjuntos.length + 1}-attachment.${extension}`;
    fs.writeFileSync(path.join(salida, fichero), contenido);
    adjuntos.push({ nombre, fichero, tipo });
  };

  const ctx = {
    origen,
    /** El dominio publicado: SOLO lectura, SOLO GET. */
    publicado: "https://partequipos.vercel.app",
    get pagina() {
      return pagina;
    },
    erroresDeConsola,
    async paso(nombre, fn) {
      const paso = { nombre, inicio: Date.now(), fin: 0 };
      pasos.push(paso);
      try {
        return await fn();
      } catch (error) {
        paso.error = error;
        throw error;
      } finally {
        paso.fin = Date.now();
      }
    },
    comprobar(condicion, mensaje) {
      if (!condicion) throw new FalloDeComprobacion(mensaje);
    },
    omitir(motivo) {
      throw new FlujoOmitido(motivo);
    },
    /** Abre una ruta del preview. Cambiar de ancho abre un contexto nuevo. */
    async abrir(ruta, { ancho = 1440, alto = 900, movil = false } = {}) {
      const vista = `${ancho}x${alto}${movil ? "m" : ""}`;
      if (!navegador) {
        navegador = await cargarPlaywright().chromium.launch({
          executablePath:
            process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
          headless: true,
        });
      }
      if (vista !== vistaActual) {
        await contexto?.close();
        contexto = await navegador.newContext({
          viewport: { width: ancho, height: alto },
          isMobile: movil,
          hasTouch: movil,
          locale: "es-CO",
        });
        await instalarDerivacion(contexto, origen, secreto);
        pagina = await contexto.newPage();
        pagina.on("console", (m) => {
          if (m.type() === "error") erroresDeConsola.push(m.text().slice(0, 200));
        });
        vistaActual = vista;
      }
      const respuesta = await pagina.goto(`${origen}${ruta}`, {
        waitUntil: "domcontentloaded",
        timeout: 90_000,
      });
      await pagina.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
      return respuesta;
    },
    /** Petición al preview sin navegador; no sigue redirecciones. */
    pedir: (ruta, opciones) => fetchAlPreview(`${origen}${ruta}`, origen, secreto, opciones),
    async captura(nombre) {
      if (pagina) adjuntar(nombre, await pagina.screenshot(), "image/png", "png");
    },
    texto(nombre, contenido) {
      adjuntar(nombre, sinSecretos(contenido, [secreto]), "text/plain", "txt");
    },
    /** Un comando del propio repositorio (humo, panel:revision): su salida va de adjunto. */
    ejecutar(etiqueta, comando, args, variables = {}) {
      const r = spawnSync(comando, args, {
        encoding: "utf8",
        env: { ...process.env, ...variables },
        shell: process.platform === "win32",
        timeout: 14 * 60_000,
      });
      const texto = `${r.stdout ?? ""}\n${r.stderr ?? ""}`.trim();
      ctx.texto(`salida de ${etiqueta}`, texto.slice(-12_000));
      return { codigo: r.status ?? 1, salida: texto };
    },
    secreto,
  };

  const inicio = Date.now();
  let error;
  try {
    await flujo.correr(ctx);
  } catch (e) {
    error = e;
  }
  try {
    await ctx.captura(error ? "captura al fallar" : "captura final");
  } catch {
    /* sin página no hay captura */
  }
  await navegador?.close().catch(() => {});

  const resultado = resultadoAllure({
    uuid,
    id: flujo.id,
    nombre: flujo.nombre,
    grupo: flujo.grupo,
    descripcion: flujo.descripcion,
    inicio,
    fin: Date.now(),
    pasos,
    adjuntos,
    parametros: { preview: entorno.Preview, commit: entorno["Commit local"] },
    error,
    secretos: [secreto],
  });
  fs.writeFileSync(path.join(salida, `${uuid}-result.json`), JSON.stringify(resultado, null, 2));
  resultados.push(resultado);
  const marca = { passed: "✓", failed: "✗", broken: "✗", skipped: "–" }[resultado.status];
  const detalle = resultado.statusDetails?.message
    ? ` — ${resultado.statusDetails.message.split("\n")[0].slice(0, 220)}`
    : "";
  decir(`${marca} ${flujo.id} ${flujo.nombre} [${resultado.status}]${detalle}`);
}

fs.writeFileSync(path.join(salida, "environment.properties"), propiedadesDeEntorno(entorno));
const resumen = resumenDe(resultados);
decir(
  `\n${resumen.total} flujos: ${resumen.passed} pasan, ${resumen.failed} fallan, ` +
    `${resumen.broken} rotos, ${resumen.skipped} omitidos. Resultados en ${salida}`,
);
process.exitCode = resumen.codigo;
