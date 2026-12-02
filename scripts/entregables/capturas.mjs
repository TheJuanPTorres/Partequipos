/**
 * Capturas del capítulo «Repuestos: añadir un modelo» (entregables), contra un PREVIEW.
 *
 *   npm run entregables:capturas -- <url-del-preview>
 *
 * Reutiliza lo de `panel:revision`: la cuenta de editor la lee el propio script de
 * `.env.editor-preview.local` (nunca se imprime), el token de la protección solo va
 * al origen del preview (`derivacion.mjs`) y se niega con producción.
 *
 * - Escritorio 1440 × 900 a 2x y móvil 390 a 2x. Nombres estables: `repuestos-modelo-NN-….png`.
 * - Los recuadros y números se dibujan aquí (no a mano) y se quitan después de cada captura.
 * - SOLO filas de prueba: el modelo se llama `QA-entregables-modelo`, sin datos reales. Si ya existe
 *   una de una pasada anterior, la reutiliza; borrarla es de un editor con permiso de borrado
 *   (o `npm run preview:ejecutar -- …` con un script de limpieza), nunca de este script.
 * - Salida: `<ENTREGABLES_SALIDA | ~/Desktop/partequipos-cierre/entregables>/capturas/`.
 * - Navegador: Chrome instalado (otra ruta con `CHROME_PATH`).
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
  throw new Error("No encuentro playwright-core. Ejecuta: npm run entregables:capturas -- <url>");
}
const { chromium } = cargarPlaywright();

const decir = (t) => process.stdout.write(`${t}\n`);
const fallar = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};

// Cada pasada crea su propio modelo, con nombre único (los scripts no borran: borrar lo decide JP).
const ahora = new Date();
const dos = (n) => String(n).padStart(2, "0");
const sello = `${ahora.getUTCFullYear()}${dos(ahora.getUTCMonth() + 1)}${dos(ahora.getUTCDate())}-${dos(ahora.getUTCHours())}${dos(ahora.getUTCMinutes())}`;
const NOMBRE = "QA-entregables-modelo";
const MARCA = "Bobcat";
const TIPO = "Miniexcavadora";
const nombreUsado = `${NOMBRE}-${sello}`;
const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!base) fallar("Uso: npm run entregables:capturas -- <url del preview>");
const { hostname, origin } = new URL(base);
if (
  hostname === "partequipos.vercel.app" ||
  !/^partequipos-[a-z0-9-]+\.vercel\.app$/.test(hostname)
) {
  fallar(`Solo contra un preview del proyecto (*.vercel.app), no «${hostname}».`);
}
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
if (!bypass) fallar("Falta el token de la protección: ejecútalo con npm run entregables:capturas.");

const cuenta = {};
const ficheroCuenta = path.resolve(".env.editor-preview.local");
if (!fs.existsSync(ficheroCuenta)) fallar("Falta .env.editor-preview.local en la raíz del repo.");
for (const linea of fs.readFileSync(ficheroCuenta, "utf8").split(/\r?\n/)) {
  const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (m) cuenta[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
}
const claves = Object.keys(cuenta);
const claveCorreo = claves.find((c) => /EMAIL|CORREO|USUARIO|USER/i.test(c));
const claveClave = claves.find((c) => /PASS|CONTRASE|CLAVE/i.test(c));
if (!claveCorreo || !claveClave || !cuenta[claveCorreo] || !cuenta[claveClave]) {
  fallar("No encuentro correo y contraseña en el fichero de la cuenta.");
}

const salida = path.join(
  process.env.ENTREGABLES_SALIDA ??
    path.join(os.homedir(), "Desktop", "partequipos-cierre", "entregables"),
  "capturas",
);
fs.mkdirSync(salida, { recursive: true });

/** Dibuja recuadros rojos con número sobre los elementos dados, captura y los quita. */
async function capturar(pagina, nombre, marcas = [], opciones = {}) {
  await pagina.evaluate(
    (lista) => {
      lista.forEach(({ caja, n }) => {
        const d = document.createElement("div");
        d.setAttribute("data-entregable", "1");
        d.style.cssText = `position:absolute;left:${caja.x - 4}px;top:${caja.y - 4}px;width:${caja.w + 8}px;height:${caja.h + 8}px;border:3px solid #e5242d;border-radius:6px;z-index:2147483646;pointer-events:none`;
        const b = document.createElement("div");
        b.textContent = String(n);
        b.style.cssText =
          "position:absolute;left:-14px;top:-14px;width:26px;height:26px;border-radius:50%;background:#e5242d;color:#fff;font:700 14px/26px Arial;text-align:center";
        d.appendChild(b);
        document.body.appendChild(d);
      });
    },
    await Promise.all(
      marcas.map(async ({ loc, n }) => {
        const caja = await loc.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
        });
        return { caja, n };
      }),
    ),
  );
  await pagina.screenshot({ path: path.join(salida, `${nombre}.png`), ...opciones });
  await pagina.evaluate(() =>
    document.querySelectorAll("[data-entregable]").forEach((e) => e.remove()),
  );
  decir(`✓ ${nombre}.png`);
}

