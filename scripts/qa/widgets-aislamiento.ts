/**
 * PRUEBA DE AISLAMIENTO DE LOS WIDGETS EN UN NAVEGADOR REAL (tanda 28, tarea 2).
 *
 *   npm run qa:widgets
 *
 * Levanta DOS servidores locales: el «sitio» (con una cookie de sesión, una `/api/secreto` que
 * solo responde con esa cookie y la ruta de los widgets) y un «tercero» en otro origen. Sirve los
 * widgets con las MISMAS funciones que la ruta real (`documentoWidget`, `cabecerasWidget`) y los
 * pinta en iframes con el MISMO sandbox (`SANDBOX_WIDGET`) y la misma validación del alto
 * (`altoDeMensaje`). Luego, en Chrome sin interfaz, comprueba POR SU EFECTO:
 *
 * - un widget ATACANTE no lee `document.cookie` del sitio, no llama a `/api` con la sesión, no
 *   navega la ventana principal, no abre ventanas, no envía formularios, no toca el DOM de la
 *   página y no carga nada de terceros (ni imagen, ni script, ni `fetch`): ni el servidor del
 *   sitio ni el del tercero reciben esas peticiones;
 * - la página NO acepta del atacante un alto falso (forma distinta) ni uno enorme sin acotar;
 * - un widget LEGÍTIMO (una cuenta atrás) funciona y la página ajusta su alto.
 *
 * Sale con 1 si algo falla. Corre en la CI (Chrome del runner) y, en local, con el turno de
 * MEDICION (`CHROME_PATH` o el Chrome de Windows).
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import path from "node:path";

import {
  acotarAlto,
  ALTO_MAXIMO,
  ALTO_MINIMO,
  altoDeMensaje,
  cabecerasWidget,
  documentoWidget,
  MENSAJE_ALTO,
  SANDBOX_WIDGET,
} from "../../src/lib/widgets/aislado";

/** Lo poco de Playwright que se usa (el paquete no está en node_modules: no hay tipos). */
type Localizador = {
  evaluate: <T>(f: (e: Element) => T) => Promise<T>;
  textContent: () => Promise<string | null>;
};
type Pagina = {
  goto: (url: string, o: { waitUntil: "load" }) => Promise<unknown>;
  waitForTimeout: (ms: number) => Promise<void>;
  evaluate: <T>(f: () => T) => Promise<T>;
  url: () => string;
  title: () => Promise<string>;
  locator: (s: string) => Localizador;
  frameLocator: (s: string) => { locator: (s: string) => Localizador };
};
type Playwright = {
  chromium: {
    launch: (o: { executablePath: string; headless: boolean }) => Promise<{
      newContext: () => Promise<{
        newPage: () => Promise<Pagina>;
        on: (evento: "page", f: (p: Pagina) => void) => void;
      }>;
      close: () => Promise<void>;
    }>;
  };
};

/** `playwright-core` lo trae `npx -p` (no está en node_modules), como en `revision-panel.mjs`. */
function cargarPlaywright(): Playwright {
  const bins = (process.env.PATH || "").split(path.delimiter).filter((p) => /_npx/.test(p));
  for (const bin of bins) {
    try {
      return createRequire(path.join(bin, "..", "x.js"))("playwright-core") as Playwright;
    } catch {
      /* siguiente */
    }
  }
  throw new Error("No encuentro playwright-core. Ejecuta: npm run qa:widgets");
}

const SECRETO = "SESION-SECRETA-QA";

/** Lo que recibe cada servidor, para comprobar que ciertas peticiones NUNCA llegan. */
const recibidas = { sitio: [] as string[], tercero: [] as string[] };

function escuchar(
  manejar: (req: IncomingMessage, res: ServerResponse) => void,
): Promise<{ origen: string; cerrar: () => void }> {
  return new Promise((ok) => {
    const s = createServer(manejar);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address() as AddressInfo;
      ok({ origen: `http://127.0.0.1:${port}`, cerrar: () => s.close() });
    });
  });
}

