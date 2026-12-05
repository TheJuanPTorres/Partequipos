/**
 * Capturas del sitio PÚBLICO para el Manual de navegación (entregables), contra un PREVIEW.
 *
 *   npm run entregables:capturas-publicas -- <url-del-preview> [id ...]
 *
 * Solo navega: no envía formularios ni guarda nada. Sin cuenta (el sitio público no la necesita).
 * El token de la protección solo va al origen del preview (`derivacion.mjs`).
 * Salida: <salida>/capturas/nav-<id>-escritorio.png (1440) y nav-<id>-movil.png (390), a 2x,
 * con recuadros rojos numerados dibujados aquí. La lista está en docs/entregables/capturas-lista-navegacion.md.
 * Si algo no se encuentra, avisa y sigue (sin recuadro), para no perder el turno.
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
  throw new Error(
    "No encuentro playwright-core. Usa: npm run entregables:capturas-publicas -- <url>",
  );
}
const { chromium } = cargarPlaywright();
const decir = (t) => process.stdout.write(`${t}\n`);
const fallar = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};

const base = (process.argv[2] ?? "").replace(/\/$/, "");
const solo = process.argv.slice(3);
if (!base) fallar("Uso: npm run entregables:capturas-publicas -- <url del preview> [id ...]");
const { hostname, origin } = new URL(base);
if (
  hostname === "partequipos.vercel.app" ||
  !/^partequipos-[a-z0-9-]+\.vercel\.app$/.test(hostname)
) {
  fallar(`Solo contra un preview del proyecto (*.vercel.app), no «${hostname}».`);
}
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
if (!bypass)
  fallar("Falta el token de la protección: ejecútalo con npm run entregables:capturas-publicas.");

const salida = path.join(
  process.env.ENTREGABLES_SALIDA ??
    path.join(os.homedir(), "Desktop", "partequipos-cierre", "entregables"),
  "capturas",
);
fs.mkdirSync(salida, { recursive: true });

const R = "/repuestos-maquinaria-pesada-colombia/";
const CAT = `${R}repuestos-maquinaria-pesada-marcas/repuestos-para-maquinaria-pesada-caterpillar/repuestos-para-maquinaria-pesada-excavadora-caterpillar/`;
const M320 = `${CAT}repuestos-excavadora-caterpillar-320d/`;
const TREN = `${R}categoria-repuestos-para-maquinaria-pesada/tren-de-rodaje-para-maquinaria-pesada/`;
const N = "/maquinaria-pesada/maquinaria-pesada-nueva/";
const U = "/maquinaria-pesada/maquinaria-pesada-usada/";
const FICHA = `${N}marcas/hitachi-landcros/excavadoras-hitachi-landcros/excavadora-hitachi-landcros-zx130-5b/`;

/**
 * Cada captura: ruta, `antes(page, ancho)` opcional (abrir menús…), `marcas`: lista de
 * selectores CSS o textos (`texto:Foo`) en el orden de los números, `zona`: «alto» (arriba, N px),
 * «pie» (abajo, N px), «todo» (hasta N px) o un selector.
 */
