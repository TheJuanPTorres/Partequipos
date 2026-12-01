/**
 * PANEL «VER PRODUCTOS» Y ACCIONES DE LAS TARJETAS DE GRUPO de repuestos (tanda 27), en la página
 * PINTADA. Por ancho (y zoom): «Cotizar», «Ver productos» y el botón de tienda en UNA línea, en
 * orden y centrados, sin texto cortado y de 24 px o más; el panel abierto con sus columnas, filas
 * de la misma altura, nombres sin cortar, el buscador, Esc con el foco de vuelta y la página de atrás
 * quieta. Capturas de las tarjetas y del panel.
 *
 *   npm run preview:ejecutar -- npx -y -p playwright-core@1.63.0 node scripts/qa/panel-productos.mjs <página> <carpeta>
 *
 * `DESBORDES_VISTAS=390,1440@200` (ancho@zoom). Pesado: va con el turno de MEDICION.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { instalarDerivacion, origenDePreview } from "../../src/lib/preview/derivacion.mjs";

function cargarPlaywright() {
  const bins = (process.env.PATH || "").split(path.delimiter).filter((p) => /_npx/.test(p));
  for (const bin of bins) {
    try {
      return createRequire(path.join(bin, "..", "x.js"))("playwright-core");
    } catch {
      /* siguiente */
    }
  }
  throw new Error("No encuentro playwright-core: lánzalo con npx -y -p playwright-core@1.63.0");
}
const pw = cargarPlaywright();

const [pagina_url, carpeta] = process.argv.slice(2);
if (!pagina_url || !carpeta) throw new Error("Uso: panel-productos.mjs <página> <carpeta>");
const origen = new URL(pagina_url).origin;
const vistas = (process.env.DESBORDES_VISTAS ?? "320,390,768,1024,1440,1920,2560,3840,1440@200")
  .split(",")
  .map((v) => {
    const [ancho, zoom = "100"] = v.trim().split("@");
    return { nombre: v.trim(), ancho: Number(ancho), zoom: Number(zoom) / 100 };
  });
fs.mkdirSync(carpeta, { recursive: true });

