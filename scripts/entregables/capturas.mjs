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
 * - Cada captura se RECORTA a la zona del paso (clip) y sale a 2x, legible al 100 %.
 * - Los nombres que se ven son ejemplos realistas («Excavadora Caterpillar 320D»). NO se guarda ni se crea
 *   ninguna fila (el editor no puede borrarlas): la captura de «Ver en el sitio» y la web son de un
 *   modelo real que ya existe.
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

const EJEMPLO = "Excavadora Caterpillar 320D";
const MARCA = "Caterpillar";
const TIPO = /^Excavadoras? · Caterpillar$/i;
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
          "position:absolute;left:-22px;top:-22px;width:26px;height:26px;border-radius:50%;background:#e5242d;color:#fff;font:700 14px/26px Arial;text-align:center";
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

  // 01 · menú Repuestos y lista de Modelos (zona: menú y cabecera de la lista)
  await p.goto(`${base}/admin/collections/modelos-repuesto`, { waitUntil: "networkidle" });
  // Con el menú lateral cerrado solo hay un botón de tres rayas: se abre y se espera a que termine
  // la transición. Los enlaces se buscan solo entre los VISIBLES (hay otros repetidos u ocultos).
  const visible = (selector) => p.locator(selector).filter({ visible: true }).first();
  const enlaceMenu = () => visible("#nav-modelos-repuesto");
  // Abierto = lo que hay en el centro del enlace «Modelos» ES el enlace (cerrado, lo tapa el contenido).
  const menuAbierto = async () => {
    await enlaceMenu()
      .scrollIntoViewIfNeeded({ timeout: 2000 })
      .catch(() => {});
    return enlaceMenu()
      .evaluate((el) => {
        const r = el.getBoundingClientRect();
        const arriba = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!arriba && el.contains(arriba);
      })
      .catch(() => false);
  };
  if (!(await menuAbierto())) {
    await p
      .getByRole("button", { name: /menú|menu|navegaci/i })
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(1500);
  }
  // «Modelos» está dentro del grupo Repuestos: si sigue sin verse, se despliega el grupo.
  if ((await enlaceMenu().count()) === 0) {
    await p
      .getByText("Repuestos", { exact: true })
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(800);
  }
  await enlaceMenu()
    .scrollIntoViewIfNeeded()
    .catch(() => {});
  await p.waitForTimeout(500);
  const visibles = [];
  let fondo = 460;
  for (const [loc, n] of [
    [enlaceMenu(), 1],
    [
      p
        .locator('a[href*="/collections/modelos-repuesto/create"], a[class*="create-new-button"]')
        .or(p.getByRole("link", { name: "Crear", exact: true }))
        .filter({ visible: true })
        .first(),
      2,
    ],
  ]) {
    const caja = await loc.boundingBox().catch(() => null);
    if (caja) {
      visibles.push({ loc, n });
      fondo = Math.max(fondo, Math.ceil(caja.y + caja.height + 20));
    } else decir(`· sin recuadro ${n}: elemento no visible`);
  }
  await capturar(p, "repuestos-modelo-01-lista", visibles, {
    clip: { x: 0, y: 0, width: 1000, height: Math.min(fondo, 900) },
  });

  // 02 · formulario vacío
  await p.goto(`${base}/admin/collections/modelos-repuesto/create`, { waitUntil: "networkidle" });
  // La zona se mide desde el campo «Nombre» (no depende de si el menú lateral está abierto).
  const cajaNombre = await p.locator("#field-nombre").boundingBox();
  const xForm = Math.max(0, Math.floor(cajaNombre.x) - 40);
  await capturar(p, "repuestos-modelo-02-formulario", [{ loc: p.locator("#field-nombre"), n: 1 }], {
    clip: { x: xForm, y: 100, width: 1440 - xForm, height: 560 },
  });
  // Ventana alta para ver el formulario entero sin capturar de página completa (la cabecera fija
  // se repetiría a mitad de la imagen).
  await p.setViewportSize({ width: 1440, height: 1500 });
  await p.waitForTimeout(800);

  // 03 · formulario completo, con un ejemplo realista
  await p.locator("#field-nombre").fill(EJEMPLO);
  // Hay varios tipos con el mismo nombre (uno por marca): se elige por su etiqueta «Tipo · Marca» y
  // se espera a que quede UNA sola opción.
  const elegir = async (campo, texto, consulta) => {
    const opciones = p.locator(".rs__option").filter({ hasText: texto });
    for (let intento = 0; intento < 12; intento++) {
      await p.locator(`#field-${campo}`).click();
      await p.keyboard.type(consulta);
      await p.waitForTimeout(1500);
      if ((await opciones.count()) === 1) {
        await opciones.first().click();
        return;
      }
      await p.keyboard.press("Escape");
      await p.waitForTimeout(1000);
    }
    fallar(
      `«${consulta}» en «${campo}»: la lista no quedó con una sola opción (¿no existe o no se filtra por la marca?).`,
    );
  };
  await elegir("marca", new RegExp(`^${MARCA}$`, "i"), MARCA);
  await p.waitForLoadState("networkidle");
  await elegir("tipo", TIPO, "Excavadora");
  await p.locator("#field-codigo").fill("320D");
  await p
    .locator("#field-descripcion")
    .fill(
      "Excavadora hidráulica de 20 toneladas, muy usada en obra civil y movimiento de tierras.",
    );
  // La captura empieza en las pestañas (Contenido, Fotos…): así la figura es más baja y legible.
  const cajaPestanas = await p
    .getByText("Contenido", { exact: true })
    .first()
    .boundingBox({ timeout: 3000 })
    .catch(() => null);
  const yPestanas = cajaPestanas ? Math.max(100, Math.floor(cajaPestanas.y) - 24) : 100;
  const limite = await p.locator("#field-descripcion").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom + scrollY;
  });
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
    {
      clip: {
        x: xForm,
        y: yPestanas,
        width: 1440 - xForm,
        height: Math.ceil(limite - yPestanas + 60),
      },
    },
  );

  // NO se guarda nada: no se crea ninguna fila (el editor no puede borrarlas). La captura 04 se hace
  // sobre un modelo real ya guardado, que también muestra «Ver en el sitio».
  p.on("dialog", (d) => d.accept().catch(() => {}));

  // Página pública de un modelo REAL que ya existe (el 320D de Caterpillar)
  await p.goto(`${base}/admin/collections/modelos-repuesto?search=320D`, {
    waitUntil: "networkidle",
  });
  const fila = p
    .locator("tbody tr")
    .filter({ hasText: /Caterpillar/i })
    .filter({ hasText: /320D/i })
    .first();
  if (!(await fila.isVisible().catch(() => false)))
    fallar(
      "No encuentro un modelo real «Caterpillar 320D» en el preview para la captura de la web.",
    );
  await fila.locator("a").first().click();
  await p.waitForURL(/\/collections\/modelos-repuesto\/\d+/);
  const enlace = await p
    .getByRole("link", { name: /Ver en el sitio/i })
    .first()
    .getAttribute("href");
  if (!enlace) fallar("No encuentro «Ver en el sitio» en el modelo real.");
  // 04 · zona de acciones de un modelo ya guardado
  const verSitio = p.getByRole("link", { name: /Ver en el sitio/i }).first();
  await verSitio.waitFor();
  const caja = await verSitio.boundingBox();
  await capturar(p, "repuestos-modelo-04-guardado", [{ loc: verSitio, n: 1 }], {
    clip: { x: Math.max(0, caja.x - 560), y: Math.max(0, caja.y - 50), width: 1000, height: 120 },
  });
  const url = new URL(enlace, base).toString();

  // 05 · web, escritorio
  const web = await ctx.newPage();
  await web.goto(url, { waitUntil: "networkidle" });
  await capturar(web, "repuestos-modelo-05-web", [], {
    clip: { x: 0, y: 130, width: 1440, height: 560 },
  });
  await ctx.close();

  // 06 · web, móvil 390 (solo la parte de arriba)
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
  await capturar(m, "repuestos-modelo-06-web-movil", [], {
    clip: { x: 0, y: 0, width: 390, height: 620 },
  });
  await movil.close();
  decir(`Listo. Capturas en ${salida}. Modelo real enseñado: ${url}`);
} finally {
  await navegador.close();
}
