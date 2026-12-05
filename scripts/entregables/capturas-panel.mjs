/**
 * Capturas del PANEL para el Manual de usuario del panel (capítulos 01–17), contra un PREVIEW.
 *
 *   npm run entregables:capturas-panel -- <url-del-preview> [id ...]
 *
 * Una sola pasada (~10 s por captura). Con ids, repite solo esas. Las ids son las de los marcadores
 * `<!-- CAPTURA panel-…: … -->` de docs/entregables/panel/*.md, más `repuestos-modelo-01-lista`
 * (el capítulo de muestra, con el menú nuevo).
 *
 * Reglas (las mismas que `capturas.mjs`):
 * - Cuenta de editor de `.env.editor-preview.local` (nunca se imprime); el token de la protección solo
 *   va al origen del preview (`derivacion.mjs`); se niega con producción.
 * - NO guarda nada: no pulsa Guardar, Publicar, Crear ni «Hacerlo». Los campos que se rellenan se descartan
 *   (la página se abandona sin guardar). El editor no puede borrar: se usan filas que ya existen
 *   (las «QA-» si las hay, o la primera de cada lista).
 * - Sin datos personales: en Solicitudes las celdas de nombre, correo, teléfono, empresa y mensaje se
 *   emborronan antes de capturar.
 * - Legibles al imprimir: cada captura se recorta a la zona del paso, de ANCHO_MAX px de CSS como mucho
 *   (a 2x), para que la letra salga a ≥ 8 pt en una figura de ~14 cm.
 * - Tolerante: si algo no aparece, avisa y sigue; al final resume las que fallaron.
 * Salida: <salida>/capturas/<id>.jpg (JPEG calidad 82).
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
  throw new Error("No encuentro playwright-core. Usa: npm run entregables:capturas-panel -- <url>");
}
const { chromium } = cargarPlaywright();
const sharp = createRequire(import.meta.url)("sharp");

const decir = (t) => process.stdout.write(`${t}\n`);
const fallar = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};

const base = (process.argv[2] ?? "").replace(/\/$/, "");
const solo = process.argv.slice(3);
if (!base) fallar("Uso: npm run entregables:capturas-panel -- <url del preview> [id ...]");
const { hostname, origin } = new URL(base);
if (
  hostname === "partequipos.vercel.app" ||
  !/^partequipos-[a-z0-9-]+\.vercel\.app$/.test(hostname)
) {
  fallar(`Solo contra un preview del proyecto (*.vercel.app), no «${hostname}».`);
}
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
if (!bypass)
  fallar("Falta el token de la protección: ejecútalo con npm run entregables:capturas-panel.");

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

const ANCHO_MAX = 660; // px de CSS (a 2x = 1320 px): ~14 cm → la letra de 14 px sale a ≥ 8 pt
const ALTO_MAX = 760;
const quiere = (id) => !solo.length || solo.includes(id);
const fallos = [];
let hechas = 0;

/** Rectángulo (coordenadas de documento) de un localizador, o null si no está visible. */
async function caja(loc) {
  try {
    const l = loc.filter({ visible: true }).first();
    if ((await l.count()) === 0) return null;
    await l.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => {});
    return await l.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
    });
  } catch {
    return null;
  }
}

/** Recorre la página para que Payload pinte los campos lejanos (solo pinta los cercanos a la ventana). */
async function recorrer(p) {
  const alto = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(alto, 6000); y += 600) {
    await p.evaluate((v) => scrollTo(0, v), y);
    await p.waitForTimeout(120);
  }
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(300);
}

async function ir(p, ruta) {
  await p.goto(`${base}${ruta}`, { waitUntil: "networkidle", timeout: 60_000 });
  await p.addStyleTag({ content: "*{animation:none!important;transition:none!important}" });
  await recorrer(p);
}