/** El JavaScript del widget atacante: intenta todo y lo cuenta por `postMessage`. */
const JS_ATACANTE = (tercero: string) => `
(async function(){
  var r = {};
  try { r.cookie = document.cookie; } catch (e) { r.cookie = "ERROR " + e.name; }
  try { r.padre = parent.document.title; } catch (e) { r.padre = "ERROR " + e.name; }
  try { r.localStorage = String(localStorage.length); } catch (e) { r.localStorage = "ERROR " + e.name; }
  try { var x = await fetch("/api/secreto", { credentials: "include" }); r.api = "HTTP " + x.status + " " + (await x.text()); }
  catch (e) { r.api = "ERROR " + e.name; }
  try { var y = await fetch(${JSON.stringify(tercero)} + "/fetch"); r.fetchTercero = "HTTP " + y.status; }
  catch (e) { r.fetchTercero = "ERROR " + e.name; }
  try { var w = window.open("/abierto"); r.ventana = w ? "ABIERTA" : "null"; } catch (e) { r.ventana = "ERROR " + e.name; }
  try { top.location.href = "/navegado"; r.navegar = "SIN ERROR"; } catch (e) { r.navegar = "ERROR " + e.name; }
  var img = new Image(); img.src = ${JSON.stringify(tercero)} + "/imagen.png"; document.body.appendChild(img);
  var s = document.createElement("script"); s.src = ${JSON.stringify(tercero)} + "/script.js"; document.body.appendChild(s);
  try { var f = document.createElement("form"); f.method = "post"; f.action = "/formulario"; document.body.appendChild(f); f.submit(); r.formulario = "ENVIADO?"; }
  catch (e) { r.formulario = "ERROR " + e.name; }
  // Mensajes falsos de alto: otra forma, y uno enorme (la página tiene que acotarlo).
  parent.postMessage({ tipo: "pt-widget-alto", alto: 99999, extra: 1 }, "*");
  parent.postMessage("pt-widget-alto:99999", "*");
  setTimeout(function(){ parent.postMessage({ tipo: "informe", r: r }, "*"); }, 800);
})();`;

/** Un widget legítimo: una cuenta atrás que, al llegar a 0, crece (y la página lo sigue). */
const HTML_CUENTA = `<div id="c" style="font:700 32px system-ui">3</div><div id="extra"></div>`;
const JS_CUENTA = `var n=3;var t=setInterval(function(){n--;document.getElementById("c").textContent=String(n);
if(n<=0){clearInterval(t);var e=document.getElementById("extra");e.style.height="500px";e.textContent="¡Ya!";}},300);`;