const L = {
  "02-1": { ruta: "/", zona: ["alto", 1700, 2600] },
  "03-1": {
    ruta: "/",
    zona: ["alto", 130, 130],
    marcas: [
      "header a[aria-label*='Inicio']",
      "header nav[aria-label='Navegación principal']",
      "texto:Contáctanos",
      "header button[aria-label='Buscar'], header form button[aria-label='Buscar']",
    ],
    marcasMovil: [
      "header a[aria-label*='Inicio']",
      "header form button[aria-label='Buscar']",
      "header button[aria-label='Abrir menú']",
    ],
  },
  "03-2": {
    ruta: "/",
    antes: async (p, ancho) => {
      if (ancho > 800) await p.locator("header nav button:has-text('Repuestos')").first().hover();
      else {
        await p.locator("button[aria-label='Abrir menú']").first().click();
        await p
          .getByRole("button", { name: /Maquinaria Pesada/i })
          .first()
          .click()
          .catch(() => {});
      }
      await p.waitForTimeout(900);
    },
    zona: ["alto", 700, 900],
  },
  "04-1": { ruta: "/", zona: ["alto", 3000, 6500] },
  "05-1": { ruta: `${N}tipos/`, zona: ["alto", 900, 1400] },
  "05-2": { ruta: FICHA, zona: ["alto", 1700, 2200] },
  "06-1": { ruta: U, zona: ["alto", 900, 1500] },
  "06-2": { ruta: `${U}excavadoras/`, zona: ["alto", 1300, 1800] },
  "06-3": { ruta: `${U}excavadoras/`, primeraUnidad: true, zona: ["alto", 1700, 2200] },
  "07-1": { ruta: R, zona: ["alto", 900, 1500] },
  "07-2": { ruta: CAT, zona: ["alto", 1500, 2000] },
  "07-3": { ruta: M320, zona: ["alto", 1900, 2400] },
  "07-4": { ruta: TREN, zona: ["alto", 1300, 1800] },
  "08-1": { ruta: "/lubricantes/", zona: ["alto", 1300, 1800] },
  "08-2": { ruta: "/lubricantes/lubricantes-eni/engranajes/", zona: ["alto", 1300, 1800] },
  "09-1": { ruta: "/servicio-tecnico/", zona: ["alto", 2600, 5200] },
  "10-1": { ruta: "/noticias/", zona: ["alto", 1300, 1800] },
  "10-2": {
    ruta: "/tornamesa-de-excavadora-sintomas-de-falla-y-cuando-cambiarla/",
    zona: ["alto", 1600, 2000],
  },
  "11-1": { ruta: "/nosotros/", zona: ["alto", 2600, 5200] },
  "11-2": { ruta: "/contactanos/", zona: ["alto", 1700, 2400] },
  "12-1": {
    ruta: "/",
    antes: async (p) => {
      await p
        .locator("header button[aria-label='Buscar']")
        .filter({ visible: true })
        .first()
        .click();
      const campo = p.locator("#cab-buscar");
      await campo.fill("zx130");
      await p.waitForTimeout(1500);
    },
    zona: ["alto", 600, 800],
  },
  "13-1": {
    ruta: FICHA,
    antes: async (p) => {
      await p
        .getByText("Cotizar este equipo")
        .filter({ visible: true })
        .first()
        .click({ timeout: 8000 });
      await p.waitForTimeout(800);
    },
    zona: ["alto", 900, 1000],
    ventana: true,
  },
  "13-2": { ruta: M320, zona: ["pie", 1100, 1300] },
  "14-1": { ruta: TREN, zona: ["alto", 1100, 1500] },
  "14-2": { ruta: "/", zona: ["pie", 900, 1500] },
  "15-1": { ruta: M320, zona: ["alto", 800, 1000] },
};