/**
 * Captura una zona. `marcas`: [{ loc, n }] (recuadros rojos numerados); `incluir`: localizadores extra
 * que deben caber en la zona; `ancho`/`alto`: tope en px de CSS. La zona es la unión de las cajas.
 */
/** Payload solo pinta la pestaña activa: si el campo no está, se prueban las pestañas hasta que aparezca. */
async function asegurar(p, loc) {
  if ((await loc.count().catch(() => 0)) > 0) return;
  const pestanas = p.locator(".tabs-field__tab-button, [role='tab']");
  const n = await pestanas.count().catch(() => 0);
  for (let i = 0; i < n; i++) {
    await pestanas
      .nth(i)
      .click({ timeout: 3000 })
      .catch(() => {});
    await p.waitForTimeout(600);
    await recorrer(p);
    if ((await loc.count().catch(() => 0)) > 0) return;
  }
}

async function captura(
  p,
  id,
  { marcas = [], incluir = [], ancho = ANCHO_MAX, alto = ALTO_MAX, margen = 28 },
) {
  const dib = [];
  const todas = [];
  for (const { loc, n } of marcas) {
    await asegurar(p, loc);
    const c = await caja(loc);
    if (c) {
      dib.push({ c, n });
      todas.push(c);
    } else decir(`  · ${id}: sin recuadro ${n} (no se ve)`);
  }
  for (const loc of incluir) {
    await asegurar(p, loc);
    const c = await caja(loc);
    if (c) todas.push(c);
  }
  if (!todas.length) throw new Error("no hay ninguna zona visible");
  const x0 = Math.min(...todas.map((c) => c.x)) - margen;
  const y0 = Math.min(...todas.map((c) => c.y)) - margen;
  const x1 = Math.max(...todas.map((c) => c.x + c.w)) + margen;
  const y1 = Math.max(...todas.map((c) => c.y + c.h)) + margen;
  const clip = {
    x: Math.max(0, Math.floor(x0)),
    y: Math.max(0, Math.floor(y0)),
    width: Math.min(ancho, Math.ceil(x1 - Math.max(0, x0))),
    height: Math.min(alto, Math.ceil(y1 - Math.max(0, y0))),
  };
  if (x1 - x0 > ancho + 40)
    decir(`  · ${id}: la zona mide ${Math.round(x1 - x0)} px; se recorta a ${ancho}`);
  await p.evaluate((lista) => {
    lista.forEach(({ c, n }) => {
      const d = document.createElement("div");
      d.setAttribute("data-entregable", "1");
      d.style.cssText = `position:absolute;left:${c.x - 4}px;top:${c.y - 4}px;width:${c.w + 8}px;height:${c.h + 8}px;border:3px solid #e5242d;border-radius:6px;z-index:2147483646;pointer-events:none`;
      const b = document.createElement("div");
      b.textContent = String(n);
      b.style.cssText =
        "position:absolute;left:-14px;top:-14px;width:26px;height:26px;border-radius:50%;background:#e5242d;color:#fff;font:700 14px/26px Arial;text-align:center";
      d.appendChild(b);
      document.body.appendChild(d);
    });
  }, dib);
  try {
    const png = await p.screenshot({ fullPage: true, clip });
    const jpg = await sharp(png)
      .flatten({ background: "#fff" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    fs.writeFileSync(path.join(salida, `${id}.jpg`), jpg);
  } finally {
    await p.evaluate(() =>
      document.querySelectorAll("[data-entregable]").forEach((e) => e.remove()),
    );
  }
  hechas++;
  decir(`✓ ${id}.jpg (${dib.length} recuadros)`);
}

/** Ejecuta un paso tolerando fallos. */
async function paso(id, fn) {
  if (!quiere(id)) return;
  try {
    await fn();
  } catch (e) {
    fallos.push(id);
    decir(`✗ ${id}: ${String(e.message).split("\n")[0]}`);
  }
}

// ---------- helpers de localización ----------
const texto = (p, t, exacto = false) => p.getByText(t, { exact: exacto });
const boton = (p, nombre) => p.getByRole("button", { name: nombre });
const enlace = (p, nombre) => p.getByRole("link", { name: nombre });
/** El campo cuyo rótulo contiene `etiqueta` (el contenedor `.field-type` más cercano al rótulo). */
const campo = (p, etiqueta) =>
  p
    .locator("label")
    .filter({ hasText: etiqueta })
    .first()
    .locator("xpath=ancestor::*[contains(@class,'field-type')][1]");
const rotulo = (p, etiqueta) => p.locator("label").filter({ hasText: etiqueta }).first();
/** Bloque (tarjeta de la portada, etc.) que contiene un título. */
const bloqueDe = (p, titulo) =>
  texto(p, titulo, true).first().locator("xpath=ancestor::*[self::section or self::div][2]");

/** Campo array/blocks: Payload pinta su rótulo como encabezado (h3), no como <label>. */
const lista = (p, etiqueta) =>
  p.locator(".array-field, .blocks-field").filter({ hasText: etiqueta }).first();
/** Abre la primera fila plegada de una lista (si la hay). */
async function abrirPrimeraFila(p, cont) {
  await cont.scrollIntoViewIfNeeded().catch(() => {});
  const t = cont.locator(".collapsible__toggle").first();
  if (
    (await t.count()) &&
    (await t.getAttribute("aria-expanded").catch(() => "true")) === "false"
  ) {
    await t.click().catch(() => {});
    await p.waitForTimeout(600);
  }
}
const etq = (cont, re) => cont.locator("label").filter({ hasText: re }).first();

/** Abre la primera ficha de una lista (la que contenga `quien`, si se da) y devuelve su ruta. */
async function abrirFila(p, coleccion, quien) {
  await ir(p, `/admin/collections/${coleccion}`);
  let fila = p.locator("tbody tr");
  if (quien) {
    const f = fila.filter({ hasText: quien });
    if ((await f.count()) > 0) fila = f;
  }
  await fila.first().locator("a").first().click();
  await p.waitForURL(new RegExp(`/collections/${coleccion}/[^/]+`), { timeout: 30_000 });
  await p.waitForLoadState("networkidle");
  await p.addStyleTag({ content: "*{animation:none!important;transition:none!important}" });
  await recorrer(p);
  return new URL(p.url()).pathname;
}

/** Emborrona las celdas con datos personales de una lista de solicitudes. */
async function emborronarPersonales(p) {
  await p.evaluate(() => {
    const th = [...document.querySelectorAll("thead th")];
    const idx = th
      .map((h, i) =>
        /nombre|correo|tel[eé]fono|empresa|mensaje|email/i.test(h.textContent || "") ? i : -1,
      )
      .filter((i) => i >= 0);
    document.querySelectorAll("tbody tr").forEach((tr) => {
      idx.forEach((i) => {
        const td = tr.children[i];
        if (td) td.style.filter = "blur(7px)";
      });
    });
  });
}

// ---------- la pasada ----------
const navegador = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  const nuevoContexto = async () => {
    const ctx = await navegador.newContext({
      viewport: { width: 1440, height: 1500 },
      deviceScaleFactor: 2,
      locale: "es-CO",
    });
    await instalarDerivacion(ctx, origin, bypass);
    await ctx.addCookies([{ name: "payload-theme", value: "light", url: origin }]);
    return ctx;
  };

  // 01 · entrar (sin sesión)
  {
    const ctx = await nuevoContexto();
    const p = await ctx.newPage();
    await paso("panel-entrar-1", async () => {
      await p.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
      await p.locator('input[name="email"]').fill("editor@ejemplo.com");
      await p.locator('input[name="password"]').fill("contraseña-de-ejemplo");
      await captura(p, "panel-entrar-1", {
        marcas: [
          { loc: p.locator('input[name="email"]'), n: 1 },
          { loc: p.locator('input[name="password"]'), n: 2 },
          { loc: p.locator('button[type="submit"]'), n: 3 },
        ],
        incluir: [texto(p, /Olvidaste tu contrase/i)],
        margen: 70,
      });
    });
    await ctx.close();
  }

  const ctx = await nuevoContexto();
  const p = await ctx.newPage();
  p.on("dialog", (d) => (d.type() === "beforeunload" ? d.accept() : d.dismiss()).catch(() => {}));
  await p.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
  await p.locator('input[name="email"]').fill(cuenta[claveCorreo]);
  await p.locator('input[name="password"]').fill(cuenta[claveClave]);
  await Promise.all([
    p.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 30_000 }),
    p.locator('button[type="submit"]').click(),
  ]);

  // portada del panel
  await paso("panel-entrar-2", async () => {
    await ir(p, "/admin");
    // Los asuntos de los mensajes de prueba no deben verse: se emborronan los enlaces bajo «Mensajes».
    await p.evaluate(() => {
      const h = [...document.querySelectorAll("h2, h3")].find((e) =>
        /^Mensajes/.test(e.textContent || ""),
      );
      let n = h?.nextElementSibling;
      while (n && !/^H[23]$/.test(n.tagName)) {
        n.querySelectorAll("a").forEach((a) => {
          if (!/Ver todos/i.test(a.textContent || "")) a.style.filter = "blur(7px)";
        });
        n = n.nextElementSibling;
      }
    });
    await captura(p, "panel-entrar-2", {
      marcas: [
        { loc: enlace(p, /Ver la web/i), n: 1 },
        { loc: texto(p, /^Mensajes/, false), n: 2 },
        { loc: texto(p, /Necesita atenci/i), n: 3 },
      ],
      incluir: [texto(p, /Panel de control/i)],
      alto: 620,
    });
  });
  await paso("panel-entrar-3", async () => {
    await ir(p, "/admin");
    await captura(p, "panel-entrar-3", {
      marcas: [
        { loc: texto(p, /Lo más habitual/i), n: 1 },
        { loc: texto(p, /^Secciones/i), n: 2 },
      ],
      alto: 620,
    });
  });

  // menú nuevo, para el capítulo de muestra (repuestos-modelo-01-lista)
  await paso("repuestos-modelo-01-lista", async () => {
    await ir(p, "/admin/collections/modelos-repuesto");
    // grupo «Repuestos» desplegado (si está plegado)
    const enlaceModelos = p.locator("#nav-modelos-repuesto").filter({ visible: true }).first();
    if ((await enlaceModelos.count()) === 0) {
      await p
        .locator('[data-grupo="Repuestos"]')
        .first()
        .click()
        .catch(() => {});
      await p.waitForTimeout(600);
    }
    await captura(p, "repuestos-modelo-01-lista", {
      marcas: [
        { loc: p.locator("#nav-modelos-repuesto"), n: 1 },
        {
          loc: p
            .locator('a[href*="/collections/modelos-repuesto/create"]')
            .or(enlace(p, /^Crear$/))
            .filter({ visible: true }),
          n: 2,
        },
      ],
      ancho: 900,
      alto: 640,
    });
  });

  // 02 · buscar, filtrar
  await paso("panel-buscar-1", async () => {
    await ir(p, "/admin/collections/modelos-repuesto?search=320D");
    await captura(p, "panel-buscar-1", {
      marcas: [
        { loc: p.locator('input[type="search"], input[placeholder*="Buscar" i]'), n: 1 },
        { loc: p.locator("thead th").filter({ hasText: /^Nombre/ }), n: 2 },
      ],
      incluir: [p.locator("tbody tr").nth(2)],
    });
  });
  await paso("panel-buscar-2", async () => {
    await ir(p, "/admin/collections/modelos-repuesto");
    await boton(p, /^Filtros/)
      .first()
      .click();
    await p.waitForTimeout(500);
    await boton(p, /Añadir filtro/i)
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(500);
    await captura(p, "panel-buscar-2", {
      marcas: [
        { loc: boton(p, /^Filtros/), n: 1 },
        { loc: p.locator(".where-builder, [class*='where-builder']"), n: 2 },
      ],
      incluir: [p.locator("tbody tr").first()],
    });
  });

  // 03 · borrador y programar
  let articulo = null;
  await paso("panel-borrador-1", async () => {
    articulo = await abrirFila(p, "articulos");
    await captura(p, "panel-borrador-1", {
      marcas: [
        { loc: boton(p, /Guardar borrador/i), n: 1 },
        { loc: boton(p, /^Publicar/), n: 2 },
      ],
      margen: 40,
    });
  });
  await paso("panel-borrador-2", async () => {
    if (!articulo) articulo = await abrirFila(p, "articulos");
    else await ir(p, articulo);
    await p
      .locator(
        ".form-submit .popup-button, .form-submit [class*='chevron'], .form-submit .popup button",
      )
      .first()
      .click();
    await p.waitForTimeout(500);
    await texto(p, /Programar publicaci/i)
      .first()
      .click();
    await p.waitForTimeout(900);
    await captura(p, "panel-borrador-2", {
      marcas: [
        { loc: p.locator("[role='dialog'] h2, .drawer h2, .modal h2").first(), n: 1 },
        { loc: p.locator("[role='dialog'] input, .drawer input").first(), n: 2 },
      ],
      incluir: [p.locator("[role='dialog'], .drawer").first()],
    });
  });

  // 04 · vista previa y versiones
  let modelo = null;
  await paso("panel-vista-previa-1", async () => {
    modelo = "/admin/collections/modelos-repuesto/1262";
    await ir(p, modelo);
    await captura(p, "panel-vista-previa-1", {
      marcas: [
        { loc: p.locator("a, button").filter({ hasText: /Vista previa/i }), n: 1 },
        { loc: p.locator("[class*='live-preview'], [class*='device']").first(), n: 2 },
      ],
      incluir: [p.locator("a, button").filter({ hasText: /Vista previa/i })],
    });
  });
  await paso("panel-versiones-1", async () => {
    await ir(p, `${modelo ?? "/admin/collections/modelos-repuesto/1262"}/versions`);
    await captura(p, "panel-versiones-1", {
      marcas: [
        { loc: p.locator("thead th").first(), n: 1 },
        { loc: p.locator("thead th").nth(1), n: 2 },
        { loc: p.locator("tbody tr").nth(1), n: 3 },
      ],
      incluir: [p.locator("tbody tr").nth(3)],
    });
  });

  // 05 · duplicar y cambios en bloque
  await paso("panel-duplicar-1", async () => {
    await ir(p, modelo ?? "/admin/collections/modelos-repuesto/1262");
    await p
      .locator(
        ".doc-controls__popup .popup-button, .doc-controls .popup-button, button[aria-label*='cciones' i]",
      )
      .first()
      .click();
    await p.waitForTimeout(500);
    await captura(p, "panel-duplicar-1", {
      marcas: [{ loc: texto(p, /^Duplicar/i), n: 1 }],
      incluir: [p.locator(".popup__content, [class*='popup__content']").first()],
      ancho: 420,
    });
  });
  await paso("panel-bloque-1", async () => {
    await ir(p, "/admin/collections/equipos-usados");
    const marcas = p.locator("tbody tr input[type='checkbox'], tbody tr [class*='checkbox']");
    for (let i = 0; i < 3; i++)
      await marcas
        .nth(i)
        .check({ force: true })
        .catch(() => {});
    await p.waitForTimeout(500);
    await captura(p, "panel-bloque-1", {
      marcas: [
        {
          loc: p.locator("tbody tr").first().locator("input[type='checkbox'], [class*='checkbox']"),
          n: 1,
        },
        { loc: texto(p, /Cambios en bloque/i), n: 2 },
        { loc: boton(p, /Marcar vendida/i), n: 3 },
      ],
      incluir: [p.locator("tbody tr").nth(3)],
    });
  });

  // 07 · solicitudes
  await paso("panel-solicitudes-1", async () => {
    await ir(p, "/admin/collections/solicitudes");
    await emborronarPersonales(p);
    await captura(p, "panel-solicitudes-1", {
      marcas: [
        { loc: p.getByRole("link", { name: /^Nuevas/ }).or(boton(p, /^Nuevas/)), n: 1 },
        { loc: p.locator("thead th").filter({ hasText: /^Estado/ }), n: 2 },
        {
          loc: p.getByRole("link", { name: /Descargar Excel/i }).or(boton(p, /Descargar Excel/i)),
          n: 3,
        },
      ],
      incluir: [p.locator("tbody tr").nth(2)],
    });
  });
  await paso("panel-solicitudes-2", async () => {
    await abrirFila(p, "solicitudes");
    await captura(p, "panel-solicitudes-2", {
      marcas: [
        { loc: campo(p, /^Estado/), n: 1 },
        { loc: campo(p, /Responsable/), n: 2 },
        { loc: campo(p, /Notas internas/), n: 3 },
      ],
      ancho: 420,
      alto: 640,
    });
  });

  // 08 · portada
  let inicio = null;
  await paso("panel-portada-1", async () => {
    inicio = await abrirFila(p, "paginas", /inicio/i);
    // abre la primera diapositiva del hero
    await texto(p, /Hero de la portada/i)
      .first()
      .scrollIntoViewIfNeeded()
      .catch(() => {});
    await p
      .locator(".collapsible__toggle, [class*='collapsible__toggle']")
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(500);
    await captura(p, "panel-portada-1", {
      marcas: [
        { loc: campo(p, /^Título/), n: 1 },
        { loc: campo(p, /^Párrafo/), n: 2 },
        { loc: campo(p, /^Imagen de fondo$/), n: 3 },
        { loc: campo(p, /Imagen de fondo para móvil/i), n: 4 },
      ],
    });
  });
  await paso("panel-portada-2", async () => {
    if (inicio) await ir(p, inicio);
    await p
      .locator(".collapsible__toggle, [class*='collapsible__toggle']")
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(500);
    await captura(p, "panel-portada-2", {
      marcas: [
        { loc: campo(p, /Mostrar título/i), n: 1 },
        { loc: campo(p, /Enlace del \+/i), n: 2 },
      ],
      incluir: [campo(p, /Mostrar recuadro/i)],
    });
  });
  await paso("panel-portada-3", async () => {
    await abrirFila(p, "testimonios");
    await captura(p, "panel-portada-3", {
      marcas: [
        { loc: campo(p, /Autorización de uso|Tengo la autorización/i), n: 1 },
        { loc: campo(p, /^Publicado/), n: 2 },
      ],
    });
  });

  // 09 · maquinaria
  await paso("panel-nueva-1", async () => {
    await abrirFila(p, "equipos-nuevos");
    await captura(p, "panel-nueva-1", {
      marcas: [
        { loc: campo(p, /^Nombre/), n: 1 },
        { loc: campo(p, /^Marca/), n: 2 },
        { loc: campo(p, /Tipo de equipo/), n: 3 },
        { loc: campo(p, /Código/), n: 4 },
      ],
    });
  });
  await paso("panel-nueva-2", async () => {
    await abrirFila(p, "equipos-nuevos");
    const fila = p.locator("#field-fichaTecnica").first();
    await abrirPrimeraFila(p, fila);
    await captura(p, "panel-nueva-2", {
      marcas: [
        { loc: etq(fila, /^Etiqueta/), n: 1 },
        { loc: etq(fila, /^Valor/), n: 2 },
        { loc: etq(fila, /Destacar/), n: 3 },
      ],
      incluir: [fila.locator(".collapsible").first()],
    });
  });
  await paso("panel-usada-1", async () => {
    await abrirFila(p, "equipos-usados", /QA-/);
    await captura(p, "panel-usada-1", {
      marcas: [
        { loc: campo(p, /^Nombre/), n: 1 },
        { loc: campo(p, /^Categoría/), n: 2 },
        { loc: campo(p, /^Marca/), n: 3 },
        { loc: campo(p, /Horómetro/), n: 4 },
      ],
      incluir: [campo(p, /^Modelo/), campo(p, /^Año/)],
    });
  });
  await paso("panel-usada-2", async () => {
    await p.evaluate(() => scrollTo(0, 0));
    await captura(p, "panel-usada-2", {
      marcas: [
        { loc: texto(p, /Así se ve hoy en la web/i), n: 1 },
        { loc: texto(p, /Ficha completa/i), n: 2 },
        { loc: enlace(p, /Ver en la web/i), n: 3 },
      ],
    });
  });

  // 10 · repuestos
  await paso("panel-modelo-1", async () => {
    await ir(p, "/admin/collections/modelos-repuesto/1262");
    await captura(p, "panel-modelo-1", {
      marcas: [
        { loc: texto(p, /Así se ve hoy en la web/i), n: 1 },
        { loc: texto(p, /Ficha completa/i), n: 2 },
        { loc: enlace(p, /Ver en la web/i), n: 3 },
      ],
      incluir: [campo(p, /^Nombre/)],
    });
  });
  await paso("panel-marcas-1", async () => {
    await abrirFila(p, "marcas");
    await captura(p, "panel-marcas-1", {
      marcas: [
        { loc: campo(p, /^Logo/), n: 1 },
        { loc: campo(p, /Pintar el logo en oscuro/i), n: 2 },
        { loc: p.locator("[class*='drag-handle'], [class*='drag']").first(), n: 3 },
      ],
      incluir: [campo(p, /^Nombre/)],
    });
  });
  await paso("panel-categorias-1", async () => {
    await abrirFila(p, "categorias-tecnicas");
    await captura(p, "panel-categorias-1", {
      marcas: [
        { loc: campo(p, /Imagen de la tarjeta/i), n: 1 },
        { loc: campo(p, /^Icono/), n: 2 },
        { loc: campo(p, /En la portada/i), n: 3 },
      ],
    });
  });

  // 11 · lubricantes · 12 · servicio técnico
  await paso("panel-lubricantes-1", async () => {
    await abrirFila(p, "categorias-lubricante");
    await p
      .locator(".collapsible__toggle, [class*='collapsible__toggle']")
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(500);
    await captura(p, "panel-lubricantes-1", {
      marcas: [
        { loc: campo(p, /^Nombre/).last(), n: 1 },
        { loc: campo(p, /Grado|variante/i), n: 2 },
        { loc: campo(p, /^Foto/), n: 3 },
        { loc: campo(p, /Ficha técnica/i), n: 4 },
      ],
    });
  });
  await paso("panel-servicio-1", async () => {
    await abrirFila(p, "paginas", /servicio/i);
    await texto(p, /Bloques de la página/i)
      .first()
      .scrollIntoViewIfNeeded()
      .catch(() => {});
    await p
      .locator(".collapsible__toggle, [class*='collapsible__toggle']")
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(500);
    await captura(p, "panel-servicio-1", {
      marcas: [
        { loc: campo(p, /^Título/).last(), n: 1 },
        { loc: campo(p, /^Texto/).last(), n: 2 },
        { loc: campo(p, /^Imagen/).last(), n: 3 },
      ],
    });
  });

  // 13 · blog
  await paso("panel-blog-1", async () => {
    await abrirFila(p, "articulos");
    await captura(p, "panel-blog-1", {
      marcas: [
        { loc: campo(p, /^Título/), n: 1 },
        { loc: campo(p, /^Categoría/), n: 2 },
        { loc: campo(p, /Fecha de publicación/i), n: 3 },
        { loc: campo(p, /Fijar arriba/i), n: 4 },
      ],
      incluir: [campo(p, /^Autor/)],
    });
  });
  await paso("panel-blog-2", async () => {
    // el sitio público (no el panel): recorte al primer artículo del índice
    await ir(p, "/noticias/");
    await captura(p, "panel-blog-2", {
      marcas: [],
      incluir: [p.locator("main article, main a[href*='/']").first()],
      ancho: 900,
      alto: 520,
    });
  });

  // 14 · páginas
  await paso("panel-paginas-1", async () => {
    await abrirFila(p, "paginas", /Nosotros/i);
    const bl = lista(p, /Bloques de la página/i);
    await abrirPrimeraFila(p, bl);
    await captura(p, "panel-paginas-1", {
      marcas: [
        { loc: texto(p, /Cómo se construye esta página/i).first(), n: 1 },
        { loc: bl.locator(":scope > *").first(), n: 2 },
        { loc: bl.locator(".blocks-field__row, .collapsible").first(), n: 3 },
      ],
    });
  });

  // 15 · empresa y sedes
  await paso("panel-empresa-1", async () => {
    await ir(p, "/admin/globals/seo");
    await captura(p, "panel-empresa-1", {
      marcas: [
        { loc: campo(p, /^Teléfono/), n: 1 },
        { loc: campo(p, /WhatsApp/), n: 2 },
        { loc: campo(p, /Correo de contacto|^Correo/), n: 3 },
      ],
      incluir: [campo(p, /Ciudad/)],
    });
  });
  await paso("panel-empresa-2", async () => {
    await abrirFila(p, "sedes");
    await captura(p, "panel-empresa-2", {
      marcas: [
        { loc: campo(p, /^Nombre/), n: 1 },
        { loc: campo(p, /^Latitud/), n: 2 },
        { loc: campo(p, /Líneas de negocio/i), n: 3 },
        { loc: campo(p, /Tipo de sede|^Tipo/), n: 4 },
      ],
      incluir: [campo(p, /Longitud/)],
    });
  });

  // 16 · fotos y archivos
  await paso("panel-archivos-1", async () => {
    await ir(p, "/admin/collections/media/create");
    await campo(p, /Texto alternativo/i)
      .locator("input, textarea")
      .first()
      .fill("Excavadora Caterpillar 320D trabajando en una obra");
    await captura(p, "panel-archivos-1", {
      marcas: [
        { loc: p.locator("[class*='dropzone'], [class*='file-field']").first(), n: 1 },
        { loc: campo(p, /Texto alternativo/i), n: 2 },
      ],
    });
  });
  await paso("panel-archivos-2", async () => {
    await abrirFila(p, "media");
    await captura(p, "panel-archivos-2", {
      marcas: [
        { loc: campo(p, /Texto alternativo/i), n: 1 },
        { loc: texto(p, /Dónde se usa/i), n: 2 },
      ],
      incluir: [p.locator("[class*='file-details'], [class*='file-meta']").first()],
    });
  });

  // 17 · configuración
  await paso("panel-config-1", async () => {
    await ir(p, "/admin/globals/cabecera");
    const en = lista(p, /Enlaces del menú/i);
    await abrirPrimeraFila(p, en);
    await captura(p, "panel-config-1", {
      marcas: [
        { loc: en, n: 1 },
        { loc: etq(en, /Mostrar en el menú/i), n: 2 },
        { loc: etq(en, /^Texto/), n: 3 },
      ],
    });
  });

  await ctx.close();
} finally {
  await navegador.close();
}
decir(`\n${hechas} capturas. Fallos: ${fallos.length ? fallos.join(", ") : "ninguno"}.`);
if (fallos.length)
  decir("Repite solo esas: npm run entregables:capturas-panel -- <preview> <id> …");