const navegador = await pw.chromium.launch({
  executablePath:
    process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const secreto = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
const decir = (t) =>
  process.stdout.write(`${t}
`);
const fallos = [];
const nota = (vista, msg) => {
  fallos.push(`✗ ${vista}: ${msg}`);
  decir(`✗ ${vista}: ${msg}`);
};

/** En la página: comprueba la fila de acciones de TODAS las tarjetas. */
function medirAcciones() {
  const out = [];
  const filas = [...document.querySelectorAll("[class*='accionesGrupo']")];
  for (const fila of filas) {
    const hijos = [...fila.children].filter((c) => c.getBoundingClientRect().width > 0);
    const rs = hijos.map((c) => c.getBoundingClientRect());
    const nombre = fila.closest("li")?.querySelector("h3")?.textContent?.trim() ?? "?";
    const centros = rs.map((r) => r.top + r.height / 2);
    if (Math.max(...centros) - Math.min(...centros) > 2)
      out.push(`${nombre}: no están en una línea`);
    const textos = hijos.map((c) => (c.getAttribute("aria-label") || c.textContent || "").trim());
    if (!/^Cotizar/.test(textos[0] ?? ""))
      out.push(`${nombre}: el primero no es «Cotizar» (${textos[0]})`);
    if (hijos.length > 1 && !/Ver productos/.test(textos[1] ?? ""))
      out.push(`${nombre}: el segundo no es «Ver productos» (${textos[1]})`);
    for (let i = 1; i < rs.length; i++)
      if (rs[i].left < rs[i - 1].right - 1) out.push(`${nombre}: se solapan o van en desorden`);
    const caja = fila.getBoundingClientRect();
    const izq = rs[0].left - caja.left;
    const der = caja.right - rs[rs.length - 1].right;
    if (Math.abs(izq - der) > 3)
      out.push(`${nombre}: no está centrada (${izq.toFixed(0)} / ${der.toFixed(0)})`);
    const tarjeta = fila.closest("li").getBoundingClientRect();
    if (rs[0].left < tarjeta.left - 1 || rs[rs.length - 1].right > tarjeta.right + 1)
      out.push(`${nombre}: se sale de la tarjeta`);
    for (const c of hijos) {
      const r = c.getBoundingClientRect();
      if (c.scrollWidth > c.clientWidth + 1)
        out.push(`${nombre}: texto cortado en «${c.textContent.trim()}»`);
      if (r.height < 24 || r.width < 24) out.push(`${nombre}: objetivo menor de 24 px`);
      if (c.textContent.trim()) {
        const px = parseFloat(getComputedStyle(c).fontSize);
        const escala = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
        if (px < 14 * Math.min(escala, 1) - 0.1) out.push(`${nombre}: letra de ${px}px`);
      }
    }
  }
  return { n: filas.length, problemas: out };
}

/** En la página: comprueba el panel abierto. */
function medirPanel() {
  const d = document.querySelector("dialog[data-panel-productos][open]");
  if (!d) return { problemas: ["el panel no se abrió"] };
  const out = [];
  const lis = [...d.querySelectorAll("ul > li")];
  const filas = new Map();
  for (const li of lis) {
    const r = li.getBoundingClientRect();
    const k = Math.round(r.top);
    filas.set(k, [...(filas.get(k) ?? []), r]);
  }
  const claves = [...filas.keys()];
  const columnas = claves.length ? filas.get(claves[0]).length : 0;
  // Misma altura por fila (solo las que están a la vista: el resto da igual, es la misma rejilla).
  for (const [k, rs] of filas) {
    const hs = new Set(rs.map((r) => Math.round(r.height)));
    if (hs.size > 1) out.push(`fila a ${k}: alturas distintas ${[...hs]}`);
  }
  for (const li of lis) {
    const nombre = li.querySelector("[class*='nombre']");
    if (nombre && nombre.scrollHeight > nombre.clientHeight + 1) out.push("nombre cortado");
    const acc = li.querySelector("[class*='acciones']");
    const rs = [...acc.children].map((c) => c.getBoundingClientRect());
    const cs = rs.map((r) => r.top + r.height / 2);
    if (Math.max(...cs) - Math.min(...cs) > 2) out.push("tienda y Cotizar no están en una línea");
    const caja = li.getBoundingClientRect();
    if (rs.some((r) => r.right > caja.right + 1 || r.left < caja.left - 1))
      out.push("botón fuera de la tarjeta");
    for (const c of acc.children)
      if (c.scrollWidth > c.clientWidth + 1) out.push("texto cortado en un botón");
    const tienda = acc.children.length > 1 ? acc.children[0] : null;
    if (tienda) {
      const r = tienda.getBoundingClientRect();
      const px = r.height / (parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
      if (Math.abs(px - 32) > 1.5) out.push(`botón de tienda de ${px.toFixed(1)}px (esperado 32)`);
    }
  }
  const cab = d.getBoundingClientRect();
  if (document.documentElement.scrollWidth > innerWidth + 1)
    out.push("barra horizontal en la página");
  return {
    columnas,
    tarjetas: lis.length,
    pantallaCompleta:
      Math.abs(cab.height - innerHeight) < 2 && Math.abs(cab.width - innerWidth) < 2,
    htmlOverflow: getComputedStyle(document.documentElement).overflow,
    titulo: d.querySelector("h2")?.textContent?.trim(),
    problemas: out,
  };
}

for (const vista of vistas) {
  const contexto = await navegador.newContext({
    viewport: { width: Math.round(vista.ancho / vista.zoom), height: Math.round(900 / vista.zoom) },
    deviceScaleFactor: vista.zoom,
  });
  if (origenDePreview(origen)) await instalarDerivacion(contexto, origen, secreto);
  const pagina = await contexto.newPage();
  const v = vista.nombre;
  try {
    const resp = await pagina.goto(pagina_url, { waitUntil: "load", timeout: 60000 });
    if (!resp || resp.status() !== 200) throw new Error(`HTTP ${resp?.status()}`);
    await pagina.waitForTimeout(800);
    // El grupo con MÁS productos: ahí se ven todas las columnas.
    const indice = await pagina.evaluate(() => {
      const enlaces = [...document.querySelectorAll("a[aria-haspopup='dialog']")].filter((a) =>
        /Ver productos/.test(a.textContent ?? ""),
      );
      const cuenta = enlaces.map(
        (a) => a.closest("li")?.querySelectorAll("[class*='listaProductos'] > li").length ?? 0,
      );
      return cuenta.indexOf(Math.max(...cuenta));
    });
    const boton = pagina
      .locator("a[aria-haspopup='dialog']", { hasText: "Ver productos" })
      .nth(Math.max(indice, 0));
    await boton.scrollIntoViewIfNeeded({ timeout: 8000 });
    await pagina.waitForTimeout(500);
    const a = await pagina.evaluate(medirAcciones);
    decir(`${v}: ${a.n} tarjetas, ${a.problemas.length} problemas en las acciones`);
    for (const p of a.problemas) nota(v, p);
    const tarjeta = boton.locator("xpath=ancestor::li[1]");
    await tarjeta.screenshot({ path: path.join(carpeta, `tarjeta-${v.replace("@", "z")}.png`) });
    // El panel.
    const antes = await pagina.evaluate(() => scrollY);
    await boton.click();
    await pagina.waitForTimeout(700);
    const p = await pagina.evaluate(medirPanel);
    decir(`${v}: panel`, JSON.stringify({ ...p, problemas: undefined }));
    for (const x of p.problemas) nota(v, `panel: ${x}`);
    if (p.htmlOverflow !== "hidden") nota(v, "la página de atrás se puede desplazar");
    await pagina.screenshot({ path: path.join(carpeta, `panel-${v.replace("@", "z")}.png`) });
    // Buscador: sin tildes ni mayúsculas, número y sin resultados.
    const campo = pagina.locator("dialog[open] input[type=search]");
    await campo.fill("zzzzqx");
    await pagina.waitForTimeout(200);
    const vacio = await pagina
      .locator("dialog[open]")
      .getByText("Ningún producto coincide")
      .count();
    if (!vacio) nota(v, "sin estado «sin resultados»");
    const tit0 = await pagina.locator("dialog[open] h2").textContent();
    if (!/\(0\)/.test(tit0 ?? "")) nota(v, `el número no se actualiza (${tit0})`);
    await campo.fill("");
    // Esc cierra y el foco vuelve.
    await pagina.keyboard.press("Escape");
    await pagina.waitForTimeout(600);
    const cerrado = await pagina.evaluate(
      () => !document.querySelector("dialog[data-panel-productos][open]"),
    );
    const foco = await pagina.evaluate(() => document.activeElement?.textContent?.trim());
    const despues = await pagina.evaluate(() => scrollY);
    if (!cerrado) nota(v, "Esc no cierra el panel");
    if (!/Ver productos/.test(foco ?? "")) nota(v, `el foco no vuelve al botón (${foco})`);
    if (Math.abs(despues - antes) > 2) nota(v, `la página se movió ${antes}→${despues}`);
  } catch (e) {
    nota(v, `error: ${e.message}`);
  }
  await contexto.close();
}
await navegador.close();
decir(fallos.length ? `\n${fallos.length} fallo(s)` : "\nTodo en orden");
process.exit(fallos.length ? 1 : 0);