/** PNG → JPEG de buena calidad (≤ 2000 px de ancho): el manual pesa < 15 MB. */
async function aligerar(nombre) {
  const sharp = createRequire(import.meta.url)("sharp");
  const png = path.join(salida, nombre);
  const buf = await sharp(png)
    .resize({ width: 2000, withoutEnlargement: true })
    .flatten({ background: "#fff" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  fs.writeFileSync(png.replace(/\.png$/, ".jpg"), buf);
  fs.unlinkSync(png);
}

async function dibujar(page, rects) {
  await page.evaluate((rs) => {
    rs.forEach((r, i) => {
      const caja = document.createElement("div");
      caja.setAttribute("data-marca-entregable", "");
      caja.style.cssText = `position:absolute;left:${r.x - 4}px;top:${r.y - 4}px;width:${r.w + 8}px;height:${r.h + 8}px;border:3px solid #e5242d;border-radius:6px;z-index:2147483647;pointer-events:none;box-sizing:border-box`;
      const n = document.createElement("div");
      n.textContent = String(i + 1);
      n.style.cssText =
        "position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:#e5242d;color:#fff;font:700 16px/28px Arial;text-align:center";
      caja.appendChild(n);
      document.body.appendChild(caja);
    });
  }, rects);
}

async function rectDe(page, espec) {
  const loc = espec.startsWith("texto:")
    ? page.getByText(espec.slice(6), { exact: false })
    : page.locator(espec);
  const visibles = loc.filter({ visible: true });
  if ((await visibles.count()) === 0) return null;
  const b = await visibles.first().boundingBox();
  if (!b) return null;
  const sc = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
  return { x: b.x + sc.x, y: b.y + sc.y, w: b.width, h: b.height };
}

async function capturar(browser, id, conf, ancho) {
  const nombre = `nav-${id}-${ancho > 800 ? "escritorio" : "movil"}.png`; // se guarda como .jpg (ver aligerar)
  const ctx = await browser.newContext({
    viewport: { width: ancho, height: ancho > 800 ? 900 : 780 },
    deviceScaleFactor: 2,
    locale: "es-CO",
  });
  await instalarDerivacion(ctx, origin, bypass);
  const page = await ctx.newPage();
  try {
    const r = await page.goto(origin + conf.ruta, { waitUntil: "networkidle", timeout: 60000 });
    if (conf.primeraUnidad) {
      const href = await page.evaluate(() => {
        const a = [...document.querySelectorAll("main a[href]")].find((x) =>
          /\/maquinaria-pesada-usada\/[^/]+\/[^/]+\/$/.test(new URL(x.href).pathname),
        );
        return a ? new URL(a.href).pathname : null;
      });
      if (href) await page.goto(origin + href, { waitUntil: "networkidle", timeout: 60000 });
      else decir("  ⚠ 06-3: no hay ninguna unidad usada en la lista");
    }
    if (!r || r.status() >= 400) decir(`  ⚠ ${id} ${ancho}: HTTP ${r?.status()} en ${conf.ruta}`);
    await page.addStyleTag({ content: "*{animation:none!important;transition:none!important}" });
    // Carga las secciones diferidas recorriendo la página.
    const alto = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Math.min(alto, 9000); y += 700) {
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(500);
    if (conf.antes) await conf.antes(page, ancho);
    const marcas = (ancho > 800 ? conf.marcas : (conf.marcasMovil ?? conf.marcas)) ?? [];
    const rects = [];
    for (const m of marcas) {
      const rc = await rectDe(page, m);
      if (rc) rects.push(rc);
      else decir(`  ⚠ ${id} ${ancho}: no encuentro «${m}»`);
    }
    if (rects.length) await dibujar(page, rects);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const [modo, hEsc, hMov] = conf.zona;
    const h = Math.min(total, ancho > 800 ? hEsc : hMov);
    const y = modo === "pie" ? Math.max(0, total - h) : 0;
    if (modo === "pie") {
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(400);
    }
    if (conf.ventana) {
      await page.screenshot({ path: path.join(salida, nombre) });
      await aligerar(nombre);
      decir(`✓ ${nombre} (ventana)`);
      return;
    }
    await page.screenshot({
      path: path.join(salida, nombre),
      fullPage: true,
      clip: { x: 0, y, width: ancho, height: h },
    });
    await aligerar(nombre);
    decir(`✓ ${nombre} (${rects.length} recuadros)`);
  } catch (e) {
    decir(`✗ ${nombre}: ${String(e.message).split("\n")[0]}`);
  } finally {
    await ctx.close();
  }
}

const navegador = await chromium.launch({
  channel: "chrome",
  executablePath: process.env.CHROME_PATH || undefined,
});
const ids = Object.keys(L).filter((i) => !solo.length || solo.includes(i));
for (const id of ids) {
  await capturar(navegador, id, L[id], 1440);
  await capturar(navegador, id, L[id], 390);
}
await navegador.close();