const navegador = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  // --- Panel, escritorio 1440 × 900 a 2x ---
  const ctx = await navegador.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    locale: "es-CO",
  });
  await instalarDerivacion(ctx, origin, bypass);
  await ctx.addCookies([{ name: "payload-theme", value: "light", url: origin }]);
  const p = await ctx.newPage();
  await p.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
  await p.locator('input[name="email"]').fill(cuenta[claveCorreo]);
  await p.locator('input[name="password"]').fill(cuenta[claveClave]);
  await Promise.all([
    p.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 30_000 }),
    p.locator('button[type="submit"]').click(),
  ]);

  // 01 · lista de Modelos
  await p.goto(`${base}/admin/collections/modelos-repuesto`, { waitUntil: "networkidle" });
  // 1 = el título de la lista, 2 = el botón «Crear», 3 = el buscador. Si alguno no está visible, se dice.
  const visibles = [];
  for (const [loc, n] of [
    [p.locator("h1").first(), 1],
    [p.getByRole("link", { name: /^Crear$/ }).first(), 2],
    [p.locator('input[type="text"]').first(), 3],
  ]) {
    if (await loc.isVisible().catch(() => false)) visibles.push({ loc, n });
    else decir(`· sin recuadro ${n}: elemento no visible`);
  }
  await capturar(p, "repuestos-modelo-01-lista", visibles);

  // 02 · formulario vacío
  await p.goto(`${base}/admin/collections/modelos-repuesto/create`, { waitUntil: "networkidle" });
  await capturar(p, "repuestos-modelo-02-formulario", [{ loc: p.locator("#field-nombre"), n: 1 }]);

  // 03 · formulario completo (marca y tipo: la primera opción que haya)
  // Si ya hay filas de pasadas anteriores, un número al final evita el choque de nombre y dirección web.
  await p.locator("#field-nombre").fill(nombreUsado);
  // Los tipos que ofrece el panel dependen de la marca elegida: tras elegirla hay que esperar a que
  // se recarguen, o se coge un tipo de otra marca («El tipo … es de otra marca»).
  // Marca y tipo CONCRETOS que casan (los del ejemplo del capítulo), elegidos por su nombre.
  // Hay varios tipos con el mismo nombre (uno por marca) y la lista tarda en filtrarse por la marca
  // elegida. Se espera a que, con el nombre escrito, quede UNA sola opción: la de esa marca.
  const elegir = async (campo, texto) => {
    const opciones = p.locator(".rs__option").filter({ hasText: new RegExp(`^${texto}$`, "i") });
    for (let intento = 0; intento < 12; intento++) {
      await p.locator(`#field-${campo}`).click();
      await p.keyboard.type(texto);
      await p.waitForTimeout(1500);
      if ((await opciones.count()) === 1) {
        await opciones.first().click();
        return;
      }
      await p.keyboard.press("Escape");
      await p.waitForTimeout(1000);
    }
    fallar(
      `«${texto}» en «${campo}»: la lista no quedó con una sola opción (¿no existe o no se filtra por la marca?).`,
    );
  };
  await elegir("marca", MARCA);
  await p.waitForLoadState("networkidle");
  await elegir("tipo", TIPO);
  await p.locator("#field-codigo").fill("QA-000");
  await p
    .locator("#field-descripcion")
    .fill("Modelo de prueba para el manual. No es una máquina real.");
  await capturar(
    p,
    "repuestos-modelo-03-completo",
    [
      { loc: p.locator("#field-nombre"), n: 1 },
      { loc: p.locator("#field-marca"), n: 2 },
      { loc: p.locator("#field-tipo"), n: 3 },
      { loc: p.locator("#field-codigo"), n: 4 },
      { loc: p.locator("#field-descripcion"), n: 5 },
    ],
    { fullPage: true },
  );

  // Guardar y comprobar el aviso (el paso 8 del capítulo)
  const guardar = async () => {
    await p.evaluate(() => window.scrollTo(0, 0));
    await p
      .getByRole("button", { name: /^Guardar$/ })
      .first()
      .click();
    // Guardado = la dirección pasa a /modelos-repuesto/<id> o aparece «Ver en el sitio»
    // (el aviso «creado correctamente» se cierra solo y no es fiable).
    return Promise.any([
      p.waitForURL(/\/collections\/modelos-repuesto\/\d+/, { timeout: 15_000 }),
      p
        .getByRole("link", { name: /Ver en el sitio/i })
        .first()
        .waitFor({ timeout: 15_000 }),
    ])
      .then(() => true)
      .catch(() => false);
  };
  const guardado = await guardar();
  if (!guardado) {
    // Diagnóstico: qué dice el panel y una captura del estado (sin datos reales: es la fila de prueba).
    const avisos = await p
      .locator(".Toastify, .field-error, .tooltip--show, [role='alert']")
      .allInnerTexts()
      .catch(() => []);
    decir(`· el guardado no confirmó. Avisos del panel: ${JSON.stringify(avisos)}`);
    await p.screenshot({ path: path.join(salida, "_depuracion-guardado.png"), fullPage: true });
  }
  if (!guardado)
    fallar("El modelo no se guardó (ver _depuracion-guardado.png y los avisos de arriba).");
  decir("✓ guardado con aviso");

  // Dirección pública del modelo: la que da «Ver en el sitio»
  const enlace = await p
    .getByRole("link", { name: /Ver en el sitio/i })
    .first()
    .getAttribute("href");
  if (!enlace) fallar("No encuentro «Ver en el sitio» en el modelo guardado.");
  const url = new URL(enlace, base).toString();

  // 04 · web, escritorio
  const web = await ctx.newPage();
  await web.goto(url, { waitUntil: "networkidle" });
  await capturar(web, "repuestos-modelo-04-web", [], { fullPage: false });
  await ctx.close();

  // 05 · web, móvil 390
  const movil = await navegador.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "es-CO",
  });
  await instalarDerivacion(movil, origin, bypass);
  const m = await movil.newPage();
  await m.goto(url, { waitUntil: "networkidle" });
  // Solo la parte de arriba: más abajo salen tarjetas con imágenes de prueba del preview.
  await capturar(m, "repuestos-modelo-05-web-movil", [], {
    clip: { x: 0, y: 0, width: 390, height: 620 },
  });
  await movil.close();
  const idFila = (p.url().match(/modelos-repuesto\/(\d+)/) ?? [])[1] ?? "desconocido";
  decir(
    `Listo. Capturas en ${salida}. Fila de prueba: «${nombreUsado}», id ${idFila} (apuntar para la lista de JP; no se borra aquí).`,
  );
} finally {
  await navegador.close();
}
