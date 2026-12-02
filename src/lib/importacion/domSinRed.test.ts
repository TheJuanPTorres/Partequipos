import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { Window } from "happy-dom";

import { DomSinRed } from "./domSinRed";

/*
 * GUARDARRAÍL: al importar HTML con un `<iframe>`, una hoja de estilo o un script externos, el
 * importador NO sale a la red ni ejecuta nada. Se mide con un servidor local que anota cada
 * petición que recibe.
 */
const peticiones: string[] = [];
let servidor: http.Server;
let origen = "";

before(async () => {
  servidor = http.createServer((req, res) => {
    peticiones.push(req.url ?? "");
    res.writeHead(200, { "content-type": "text/html" });
    res.end("<p>ok</p>");
  });
  await new Promise<void>((listo) => servidor.listen(0, "127.0.0.1", listo));
  origen = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((listo) => servidor.close(() => listo())));

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));
const html = (marca: string) => `
  <p>Texto del artículo</p>
  <iframe src="${origen}/iframe-${marca}"></iframe>
  <link rel="stylesheet" href="${origen}/estilos-${marca}.css">
  <script src="${origen}/script-${marca}.js"></script>
  <script>globalThis.__ejecutado_${marca} = true;</script>`;

describe("el DOM de los importadores no sale a la red ni ejecuta nada", () => {
  it("CONTROL: con los valores por defecto de happy-dom, el iframe o la hoja de estilo SÍ se piden", async () => {
    const w = new Window();
    w.document.write(`<!doctype html><html><body>${html("defecto")}</body></html>`);
    await esperar(800);
    const pedidas = peticiones.filter((p) => p.includes("defecto"));
    // Si esto deja de cumplirse, la versión nueva ya no carga nada por defecto: la prueba de
    // abajo seguiría valiendo, pero este control ya no demostraría nada.
    assert.ok(
      pedidas.length > 0,
      "happy-dom ya no pide iframes ni hojas de estilo por defecto: revisar este control",
    );
    await w.happyDOM?.close?.();
  });

  it("con `DomSinRed` no sale NINGUNA petición y el script no se ejecuta", async () => {
    const dom = new DomSinRed(html("seguro"));
    await esperar(800);
    assert.deepEqual(
      peticiones.filter((p) => p.includes("seguro")),
      [],
    );
    assert.equal((globalThis as Record<string, unknown>).__ejecutado_seguro, undefined);
    // Y el árbol sigue ahí para el conversor.
    assert.equal(dom.window.document.querySelector("p")?.textContent, "Texto del artículo");
    assert.equal(dom.window.document.querySelectorAll("iframe").length, 1);
  });

  it("el árbol que ve el conversor es EL MISMO que con los valores por defecto", () => {
    // HTML inventado, con la forma del de WordPress y Elementor: contenedores, estilos en línea,
    // listas, tabla, imágenes, un vídeo incrustado y entidades.
    const muestra = `
      <div class="elementor-widget-container"><h2 style="text-align:center"><strong>Título de prueba</strong></h2>
      <p>Texto con <b>negrita</b>, <em>cursiva</em>, <span style="font-weight:700">peso en línea</span>
      y un <a href="/contactanos/" target="_blank" rel="noopener">enlace</a> &amp; una entidad.</p>
      <ul><li>Uno</li><li>Dos <ol><li>Dos a</li></ol></li></ul>
      <table><tbody><tr><td>Celda 1</td><td>Celda 2</td></tr></tbody></table>
      <figure><img src="https://ejemplo.invalid/foto.jpg" alt="Foto de prueba" width="800" height="600"></figure>
      <iframe src="https://ejemplo.invalid/video" width="560" height="315"></iframe>
      <blockquote><p>Una cita</p></blockquote></div>`;
    const porDefecto = new Window({ settings: { disableIframePageLoading: true } });
    porDefecto.document.write(`<!doctype html><html><body>${muestra}</body></html>`);
    const seguro = new DomSinRed(muestra);
    assert.equal(seguro.window.document.body.innerHTML, porDefecto.document.body.innerHTML);
    assert.equal(seguro.window.document.body.textContent, porDefecto.document.body.textContent);
    assert.equal(seguro.window.document.querySelectorAll("*").length > 15, true);
  });

  it("los tres importadores usan `DomSinRed` y ninguno crea una ventana por su cuenta", () => {
    const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
    for (const script of [
      "scripts/blog/importar-wordpress.ts",
      "scripts/contenido-real/importar.ts",
      "scripts/maquinaria/importar-fichas.ts",
    ]) {
      const fuente = fs.readFileSync(path.join(raiz, script), "utf8");
      // Con `ok` y no con `match`: al fallar, `match` vuelca el fichero entero.
      assert.ok(/JSDOM: DomSinRed/.test(fuente), `${script} no usa DomSinRed`);
      assert.ok(!/new Window\(/.test(fuente), `${script} crea una ventana sin los ajustes`);
      assert.ok(!/from "happy-dom"/.test(fuente), `${script} importa happy-dom por su cuenta`);
    }
  });

  it("y ningún otro fichero del repositorio crea una ventana de happy-dom sin pasar por aquí", () => {
    const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
    const culpables: string[] = [];
    const recorrer = (carpeta: string) => {
      for (const e of fs.readdirSync(carpeta, { withFileTypes: true })) {
        const ruta = path.join(carpeta, e.name);
        if (e.isDirectory()) {
          if (e.name !== "node_modules" && !e.name.startsWith(".")) recorrer(ruta);
        } else if (/\.(ts|tsx|mjs|js)$/.test(e.name) && !ruta.includes("domSinRed")) {
          if (/from ["']happy-dom["']/.test(fs.readFileSync(ruta, "utf8"))) {
            culpables.push(path.relative(raiz, ruta));
          }
        }
      }
    };
    recorrer(path.join(raiz, "src"));
    recorrer(path.join(raiz, "scripts"));
    assert.deepEqual(culpables, []);
  });
});