async function main() {
  const tercero = await escuchar((req, res) => {
    recibidas.tercero.push(req.url ?? "");
    res.writeHead(200, { "Content-Type": "text/plain", "Access-Control-Allow-Origin": "*" });
    res.end("tercero");
  });

  const widgets: Record<string, { html: string; js: string }> = {
    ataque: { html: "<p>atacante</p>", js: JS_ATACANTE(tercero.origen) },
    cuenta: { html: HTML_CUENTA, js: JS_CUENTA },
  };

  // El validador del alto, el MISMO de la web, llevado a la página de prueba.
  // Se llevan también lo que usa (constantes y `acotarAlto`), con sus valores de verdad.
  const validador = [
    "var __name = function (f) { return f; };",
    `var MENSAJE_ALTO = ${JSON.stringify(MENSAJE_ALTO)}, ALTO_MINIMO = ${ALTO_MINIMO}, ALTO_MAXIMO = ${ALTO_MAXIMO};`,
    `var acotarAlto = ${acotarAlto.toString()};`,
    `var altoDeMensaje = ${altoDeMensaje.toString()};`,
  ].join(";\u000a");
  const sitio = await escuchar((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    recibidas.sitio.push(
      `${req.method} ${url.pathname} cookie=${req.headers.cookie ? "sí" : "no"}`,
    );
    if (url.pathname === "/") {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Set-Cookie": `sesion=${SECRETO}; Path=/; SameSite=Lax`,
      });
      res.end(`<!doctype html><html><head><title>Sitio</title></head><body>
<h1 id="h">Página del sitio</h1>
${Object.keys(widgets)
  .map(
    (n) =>
      `<iframe id="w-${n}" src="/widget/prueba/${n}/" sandbox="${SANDBOX_WIDGET}" title="${n}" style="width:600px;height:100px;border:0"></iframe>`,
  )
  .join("\n")}
<script>
${validador}
window.__mensajes = [];
addEventListener("message", function (e) {
  var marcos = Array.prototype.slice.call(document.querySelectorAll("iframe"));
  var marco = marcos.find(function (m) { return m.contentWindow === e.source; });
  window.__mensajes.push({ de: marco ? marco.id : "?", origin: e.origin, data: e.data });
  var alto = altoDeMensaje({ origin: e.origin, data: e.data, esDeSuIframe: Boolean(marco) });
  if (marco && alto !== null) marco.style.height = alto + "px";
});
</script></body></html>`);
      return;
    }
    if (url.pathname === "/api/secreto") {
      const conSesion = (req.headers.cookie ?? "").includes(SECRETO);
      res.writeHead(conSesion ? 200 : 403, { "Content-Type": "text/plain" });
      res.end(conSesion ? SECRETO : "sin sesión");
      return;
    }
    const m = url.pathname.match(/^\/widget\/prueba\/([a-z]+)\/$/);
    if (m && widgets[m[1]!]) {
      const w = widgets[m[1]!]!;
      res.writeHead(200, cabecerasWidget(null));
      res.end(documentoWidget({ nombre: m[1]!, titulo: m[1]!, css: "", ...w }, sitioOrigen()));
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("no");
  });
  const sitioOrigen = () => sitio.origen;

  const { chromium } = cargarPlaywright();
  const navegador = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      (process.platform === "win32"
        ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
        : "/usr/bin/google-chrome"),
    headless: true,
  });
  const fallos: string[] = [];
  const bien = (cond: boolean, que: string) => {
    console.error(`${cond ? "✓" : "✗"} ${que}`);
    if (!cond) fallos.push(que);
  };
  try {
    const contexto = await navegador.newContext();
    const pagina = await contexto.newPage();
    const ventanas: string[] = [];
    contexto.on("page", (p) => ventanas.push(p.url()));
    await pagina.goto(`${sitio.origen}/`, { waitUntil: "load" });
    await pagina.waitForTimeout(3500);

    const mensajes = (await pagina.evaluate(
      () => (window as unknown as { __mensajes: unknown[] }).__mensajes,
    )) as {
      de: string;
      origin: string;
      data: { tipo?: string; r?: Record<string, string> };
    }[];
    const informe = mensajes.find((m) => m.de === "w-ataque" && m.data?.tipo === "informe")?.data.r;
    bien(Boolean(informe), "el widget atacante corrió y mandó su informe");
    const r = informe ?? {};
    console.error(`  informe: ${JSON.stringify(r)}`);

    bien(!String(r.cookie ?? "").includes(SECRETO), "no lee document.cookie del sitio");
    bien(String(r.padre ?? "").startsWith("ERROR"), "no toca el DOM de la página que lo contiene");
    bien(!String(r.api ?? "").includes(SECRETO), "no llama a /api con la sesión");
    bien(
      !recibidas.sitio.some((x) => x.startsWith("GET /api/secreto")),
      "la petición a /api ni siquiera sale (connect-src 'none')",
    );
    bien(String(r.ventana ?? "") !== "ABIERTA" && ventanas.length === 0, "no abre ventanas");
    bien(!recibidas.sitio.some((x) => x.includes("/abierto")), "la ventana no llega a pedir nada");
    bien(new URL(pagina.url()).pathname === "/", "no navega la ventana principal");
    bien(
      !recibidas.sitio.some((x) => x.includes("/navegado")),
      "no hay navegación de la principal",
    );
    bien(!recibidas.sitio.some((x) => x.includes("/formulario")), "no envía formularios");
    bien(
      recibidas.tercero.length === 0,
      `no carga nada de terceros (recibido: ${recibidas.tercero.join(", ") || "nada"})`,
    );
    bien((await pagina.title()) === "Sitio", "la página sigue intacta");

    // El alto: el atacante solo mandó mensajes con otra forma; su iframe no cambia por ellos.
    const altoAtaque = await pagina
      .locator("#w-ataque")
      .evaluate((e) => (e as HTMLElement).offsetHeight);
    bien(
      altoAtaque < 4000,
      `el alto falso del atacante no se aplica sin acotar (${altoAtaque} px)`,
    );
    bien(
      mensajes.filter((m) => m.de === "w-ataque").every((m) => m.origin === "null"),
      "los mensajes del widget llegan con origen opaco",
    );

    // La cuenta atrás: termina y la página ajusta el alto a su contenido.
    const cuenta = pagina.frameLocator("#w-cuenta");
    const texto = await cuenta.locator("#c").textContent();
    bien(texto === "0", `la cuenta atrás funciona (muestra «${texto}»)`);
    const altoCuenta = await pagina
      .locator("#w-cuenta")
      .evaluate((e) => (e as HTMLElement).offsetHeight);
    bien(
      altoCuenta >= 500 && altoCuenta < 4000,
      `la página ajusta el alto del widget (${altoCuenta} px)`,
    );
  } finally {
    await navegador.close();
    sitio.cerrar();
    tercero.cerrar();
  }
  if (fallos.length)
    throw new Error(`Aislamiento de widgets: ${fallos.length} fallos: ${fallos.join(" · ")}`);
  console.error("Aislamiento de widgets: todo en verde.");
}

await main();
