/**
 * Revisión del panel EN PANTALLA, con una cuenta de editor, contra un preview.
 *
 *   npm run panel:revision -- <url-del-preview>
 *
 * Por qué así: la revisión pintada (CLAUDE.md §10.14) necesita una sesión, y la
 * contraseña no puede pasar por el agente ni por ningún registro. El script la
 * lee él mismo de `.env.editor-preview.local` (lo rellena dirección), la teclea
 * en el formulario de acceso y no la imprime nunca: solo dice qué CLAVES
 * encontró. El agente no abre ese fichero.
 *
 * - Va SOLO contra un preview: rechaza `partequipos.vercel.app` y cualquier
 *   host que no sea un despliegue `*.vercel.app` del proyecto.
 * - El token de la protección de Vercel (`VERCEL_AUTOMATION_BYPASS_SECRET`,
 *   cargado por `scripts/preview/con-entorno.ts`) va en una cabecera y solo a
 *   ese origen.
 * - Capturas a 1440 y a 390 de: portada del panel, Imágenes, Páginas, Modelos,
 *   el global «SEO y datos de la empresa», Documentos, el global «Ficha de
 *   producto» y el formulario de edición del primer modelo, de la primera
 *   categoría técnica y de un equipo nuevo con PDF. Se guardan FUERA del
 *   repositorio, en `Desktop/partequipos-cierre/capturas/panel-<fecha>/`.
 * - Además lista los textos visibles que parecen inglés (palabras de una lista
 *   corta), los errores de consola y las peticiones que fallan (solo host y
 *   ruta), para no depender solo de mirar.
 * - Navegador: Chrome instalado (otra ruta con `CHROME_PATH`).
 * - Modo `imagenes <carpeta>`: sube imágenes de prueba, lee lo guardado y las borra (reducción al
 *   subir, 2026-11-23).
 * - Modos (tercer argumento): `ficha` (aviso de más de 4 «Destacar»), `acceso`
 *   (la pantalla de acceso, §17–§19 de decisiones-panel.md), `avisos` (los
 *   avisos del panel, §22), `listas` (estados, fechas, miniaturas y ordenar,
 *   filtrar y buscar, §24), `orden` (las listas de tipos y equipos nuevos de Case por su
 *   «Orden», #379), `arrastrar` (ordena «Categorías de maquinaria nueva» arrastrando y lo
 *   devuelve a como estaba, #441), `pestanas` (cada pestaña de una ficha de maquinaria y una de
 *   lubricantes, solo a 1440, #507), `publicar` (publicar y despublicar en bloque las filas QA- de
 *   artículos y páginas, que deja como estaban) y `oscuro`, solo o detrás de otro modo
 *   («avisos oscuro»). Sin modo, la pasada normal en claro.
 * - Modo `vista-previa` (tanda 27 t5): el ojo de «Fotos y archivos» y de «Elegir existente», con
 *   capturas de la ventana de una imagen, un PDF, un vídeo y una fuente; solo lee.
 * - Modo `copiar` (tanda 27 t4): «Copiar dirección» en Imágenes, Documentos y Vídeos (el botón en
 *   todas las filas, el portapapeles con la dirección y «Copiada» por aria-live) y en «Elegir
 *   existente» (copia sin elegir la fila); solo lee.
 * - Modo `archivo-viejo` (subida a Payload 3.90): `archivo-viejo crear` sube una imagen «QA- archivo
 *   viejo» contra un preview con el código anterior; `archivo-viejo`, contra el preview nuevo,
 *   comprueba que se sirve, le cambia el alt y la borra. Solo toca esa imagen.
 * - Modo `vista-rapida` (tanda 28 t1): la miniatura de una fila abre la ventana con sus fotos y
 *   datos (usadas, nuevas, modelos, marcas y artículos); teclado, «Siguiente», foco y 403 sin
 *   sesión; solo lee.
 * - Modo `orden-menu` (JP, 2026-12-04): «Ordenar el menú» en tres zonas, a 1440×900, 1366×768, 1280×720,
 *   720×450 y en el cajón a 390; cambia el orden y lo restaura.
 * - Modo `sinonimo` (#631): «Crear sinónimo» desde «Búsquedas sin resultado», por efecto; crea una
 *   búsqueda de prueba y devuelve «Sinónimos propios» a como estaba.
 * - No escribe nada en el panel, salvo el modo `arrastrar`, que cambia el orden y lo devuelve: solo navega y lee. En modo `ficha` pulsa
 *   «Guardar» con 5 «Destacar» marcados, que la validación rechaza, y comprueba
 *   después en la API que no se guardó nada.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { instalarDerivacion } from "../../src/lib/preview/derivacion.mjs";
import { contraste } from "../../src/lib/qa/contraste.mjs";
import { hallazgoDeCorte, navegadorSinCortePorRed } from "../../src/lib/qa/esperasPanel.mjs";

/*
 * `playwright-core` NO está en node_modules: lo trae `npx -p`, igual que
 * `puppeteer-core` en `vuelo-pie.mjs`. Un `import` de ES no mira en la carpeta
 * de npx, así que se resuelve desde ella.
 */
function cargarPlaywright() {
  const bins = (process.env.PATH || "").split(path.delimiter).filter((p) => /_npx/.test(p));
  for (const bin of bins) {
    try {
      return createRequire(path.join(bin, "..", "x.js"))("playwright-core");
    } catch {
      /* siguiente */
    }
  }
  throw new Error("No encuentro playwright-core. Ejecuta: npm run panel:revision -- <url>");
}
const { chromium } = cargarPlaywright();

const FICHERO_CUENTA = ".env.editor-preview.local";
const DOMINIO_PRODUCCION = "partequipos.vercel.app";

const decir = (texto) =>
  process.stdout.write(`${texto}
`);

function fallar(mensaje) {
  console.error(`✗ ${mensaje}`);
  process.exit(1);
}

// --- Preview --------------------------------------------------------------
const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!base) fallar("Uso: npm run panel:revision -- <url del preview> [ficha|acceso|oscuro]");
// `ficha`: además, el aviso de más de 4 «Destacar» y la vista de subir un PDF.
// `oscuro` puede ir solo o detrás de otro modo («avisos oscuro»).
const OSCURO = process.argv.slice(3).includes("oscuro");
const MODO = (process.argv.slice(3).find((a) => a !== "oscuro") ?? "").trim();
const { hostname, origin } = new URL(base);
if (hostname === DOMINIO_PRODUCCION || !/^partequipos-[a-z0-9-]+\.vercel\.app$/.test(hostname)) {
  fallar(`Solo contra un preview del proyecto (*.vercel.app), no «${hostname}».`);
}
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? "";
if (!bypass) fallar("Falta el token de la protección: ejecútalo con npm run panel:revision.");

// --- Cuenta: se lee aquí y no sale de este proceso ------------------------
const ruta = path.resolve(FICHERO_CUENTA);
if (!fs.existsSync(ruta)) fallar(`Falta ${FICHERO_CUENTA} en la raíz del repo.`);
const cuenta = {};
for (const linea of fs.readFileSync(ruta, "utf8").split(/\r?\n/)) {
  const m = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (m) cuenta[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
}
const claves = Object.keys(cuenta);
const claveCorreo = claves.find((c) => /EMAIL|CORREO|USUARIO|USER/i.test(c));
const claveClave = claves.find((c) => /PASS|CONTRASE|CLAVE/i.test(c));
decir(`cuenta: claves encontradas ${claves.join(", ") || "(ninguna)"}`);
if (!claveCorreo || !claveClave || !cuenta[claveCorreo] || !cuenta[claveClave]) {
  fallar(
    "No encuentro correo y contraseña en el fichero de la cuenta (solo se listan las claves).",
  );
}

// --- Capturas -------------------------------------------------------------
const fecha = `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}${MODO ? `-${MODO}` : ""}${OSCURO ? "-oscuro" : ""}`;
const salida = path.join(
  os.homedir(),
  "Desktop",
  "partequipos-cierre",
  "capturas",
  `panel-${fecha}`,
);
fs.mkdirSync(salida, { recursive: true });

const ANCHOS = [
  { nombre: "1440", viewport: { width: 1440, height: 900 }, movil: false },
  { nombre: "movil", viewport: { width: 390, height: 844 }, movil: true },
];
const PANTALLAS_TODAS = [
  { nombre: "portada", ruta: "/admin" },
  { nombre: "imagenes", ruta: "/admin/collections/media" },
  { nombre: "paginas", ruta: "/admin/collections/paginas" },
  { nombre: "modelos", ruta: "/admin/collections/modelos-repuesto" },
  // El global con el horario, las imágenes (logo e imagen al compartir) y el contacto.
  { nombre: "seo-empresa", ruta: "/admin/globals/seo" },
  // Ficha de producto V2: los PDF y lo común a todas las fichas.
  { nombre: "documentos", ruta: "/admin/collections/documentos" },
  { nombre: "ficha-producto", ruta: "/admin/globals/ficha-producto" },
];
// Formularios de edición: el primer registro de cada lista.
const FORMULARIOS_TODOS = [
  { nombre: "formulario-modelo", coleccion: "modelos-repuesto" },
  // Sin página propia: el SEO guiado tiene que decirlo.
  { nombre: "formulario-categoria-tecnica", coleccion: "categorias-tecnicas" },
  // Un equipo con ficha técnica («Destacar» e «Icono») y PDF, si lo hay.
  {
    nombre: "formulario-equipo-nuevo",
    coleccion: "equipos-nuevos",
    filtro: "?where[fichaTecnicaPdf][exists]=true",
  },
];
/*
 * Modo `nuevos` (`npm run panel:revision -- <preview> nuevos`): solo lo que ha
 * entrado en el panel desde la última revisión (2026-10-13): las marcas de
 * usados y su campo en los equipos, y lo nuevo de repuestos (fondo de la
 * marca, imagen del tipo, orden e icono de las categorías técnicas y el
 * global de las páginas de marca). Menos pantallas: menos memoria y tiempo.
 */
const PANTALLAS_NUEVAS = [
  { nombre: "portada", ruta: "/admin" },
  { nombre: "lista-marcas-usada", ruta: "/admin/collections/marcas-usada" },
  { nombre: "lista-equipos-usados", ruta: "/admin/collections/equipos-usados" },
  { nombre: "lista-categorias-tecnicas", ruta: "/admin/collections/categorias-tecnicas" },
  { nombre: "repuestos-marca", ruta: "/admin/globals/repuestos-marca" },
];
const FORMULARIOS_NUEVOS = [
  { nombre: "formulario-marca-usada", coleccion: "marcas-usada" },
  { nombre: "formulario-equipo-usado", coleccion: "equipos-usados" },
  { nombre: "formulario-marca-repuestos", coleccion: "marcas" },
  { nombre: "formulario-tipo-repuestos", coleccion: "tipos-equipo" },
  { nombre: "formulario-categoria-tecnica", coleccion: "categorias-tecnicas" },
  { nombre: "formulario-equipo-nuevo", coleccion: "equipos-nuevos" },
];
/*
 * Modo `marca-nueva` (2026-11-09): solo el formulario de una marca de maquinaria nueva, para el
 * runbook de la portada: dónde están «PORTADA: tarjeta…» y «Foto de la marca (fondo de su página)».
 */
const FORMULARIOS_MARCA_NUEVA = [
  {
    nombre: "formulario-marca-nueva",
    coleccion: "marcas-maquinaria",
    filtro: "?where[slug][equals]=case-construction",
  },
];
const PANTALLAS =
  MODO === "nuevos" ? PANTALLAS_NUEVAS : MODO === "marca-nueva" ? [] : PANTALLAS_TODAS;
const FORMULARIOS =
  MODO === "nuevos"
    ? FORMULARIOS_NUEVOS
    : MODO === "marca-nueva"
      ? FORMULARIOS_MARCA_NUEVA
      : FORMULARIOS_TODOS;
// Palabras inglesas que no deberían verse en un panel en español.
const INGLES =
  /\b(Create New|Search|Filters?|Columns|Loading|Save|Delete|Upload|Collections|Globals|Dashboard|Log ?out|Sign in|Login|No results|Nothing found|Per Page|Sort|Edit|Back|Settings|Previous|Next)\b/;

const navegador = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
// «networkidle» no puede vencer: espera a «load» y a la red en reposo solo un rato
// (src/lib/qa/esperasPanel.mjs). Antes, una pantalla que no dejaba de pedir cortaba la pasada.
navegadorSinCortePorRed(navegador);
const hallazgos = [];

/** Espera a que la foto de la vista rápida cargue (o falle) y devuelve si se ve y su tamaño. */
const esperarFoto = (ventana) =>
  ventana
    .locator("img.pq-vp__imagen")
    .first()
    .evaluate(
      (img) =>
        new Promise((listo) => {
          const medir = () => {
            const r = img.getBoundingClientRect();
            listo({
              cargada: img.complete && img.naturalWidth > 0,
              ancho: Math.round(r.width),
              alto: Math.round(r.height),
            });
          };
          if (img.complete) return medir();
          img.addEventListener("load", medir, { once: true });
          img.addEventListener("error", medir, { once: true });
          setTimeout(medir, 15_000);
        }),
    )
    .catch(() => ({ cargada: false, ancho: 0, alto: 0 }));

try {
  for (const ancho of ANCHOS) {
    const contexto = await navegador.newContext({
      viewport: ancho.viewport,
      isMobile: ancho.movil,
      hasTouch: ancho.movil,
      locale: "es-CO",
      // Modo `barra`: vídeo de la pasada, para ver las animaciones (tanda 30, T3 v2).
      ...(MODO === "barra" || MODO === "orden-menu"
        ? { recordVideo: { dir: path.join(salida, `video-${ancho.nombre}`), size: ancho.viewport } }
        : {}),
    });
    // El token solo a ese origen, nunca a terceros (`derivacion.mjs`).
    await instalarDerivacion(contexto, origin, bypass);
    // Modo `oscuro`: la misma pasada con el tema oscuro, como entra el usuario
    // (cookie `payload-theme`, CLAUDE.md §10.23). Sin modo, el claro.
    await contexto.addCookies([
      { name: "payload-theme", value: OSCURO ? "dark" : "light", url: origin },
    ]);
    // Desde la tanda 29 t5 el tema lo decide la elección del usuario (`TemaPanel`, por defecto
    // «Según la hora»), que pisaría la cookie: se le dice al navegador la misma que la cookie, en
    // cada carga (el modo `acceso` cambia la cookie entre pasadas).
    await contexto.addInitScript(() => {
      const tema = /(?:^|; )payload-theme=(light|dark)/.exec(document.cookie)?.[1];
      if (tema) window.localStorage.setItem("pq-tema", tema === "dark" ? "oscuro" : "claro");
    });
    /*
     * Y la elección guardada en la CUENTA manda sobre las dos (`TemaPanel`): con «Según la hora»,
     * de noche, la pasada «claro» pintaba en oscuro (pasada de C, 2026-12-04). Se responde aquí la
     * lectura de esa preferencia con el tema de la pasada, sin escribir nada en la cuenta. Se
     * registra DESPUÉS de la derivación, así que corre antes; lo demás sigue a la derivación.
     */
    await contexto.route(`${origin}/api/payload-preferences/pq-tema*`, (ruta) => {
      if (ruta.request().method() !== "GET") return ruta.fallback();
      return ruta.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ key: "pq-tema", value: OSCURO ? "oscuro" : "claro" }),
      });
    });
    let pagina = await contexto.newPage();
    const errores = [];
    // Rutas que el propio script pide A PROPÓSITO para ver que el servidor las niega (sin
    // sesión, por ejemplo): su 4xx es lo esperado y no cuenta como error ni como petición fallida.
    const sondas = new Set();
    const esSonda = (u) => {
      try {
        return sondas.has(new URL(u).pathname);
      } catch {
        return false;
      }
    };
    pagina.on(
      "console",
      (m) =>
        m.type() === "error" && !esSonda(m.location().url) && errores.push(m.text().slice(0, 200)),
    );
    // Peticiones que fallan (p. ej. una miniatura que no carga y sale como icono).
    // Solo host y ruta: sin query, que podría llevar algo que no debe salir.
    const fallidas = [];
    // El host solo si es el del preview: de otros orígenes (el Blob, por
    // ejemplo) se anota «otro-origen», para que ningún fichero de hallazgos
    // lleve el nombre de un almacén.
    const sinQuery = (u) => {
      const x = new URL(u);
      return `${x.origin === origin ? x.host : "otro-origen"}${x.pathname}`;
    };
    pagina.on("requestfailed", (r) =>
      fallidas.push(`${sinQuery(r.url())} — ${r.failure()?.errorText ?? "fallo"}`),
    );
    pagina.on(
      "response",
      (r) =>
        r.status() >= 400 &&
        !esSonda(r.url()) &&
        fallidas.push(`${sinQuery(r.url())} — HTTP ${r.status()}`),
    );

    /*
     * Modo `acceso` (`npm run panel:revision -- <preview> acceso`): la
     * pantalla de acceso en claro y en oscuro (cookie `payload-theme`, como
     * entra el usuario, §10.23), un error con un correo que NO existe (no
     * suma intentos a ninguna cuenta), el orden del tabulador y, al entrar,
     * que respeta la redirección pedida.
     */
    const REDIRECCION = "/admin/collections/media";
    if (MODO === "acceso") {
      for (const tema of ["light", "dark"]) {
        await contexto.addCookies([{ name: "payload-theme", value: tema, url: origin }]);
        await pagina.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        const fichero = path.join(salida, `acceso-${tema}-${ancho.nombre}.png`);
        await pagina.screenshot({ path: fichero, fullPage: true });
        decir(`✓ acceso ${tema} (${ancho.nombre}) → ${path.basename(fichero)}`);
        if (tema === "light") {
          const tabulador = [];
          await pagina.locator("body").focus();
          for (let i = 0; i < 6; i++) {
            await pagina.keyboard.press("Tab");
            tabulador.push(
              await pagina.evaluate(() => {
                const e = document.activeElement;
                const etiqueta = e?.labels?.[0]?.textContent ?? e?.textContent ?? "";
                return `${e?.tagName.toLowerCase()} «${etiqueta.trim().slice(0, 40)}»`;
              }),
            );
          }
          const estado = await pagina.evaluate(() => ({
            h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()),
            microsoft: [...document.querySelectorAll(".pq-acceso__boton--secundario")].map((b) => ({
              texto: b.textContent.trim(),
              desactivado: b.disabled === true,
            })),
            etiquetas: [...document.querySelectorAll(".pq-acceso input")].map(
              (i) => i.labels?.[0]?.textContent.trim() ?? "(sin etiqueta)",
            ),
          }));
          hallazgos.push({ pantalla: "acceso", ancho: ancho.nombre, tabulador, ...estado });
        }
      }
      await contexto.addCookies([{ name: "payload-theme", value: "light", url: origin }]);
      await pagina.locator('input[name="email"]').fill("revision-acceso@ejemplo.invalid");
      await pagina.locator('input[name="password"]').fill("no-es-la-clave");
      await pagina.locator('button[type="submit"]').click();
      await pagina.locator(".pq-acceso__alerta:not(:empty)").waitFor({ timeout: 20_000 });
      await pagina.waitForTimeout(500);
      const fichero = path.join(salida, `acceso-error-${ancho.nombre}.png`);
      await pagina.screenshot({ path: fichero, fullPage: true });
      const error = await pagina.evaluate(() => ({
        alerta: document.querySelector(".pq-acceso__alerta")?.textContent.trim(),
        rol: document.querySelector(".pq-acceso__alerta")?.getAttribute("role"),
        camposInvalidos: document.querySelectorAll('.pq-acceso input[aria-invalid="true"]').length,
        url: location.pathname,
      }));
      hallazgos.push({ pantalla: "acceso-error", ancho: ancho.nombre, ...error });
      decir(`✓ acceso con error (${ancho.nombre}) → ${path.basename(fichero)}`);
      await pagina.goto(`${base}/admin/login?redirect=${encodeURIComponent(REDIRECCION)}`, {
        waitUntil: "networkidle",
      });
    } else {
      await pagina.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
    }
    // Con mensaje fijo: la traza de un error de Playwright podría llevar lo
    // tecleado, y la contraseña no puede salir de este proceso.
    try {
      await pagina.locator('input[name="email"]').fill(cuenta[claveCorreo]);
      await pagina.locator('input[name="password"]').fill(cuenta[claveClave]);
    } catch {
      fallar(`No se pudo rellenar el formulario de acceso (${ancho.nombre}).`);
    }
    await Promise.all([
      pagina.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 30_000 }),
      pagina.locator('button[type="submit"]').click(),
    ]).catch(() => fallar(`No se pudo iniciar sesión (${ancho.nombre}).`));

    if (MODO === "acceso") {
      await pagina.waitForLoadState("networkidle");
      const llegada = new URL(pagina.url()).pathname.replace(/\/$/, "");
      // Con sesión abierta, /admin/login no se pinta: redirige al panel.
      await pagina.goto(`${base}/admin/login`, { waitUntil: "networkidle" });
      const conSesion = new URL(pagina.url()).pathname.replace(/\/$/, "");
      hallazgos.push({ pantalla: "acceso-entrada", ancho: ancho.nombre, llegada, conSesion });
      decir(
        `✓ entrada (${ancho.nombre}): llega a ${llegada}; /admin/login con sesión → ${conSesion}`,
      );
      if (llegada !== REDIRECCION) fallar(`No respetó la redirección: llegó a ${llegada}.`);
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `facil` (2026-11-23, tarea 3, fase 2): la EDICIÓN FÁCIL de las fichas de producto. Por
     * colección (las de `… facil <col1,col2>`; por defecto nuevas, modelos y usadas), la lista y la
     * cabecera de la primera ficha, y si salen el resumen «Así se ve hoy en la web», la columna
     * «Estado», los interruptores y las sugerencias. Solo lee.
     */
    if (MODO === "facil") {
      const colecciones = (process.argv[4] ?? "equipos-nuevos,modelos-repuesto,equipos-usados")
        .split(",")
        .filter(Boolean);
      for (const coleccion of colecciones) {
        await pagina.goto(`${base}/admin/collections/${coleccion}?limit=5&sort=id`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(1500);
        await pagina.screenshot({
          path: path.join(salida, `lista-${coleccion}-${ancho.nombre}.png`),
          fullPage: true,
        });
        const lista = await pagina.evaluate(() => ({
          columnas: [...document.querySelectorAll("table thead th")].map((th) =>
            th.textContent.trim(),
          ),
          celdasNombre: document.querySelectorAll(".pq-celda-nombre").length,
          estados: [...document.querySelectorAll(".pq-insignia")].map((e) => e.textContent.trim()),
          interruptores: document.querySelectorAll('[role="switch"]').length,
        }));
        // `… facil <colecciones> <id>`: esa ficha en lugar de la primera.
        const primera = /^\d+$/.test(process.argv[5] ?? "")
          ? Number(process.argv[5])
          : await pagina.evaluate(
              async (r) =>
                (await (await fetch(r, { credentials: "include" })).json())?.docs?.[0]?.id,
              `${base}/api/${coleccion}?limit=1&sort=id&depth=0`,
            );
        let ficha = null;
        if (primera) {
          await pagina.goto(`${base}/admin/collections/${coleccion}/${primera}`, {
            waitUntil: "networkidle",
          });
          await pagina.waitForTimeout(2500);
          await pagina.screenshot({
            path: path.join(salida, `ficha-${coleccion}-${ancho.nombre}.png`),
            fullPage: false,
          });
          // Las filas de una lista (los productos de lubricante): su etiqueta, a la vista.
          const etiquetas = pagina.locator(".pq-etiqueta-producto");
          if ((await etiquetas.count()) > 0) {
            await etiquetas.first().scrollIntoViewIfNeeded();
            await pagina.waitForTimeout(500);
            await pagina.screenshot({
              path: path.join(salida, `filas-${coleccion}-${ancho.nombre}.png`),
              fullPage: false,
            });
          }
          ficha = await pagina.evaluate(() => ({
            filas: [...document.querySelectorAll(".pq-etiqueta-producto")]
              .slice(0, 6)
              .map((e) => e.textContent.trim()),
            resumen:
              document.querySelector(".pq-resumen-web__completa strong")?.textContent?.trim() ??
              null,
            falta:
              document.querySelector(".pq-resumen-web__barra-texto span")?.textContent?.trim() ??
              null,
            estado:
              document.querySelector(".pq-resumen-web .pq-insignia")?.textContent?.trim() ?? null,
            verEnLaWeb: Boolean(document.querySelector(".pq-resumen-web__ver")),
            sugerencias: [...document.querySelectorAll(".pq-sugerencias")].map((s) =>
              s.textContent.trim().slice(0, 120),
            ),
          }));
        }
        hallazgos.push({ pantalla: `facil-${coleccion}`, ancho: ancho.nombre, lista, ficha });
        decir(
          `✓ ${coleccion} (${ancho.nombre}): ${lista.celdasNombre} nombres con foto, estados ${[...new Set(lista.estados)].join("/") || "-"}, ${lista.interruptores} interruptores · ficha ${primera ?? "-"}: ${ficha?.estado ?? "-"}, ${ficha?.resumen ?? "sin resumen"}${ficha?.verEnLaWeb ? ", «Ver en la web»" : ""}${ficha?.sugerencias?.length ? ` · sugerencias: ${ficha.sugerencias.join(" | ")}` : ""}`,
        );
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `bloque` (2026-11-23, #558): CAMBIOS EN BLOQUE y DUPLICAR, por efecto (§10.15), a 1440.
     * En usadas y nuevas marca las 2 primeras filas visibles y en la web y disponibles, pulsa cada
     * acción («Sí, hacerlo»), y lee por la API con la sesión que solo cambian esas 2 (las otras 8
     * de la página, no); al final tienen que quedar como estaban (si no, se devuelven). Después,
     * «Duplicar» desde el formulario de una de ellas: la copia lleva «(copia)», otra dirección y
     * nace oculta, el original no cambia, y la copia se BORRA.
     */
    /*
     * Modo `publicar` (2026-11-28, dirección): PUBLICAR Y DESPUBLICAR EN BLOQUE, los botones de
     * Payload 3.89 en la barra de selección (PublishMany/UnpublishMany), en artículos y páginas, a
     * 1440. Solo con las filas «QA- publicar en bloque» que crea
     * `scripts/qa/filas-qa-borradores.ts crear` (publicadas): las marca, «Despublicar» →
     * «Confirmar», comprueba en la API que quedaron en borrador; «Publicar» → «Confirmar», que
     * vuelven a publicadas. Acaban como empezaron. Las demás filas, sin tocar.
     */
    if (MODO === "publicar") {
      if (ancho.movil) {
        await contexto.close();
        continue;
      }
      const api = (ruta) =>
        pagina.evaluate(async (r) => {
          const res = await fetch(r, { credentials: "include" });
          return { estado: res.status, cuerpo: await res.json().catch(() => null) };
        }, `${base}/api${ruta}`);
      const MARCA = "QA- publicar en bloque";
      const filtro = `where[titulo][like]=${encodeURIComponent(MARCA)}`;
      const resultado = [];
      const ok = (texto, bien) => {
        resultado.push(`${bien ? "✓" : "✗"} ${texto}`);
        decir(`${bien ? "✓" : "✗"} ${texto}`);
      };
      const estados = async (coleccion) => {
        const { cuerpo } = await api(`/${coleccion}?${filtro}&draft=true&depth=0&limit=10&sort=id`);
        return (cuerpo?.docs ?? []).map((d) => ({ id: d.id, titulo: d.titulo, estado: d._status }));
      };
      const todasNoQa = async (coleccion) => {
        const { cuerpo } = await api(`/${coleccion}?draft=true&depth=0&limit=0&sort=id`);
        return Object.fromEntries(
          (cuerpo?.docs ?? [])
            .filter((d) => !String(d.titulo ?? "").startsWith(MARCA))
            .map((d) => [d.id, d._status]),
        );
      };
      for (const coleccion of ["articulos", "paginas"]) {
        const inicial = await estados(coleccion);
        if (inicial.length !== 2 || !inicial.every((d) => d.titulo.startsWith(MARCA))) {
          ok(
            `${coleccion}: hacen falta las 2 filas «${MARCA}» (filas-qa-borradores.ts crear)`,
            false,
          );
          continue;
        }
        const otrasAntes = await todasNoQa(coleccion);
        const ruta = `/admin/collections/${coleccion}?${filtro}&sort=id&limit=10`;
        for (const [boton, esperado] of [
          ["Despublicar", "draft"],
          ["Publicar", "published"],
        ]) {
          await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
          await pagina.waitForTimeout(1500);
          const filas = pagina.locator("table tbody tr");
          const n = await filas.count();
          if (n !== 2) {
            ok(`${coleccion}: la lista filtrada enseña ${n} filas (esperadas 2)`, false);
            break;
          }
          for (let i = 0; i < n; i++)
            await filas.nth(i).locator('input[type="checkbox"]').first().check();
          // A 1440 la barra es `.list-selection` (ListSelection_v4, en la cabecera de la lista);
          // `.collection-list__list-selection` solo existe en pantallas pequeñas (Payload 3.89).
          const barra = pagina.locator(".list-selection");
          const btn = barra.getByRole("button", { name: boton, exact: true });
          const visible = await btn.isVisible().catch(() => false);
          ok(`${coleccion}: con 2 filas marcadas se ve «${boton}» en la barra`, visible);
          await pagina.screenshot({
            path: path.join(salida, `publicar-${coleccion}-${esperado}-barra-1440.png`),
          });
          if (!visible) break;
          await btn.click();
          const confirmar = pagina.getByRole("button", { name: "Confirmar", exact: true });
          await confirmar.waitFor({ timeout: 10_000 }).catch(() => null);
          await pagina.screenshot({
            path: path.join(salida, `publicar-${coleccion}-${esperado}-confirmar-1440.png`),
          });
          await confirmar.click();
          await pagina.waitForTimeout(4000);
          const ahora = await estados(coleccion);
          ok(
            `${coleccion} · «${boton}»: las 2 QA- en ${esperado} (${ahora.map((d) => d.estado).join(", ")})`,
            ahora.length === 2 && ahora.every((d) => d.estado === esperado),
          );
        }
        const otrasDespues = await todasNoQa(coleccion);
        ok(
          `${coleccion}: las ${Object.keys(otrasAntes).length} filas que no son QA- sin cambios de estado`,
          JSON.stringify(otrasAntes) === JSON.stringify(otrasDespues),
        );
      }
      hallazgos.push({ pantalla: "publicar-en-bloque", ancho: ancho.nombre, resultado });
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    if (MODO === "bloque") {
      if (ancho.movil) {
        await contexto.close();
        continue;
      }
      const api = (ruta, opciones = {}) =>
        pagina.evaluate(
          async ([r, o]) => {
            const res = await fetch(r, { credentials: "include", ...o });
            return { estado: res.status, cuerpo: await res.json().catch(() => null) };
          },
          [`${base}/api${ruta}`, opciones],
        );
      const CASOS = [
        {
          coleccion: "equipos-usados",
          acciones: [
            ["Ocultar de la web", { mostrarEnWeb: false }],
            ["Mostrar en la web", { mostrarEnWeb: true }],
            ["Marcar vendida", { disponible: false }],
            ["Marcar disponible", { disponible: true }],
          ],
        },
        {
          coleccion: "equipos-nuevos",
          acciones: [
            ["Ocultar de la web", { mostrarEnWeb: false }],
            ["Mostrar en la web", { mostrarEnWeb: true }],
          ],
        },
      ];
      const LISTA = "?sort=id&limit=10";
      const estados = async (coleccion) => {
        const { cuerpo } = await api(`/${coleccion}${LISTA}&depth=0`);
        return Object.fromEntries(
          (cuerpo?.docs ?? []).map((d) => [
            d.id,
            { mostrarEnWeb: d.mostrarEnWeb, disponible: d.disponible, nombre: d.nombre },
          ]),
        );
      };
      const resultado = [];
      const ok = (texto, bien) => {
        resultado.push(`${bien ? "✓" : "✗"} ${texto}`);
        decir(`${bien ? "✓" : "✗"} ${texto}`);
      };
      for (const caso of CASOS) {
        const ruta = `/admin/collections/${caso.coleccion}${LISTA}`;
        await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        const inicial = await estados(caso.coleccion);
        const ids = Object.keys(inicial).map(Number);
        // Las 2 primeras que están en la web (y, en usadas, disponibles): así acaban igual.
        const elegidas = ids
          .filter(
            (id) =>
              inicial[id].mostrarEnWeb === true &&
              (caso.coleccion !== "equipos-usados" || inicial[id].disponible === true),
          )
          .slice(0, 2);
        if (elegidas.length < 2) {
          ok(`${caso.coleccion}: no hay 2 fichas en la web en la primera página`, false);
          continue;
        }
        decir(`${caso.coleccion}: marco ${elegidas.join(", ")} de ${ids.length} filas`);
        let paso = 0;
        for (const [boton, datos] of caso.acciones) {
          paso++;
          await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
          await pagina.waitForTimeout(1200);
          // Marcar SOLO las elegidas: por la posición de su id en la lista (orden por id).
          for (const id of elegidas) {
            const fila = pagina.locator("table tbody tr").nth(ids.indexOf(id));
            await fila.locator('input[type="checkbox"]').first().check();
          }
          await pagina.locator(".pq-en-bloque").getByRole("button", { name: boton }).click();
          if (paso === 1) {
            await pagina.screenshot({
              path: path.join(salida, `bloque-${caso.coleccion}-pregunta-1440.png`),
            });
          }
          await pagina
            .locator(".pq-en-bloque")
            .getByRole("button", { name: "Sí, hacerlo" })
            .click();
          const aviso = await pagina
            .locator(".pq-en-bloque__estado")
            .first()
            .textContent({ timeout: 20_000 })
            .catch(() => "(sin aviso)");
          await pagina.waitForTimeout(1500);
          if (paso === 1) {
            await pagina.screenshot({
              path: path.join(salida, `bloque-${caso.coleccion}-hecho-1440.png`),
            });
          }
          const ahora = await estados(caso.coleccion);
          const [campo, valor] = Object.entries(datos)[0];
          const marcadasBien = elegidas.every((id) => ahora[id]?.[campo] === valor);
          const otrasIgual = ids
            .filter((id) => !elegidas.includes(id))
            .every(
              (id) =>
                ahora[id]?.mostrarEnWeb === inicial[id].mostrarEnWeb &&
                ahora[id]?.disponible === inicial[id].disponible,
            );
          ok(`${caso.coleccion} · «${boton}»: las 2 marcadas con ${campo}=${valor}`, marcadasBien);
          ok(`${caso.coleccion} · «${boton}»: las otras ${ids.length - 2} sin cambios`, otrasIgual);
          // El interruptor de la fila (solo en usadas) tiene que enseñar lo guardado, sin recargar.
          if (caso.coleccion === "equipos-usados") {
            const indice = campo === "mostrarEnWeb" ? 0 : 1;
            const interruptores = await Promise.all(
              elegidas.map((id) =>
                pagina
                  .locator("table tbody tr")
                  .nth(ids.indexOf(id))
                  .locator('[role="switch"]')
                  .nth(indice)
                  .getAttribute("aria-checked"),
              ),
            );
            ok(
              `${caso.coleccion} · «${boton}»: el interruptor de las 2 filas enseña ${valor} sin recargar (${interruptores.join(", ")})`,
              interruptores.every((v) => v === String(valor)),
            );
          }
          decir(`   aviso: «${aviso?.trim()}»`);
        }
        const final = await estados(caso.coleccion);
        const igual = ids.every(
          (id) =>
            final[id]?.mostrarEnWeb === inicial[id].mostrarEnWeb &&
            final[id]?.disponible === inicial[id].disponible,
        );
        ok(`${caso.coleccion}: al final, las ${ids.length} como estaban`, igual);
        if (!igual) {
          for (const id of elegidas) {
            const { mostrarEnWeb, disponible } = inicial[id];
            await api(`/${caso.coleccion}/${id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(
                caso.coleccion === "equipos-usados"
                  ? { mostrarEnWeb, disponible }
                  : { mostrarEnWeb },
              ),
            });
          }
          decir(`   devueltas ${elegidas.join(", ")} a su estado inicial`);
        }

        // DUPLICAR desde el formulario de la primera elegida.
        const original = elegidas[0];
        const antes = (await api(`/${caso.coleccion}/${original}?depth=0`)).cuerpo;
        await pagina.goto(`${base}/admin/collections/${caso.coleccion}/${original}`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(1500);
        await pagina.locator(".doc-controls__popup button, .doc-controls__dots").first().click();
        await pagina.waitForTimeout(500);
        await pagina.screenshot({
          path: path.join(salida, `duplicar-${caso.coleccion}-menu-1440.png`),
        });
        await Promise.all([
          pagina.waitForURL(
            (u) =>
              /\/collections\/[^/]+\/\d+/.test(u.pathname) && !u.pathname.endsWith(`/${original}`),
            { timeout: 30_000 },
          ),
          pagina
            .getByRole("button", { name: /Duplicar/ })
            .first()
            .click(),
        ]).catch(() => null);
        await pagina.waitForTimeout(2000);
        const nuevaId = Number(new URL(pagina.url()).pathname.match(/\/(\d+)\/?$/)?.[1]);
        if (!nuevaId || nuevaId === original) {
          ok(`${caso.coleccion}: «Duplicar» no llevó a una ficha nueva`, false);
          continue;
        }
        await pagina.screenshot({
          path: path.join(salida, `duplicar-${caso.coleccion}-copia-1440.png`),
          fullPage: false,
        });
        const copia = (await api(`/${caso.coleccion}/${nuevaId}?depth=0`)).cuerpo;
        const despues = (await api(`/${caso.coleccion}/${original}?depth=0`)).cuerpo;
        ok(
          `${caso.coleccion}: copia ${nuevaId} con «(copia)» en el nombre («${copia?.nombre}»)`,
          typeof copia?.nombre === "string" && copia.nombre.includes("(copia)"),
        );
        ok(
          `${caso.coleccion}: copia con otra dirección («${copia?.slug}»)`,
          Boolean(copia?.slug) && copia.slug !== antes?.slug,
        );
        ok(
          `${caso.coleccion}: copia oculta (mostrarEnWeb=${copia?.mostrarEnWeb})`,
          copia?.mostrarEnWeb === false,
        );
        ok(
          `${caso.coleccion}: el original sin cambios`,
          despues?.nombre === antes?.nombre &&
            despues?.slug === antes?.slug &&
            despues?.mostrarEnWeb === antes?.mostrarEnWeb,
        );
        const borrado = await api(`/${caso.coleccion}/${nuevaId}`, { method: "DELETE" });
        const queda = await api(`/${caso.coleccion}/${nuevaId}?depth=0`);
        ok(
          `${caso.coleccion}: copia ${nuevaId} borrada (DELETE ${borrado.estado}, después ${queda.estado})`,
          queda.estado === 404,
        );
      }
      hallazgos.push({ pantalla: "bloque-duplicar", ancho: ancho.nombre, resultado });
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `versiones` (2026-11-24, #575): el HISTORIAL SIN BORRADORES por efecto, a 1440, en
     * `… versiones <coleccion> <id>` (por defecto, el equipo nuevo 1). Dos guardados con la sesión
     * del editor (la entradilla con « v» y otra vez como estaba), la pestaña «Versiones», comparar,
     * y RESTAURAR la versión con « v» y después la de antes: al final la ficha queda como estaba
     * (si no, se devuelve con la API). Capturas de la lista y de la comparación.
     */
    if (MODO === "versiones") {
      const coleccion = process.argv[4] ?? "equipos-nuevos";
      const id = Number(process.argv[5] ?? 1);
      if (ancho.movil) {
        // En móvil, solo las capturas de la lista y de la última versión: sin guardar ni restaurar.
        await pagina.goto(`${base}/admin/collections/${coleccion}/${id}/versions`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(2000);
        await pagina.screenshot({
          path: path.join(salida, `versiones-lista-${coleccion}-movil.png`),
          fullPage: false,
        });
        const enlace = pagina.locator("table tbody tr a").first();
        if (await enlace.count()) {
          await enlace.click();
          await pagina.waitForLoadState("networkidle");
          await pagina.waitForTimeout(2000);
          await pagina.screenshot({
            path: path.join(salida, `versiones-comparar-${coleccion}-movil.png`),
            fullPage: false,
          });
        }
        hallazgos.push({
          pantalla: "versiones",
          ancho: ancho.nombre,
          coleccion,
          id,
          errores,
          fallidas,
        });
        await contexto.close();
        continue;
      }
      // `… versiones <coleccion> <id> <campo de texto>`: en usadas y modelos no hay entradilla.
      const campo = process.argv[6] && process.argv[6] !== "api" ? process.argv[6] : "entradilla";
      const api = (ruta, opciones = {}) =>
        pagina.evaluate(
          async ([r, o]) => {
            const res = await fetch(r, { credentials: "include", ...o });
            return { estado: res.status, cuerpo: await res.json().catch(() => null) };
          },
          [`${base}/api${ruta}`, opciones],
        );
      const poner = (valor) =>
        api(`/${coleccion}/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [campo]: valor }),
        });
      const leer = async () => (await api(`/${coleccion}/${id}?depth=0`)).cuerpo?.[campo] ?? null;
      const versiones = async () =>
        (
          await api(
            `/${coleccion}/versions?where[parent][equals]=${id}&sort=-updatedAt&limit=10&depth=0`,
          )
        ).cuerpo?.docs ?? [];
      const resultado = [];
      const ok = (texto, bien) => {
        resultado.push(`${bien ? "✓" : "✗"} ${texto}`);
        decir(`${bien ? "✓" : "✗"} ${texto}`);
      };
      const original = await leer();
      const conV = `${original ?? ""} v`;
      const r1 = await poner(conV);
      const r2 = await poner(original);
      ok(
        `dos guardados con la sesión del editor (${r1.estado}, ${r2.estado})`,
        r1.estado === 200 && r2.estado === 200,
      );
      const lista = await versiones();
      ok(`el historial tiene versiones (${lista.length})`, lista.length >= 2);
      const vConV = lista.find((v) => v.version?.[campo] === conV);
      const vOriginal = lista.find((v) => v.version?.[campo] === original);
      ok("están la versión con « v» y la de antes", Boolean(vConV && vOriginal));
      // Sin sesión, el historial no se lee.
      const anonimo = await pagina.evaluate(
        async (r) => (await fetch(r, { credentials: "omit" })).status,
        `${base}/api/${coleccion}/versions?limit=1`,
      );
      ok(
        `sin sesión, el historial no se lee (HTTP ${anonimo})`,
        anonimo === 403 || anonimo === 401,
      );
      await pagina.goto(`${base}/admin/collections/${coleccion}/${id}/versions`, {
        waitUntil: "networkidle",
      });
      await pagina.waitForTimeout(2000);
      await pagina.screenshot({
        path: path.join(salida, `versiones-lista-${coleccion}-1440.png`),
        fullPage: false,
      });
      const filasVista = await pagina.locator("table tbody tr").count();
      ok(`la pestaña «Versiones» lista ${filasVista} guardados`, filasVista >= 2);
      const restaurar = async (v, nombre) => {
        await pagina.goto(`${base}/admin/collections/${coleccion}/${id}/versions/${v.id}`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(2000);
        if (nombre === "con « v»") {
          await pagina.screenshot({
            path: path.join(salida, `versiones-comparar-${coleccion}-1440.png`),
            fullPage: false,
          });
        }
        await pagina
          .getByRole("button", { name: /Restaurar/i })
          .first()
          .click({ timeout: 8000 });
        await pagina.waitForTimeout(800);
        await pagina
          .getByRole("button", { name: /Confirmar|Restaurar|Sí/i })
          .last()
          .click({ timeout: 8000 })
          .catch(() => null);
        await pagina.waitForTimeout(3500);
      };
      if (vConV && vOriginal && process.argv.includes("api")) {
        // Diagnóstico: el mismo restaurar por la API, con la respuesta (sin datos de la ficha).
        const r = await api(`/${coleccion}/versions/${vConV.id}?depth=0`, { method: "POST" });
        const errores = JSON.stringify(r.cuerpo?.errors ?? r.cuerpo?.message ?? null).slice(0, 600);
        decir(`   restaurar por la API: HTTP ${r.estado} · ${errores}`);
      } else if (vConV && vOriginal) {
        await restaurar(vConV, "con « v»");
        ok(`restaurar la versión con « v» la pone en la ficha`, (await leer()) === conV);
        const otra = (await versiones()).find((v) => v.version?.[campo] === original);
        if (otra) await restaurar(otra, "la de antes");
      }
      const final = await leer();
      ok("al final, la ficha queda como estaba", final === original);
      if (final !== original) {
        await poner(original);
        decir("   devuelta con la API");
      }
      hallazgos.push({
        pantalla: "versiones",
        ancho: ancho.nombre,
        coleccion,
        id,
        resultado,
        errores,
        fallidas,
      });
      await contexto.close();
      continue;
    }

    /*
     * Modo `joins` (2026-11-24, para dirección): en la ficha de cada colección
     * (`… joins <col1,col2,…>`), el primer listado de la pestaña «Contenido» (un campo `join`, con
     * su asa de arrastre), a la vista y capturado. NO arrastra nada: solo lee.
     */
    if (MODO === "joins") {
      const colecciones = (
        process.argv[4] ??
        "marcas-maquinaria,tipos-maquinaria,marcas,tipos-equipo,marcas-lubricante"
      )
        .split(",")
        .filter(Boolean);
      for (const coleccion of colecciones) {
        const id = await pagina.evaluate(
          async (r) => (await (await fetch(r, { credentials: "include" })).json())?.docs?.[0]?.id,
          `${base}/api/${coleccion}?limit=1&sort=id&depth=0`,
        );
        if (!id) {
          decir(`${coleccion} (${ancho.nombre}): sin fichas`);
          continue;
        }
        await pagina.goto(`${base}/admin/collections/${coleccion}/${id}`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(2500);
        const listado = pagina.locator(".relationship-table, .join-field, [class*='join']").first();
        const hay = (await listado.count()) > 0;
        if (hay) {
          await listado.scrollIntoViewIfNeeded();
          await pagina.waitForTimeout(800);
        }
        await pagina.screenshot({
          path: path.join(salida, `listado-${coleccion}-${ancho.nombre}.png`),
          fullPage: false,
        });
        const info = await pagina.evaluate(() => {
          const t = document.querySelector(".relationship-table, .join-field, [class*='join']");
          return {
            titulo:
              t
                ?.querySelector("h2, h3, h4, label, .relationship-table__header")
                ?.textContent?.trim()
                ?.slice(0, 80) ?? null,
            filas: t ? t.querySelectorAll("tbody tr").length : 0,
            asas: t
              ? t.querySelectorAll(
                  "[class*='drag'], [aria-roledescription='sortable'], [data-dnd-kit]",
                ).length
              : 0,
          };
        });
        hallazgos.push({ pantalla: `joins-${coleccion}`, ancho: ancho.nombre, id, hay, ...info });
        decir(
          `${coleccion} ${id} (${ancho.nombre}): ${hay ? `listado «${info.titulo ?? "-"}», ${info.filas} filas, ${info.asas} asas` : "SIN listado"}`,
        );
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      await contexto.close();
      continue;
    }

    /*
     * Modo `abrir` (2026-11-24, #574): en la lista de cada colección (`… abrir <col1,col2>`), pulsa
     * en la primera fila la PRIMERA celda (el logo, la foto o el estado) y la del NOMBRE, y anota si
     * entra en la ficha. Solo lee.
     */
    /*
     * Modo `sinonimo` (2026-11-28, #631): «Crear sinónimo» desde «Búsquedas sin resultado», por
     * efecto. Registra una búsqueda inventada (como la lupa del sitio), y en su fila: abre el
     * recuadro sin entrar en la ficha, comprueba que un destino que no encuentra nada NO se guarda,
     * que Escape cierra y devuelve el foco, y que un destino real se guarda en «Sinónimos propios».
     * A 1440 deja la búsqueda en la lista (y mira el botón en la ficha); en móvil la quita. Al
     * acabar cada ancho devuelve «Sinónimos propios» a como estaba, y comprueba que sin sesión el
     * endpoint responde 401.
     */
    if (MODO === "sinonimo") {
      const TERMINO = "pajaritaqa";
      const lista = `${base}/admin/collections/busquedas-sin-resultado?search=${TERMINO}`;
      const api = (ruta, opciones) =>
        pagina.evaluate(
          async ([r, o]) => {
            const x = await fetch(r, {
              credentials: "include",
              headers: { "content-type": "application/json" },
              ...o,
            });
            return { status: x.status, cuerpo: await x.json().catch(() => null) };
          },
          [ruta, opciones ?? {}],
        );
      const sinonimosAhora = async () =>
        (await api("/api/globals/buscador/?depth=0")).cuerpo?.sinonimos ?? "";
      const filaDe = async () =>
        (await api(`/api/busquedas-sin-resultado/?depth=0&where[texto][equals]=${TERMINO}`)).cuerpo
          ?.docs?.[0] ?? null;

      await pagina.goto(`${base}/admin`, { waitUntil: "networkidle" });
      const antes = await sinonimosAhora();
      if (antes.includes(TERMINO)) fallar(`«Sinónimos propios» ya tiene «${TERMINO}»: quítalo.`);
      const r = { ancho: ancho.nombre };
      try {
        // La búsqueda de prueba, por la misma ruta que usa la lupa del sitio.
        if (!(await filaDe())) {
          await api("/api/buscar/registro/", {
            method: "POST",
            body: JSON.stringify({ q: TERMINO }),
          });
          await pagina.waitForTimeout(2500);
        }
        const fila = await filaDe();
        if (!fila)
          fallar(`No se registró la búsqueda «${TERMINO}» (¿«Guardar las búsquedas» apagado?).`);

        await pagina.goto(lista, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        r.cabeceras = await pagina
          .locator("table thead th")
          .evaluateAll((ths) => ths.map((th) => th.textContent.trim()).filter(Boolean));
        const tr = pagina.locator("table tbody tr", { hasText: TERMINO }).first();
        const abrir = tr.getByRole("button", { name: /Crear sinónimo/ });
        r.boton = await abrir.count();
        await pagina.screenshot({ path: path.join(salida, `sinonimo-lista-${ancho.nombre}.png`) });
        if (!r.boton) fallar(`La fila de «${TERMINO}» no tiene el botón (${ancho.nombre}).`);

        await abrir.scrollIntoViewIfNeeded();
        await abrir.click();
        await pagina.waitForTimeout(600);
        r.sigueEnLaLista = new URL(pagina.url()).pathname
          .replace(/\/$/, "")
          .endsWith("/busquedas-sin-resultado");
        const caja = pagina.locator(".pq-sinonimo").first();
        const destino = caja.getByLabel("Es lo mismo que");
        r.termino = await caja.getByLabel("Lo que buscaron").inputValue();
        r.focoEnDestino = await destino.evaluate((el) => document.activeElement === el);
        // ¿El recuadro se ve entero? Ni más ancho que la ventana ni recortado por dentro.
        r.caja = await caja.evaluate((el) => {
          const c = el.getBoundingClientRect();
          return {
            ancho: Math.round(c.width),
            alto: Math.round(c.height),
            ventana: window.innerWidth,
            cabeEnVentana: c.width <= window.innerWidth,
            desbordaPorDentro: el.scrollWidth > el.clientWidth + 1,
            paginaDesborda:
              document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          };
        });
        await caja.scrollIntoViewIfNeeded();
        await pagina.screenshot({
          path: path.join(salida, `sinonimo-abierto-${ancho.nombre}.png`),
        });

        // 1. Un destino que tampoco encuentra nada: no se guarda.
        await destino.fill("zzqqnoexiste");
        await caja.getByRole("button", { name: "Guardar sinónimo" }).click();
        await caja.locator(".pq-sinonimo__error:not(:empty)").waitFor({ timeout: 20_000 });
        r.rechazo = (await caja.locator(".pq-sinonimo__error").textContent())?.trim();
        r.rechazoNoGuarda = (await sinonimosAhora()) === antes;
        await pagina.screenshot({
          path: path.join(salida, `sinonimo-rechazo-${ancho.nombre}.png`),
        });

        // 2. Escape cierra y el foco vuelve al botón.
        await destino.press("Escape");
        await pagina.waitForTimeout(400);
        r.escapeCierra = (await pagina.locator(".pq-sinonimo").count()) === 0;
        r.focoAlBoton = await abrir.evaluate((el) => document.activeElement === el);

        // 3. Un destino real. A 1440 la búsqueda se queda (casilla desmarcada); en móvil se quita.
        const quitar = ancho.movil;
        await abrir.click();
        await caja.getByLabel("Es lo mismo que").fill("excavadora");
        if (!quitar) await caja.getByRole("checkbox").uncheck();
        await caja.getByLabel("Es lo mismo que").press("Enter");
        const aviso = pagina.locator("[data-sonner-toast]").first();
        await aviso.waitFor({ timeout: 20_000 });
        r.aviso = (await aviso.textContent())?.trim();
        await pagina.waitForTimeout(2000);
        r.guardado =
          (await sinonimosAhora()) ===
          `${antes.replace(/\s+$/, "")}${antes.trim() ? "\n" : ""}${TERMINO} = excavadora`;
        r.filaDespues = (await filaDe()) ? "sigue" : "quitada";
        r.filaComoSePidio = r.filaDespues === (quitar ? "quitada" : "sigue");
        await pagina.screenshot({
          path: path.join(salida, `sinonimo-guardado-${ancho.nombre}.png`),
        });

        // 4. El mismo botón en la ficha (solo si la búsqueda sigue).
        if (!quitar) {
          await pagina.goto(`${base}/admin/collections/busquedas-sin-resultado/${fila.id}`, {
            waitUntil: "networkidle",
          });
          await pagina.waitForTimeout(1500);
          r.botonEnFicha = await pagina.getByRole("button", { name: /Crear sinónimo/ }).count();
          await pagina.screenshot({
            path: path.join(salida, `sinonimo-ficha-${ancho.nombre}.png`),
            fullPage: true,
          });
        }
      } finally {
        // «Sinónimos propios», como estaba.
        const vuelta = await api("/api/globals/buscador/", {
          method: "POST",
          body: JSON.stringify({ sinonimos: antes }),
        });
        r.restaurado = vuelta.status === 200 && (await sinonimosAhora()) === antes;
      }

      // 5. Sin sesión, el endpoint no hace nada: 401.
      const anonimo = await navegador.newContext();
      await instalarDerivacion(anonimo, origin, bypass);
      const sinSesion = await anonimo.newPage();
      await sinSesion.goto(`${base}/admin/login`, { waitUntil: "domcontentloaded" });
      r.sinSesion = await sinSesion.evaluate(async () => {
        const x = await fetch("/api/busquedas-sin-resultado/1/sinonimo/", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ apunta: "excavadora" }),
        });
        return x.status;
      });
      await anonimo.close();

      const bien =
        r.sigueEnLaLista &&
        r.termino === TERMINO &&
        r.caja?.cabeEnVentana &&
        !r.caja?.desbordaPorDentro &&
        /No se guardó/.test(r.rechazo ?? "") &&
        r.rechazoNoGuarda &&
        r.escapeCierra &&
        r.guardado &&
        r.filaComoSePidio &&
        r.restaurado &&
        r.sinSesion === 401;
      hallazgos.push({ pantalla: "sinonimo", ...r, bien });
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      decir(`${bien ? "✓" : "✗"} sinónimo (${ancho.nombre}): ${JSON.stringify(r)}`);
      await contexto.close();
      continue;
    }

    /*
     * Modo `copiar` (tanda 27, t4, punto 7): «Copiar dirección» de «Fotos y archivos». En las listas
     * de Imágenes, Documentos y Vídeos: que el botón sale en TODAS las filas y que, al pulsarlo, el
     * portapapeles recibe la dirección del fichero (una de las de la API), «Copiada» se anuncia por
     * `aria-live` y no se sale de la lista. En «Elegir existente» de una ficha nueva sin guardar:
     * que copia y que la fila NO se elige (el cajón sigue abierto). Solo lee.
     */
    if (MODO === "copiar") {
      await contexto.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
      const api = (r) =>
        pagina.evaluate(async (x) => {
          const y = await fetch(x, { credentials: "include" });
          return y.ok ? y.json() : null;
        }, r);
      const portapapeles = () => pagina.evaluate(() => navigator.clipboard.readText());
      const vaciar = () => pagina.evaluate(() => navigator.clipboard.writeText(""));
      // ¿Lo copiado es la dirección de un archivo de esa colección? Se busca por el nombre del
      // fichero (la lista del panel ordena distinto que la API y puede haber miles).
      const esDireccionDe = async (coleccion, copiado) => {
        if (!copiado) return false;
        const fichero = decodeURIComponent(new URL(copiado).pathname.split("/").pop() ?? "");
        const doc = (
          await api(
            `/api/${coleccion}/?depth=0&limit=1&where[filename][equals]=${encodeURIComponent(fichero)}`,
          )
        )?.docs?.[0];
        return Boolean(doc?.url) && new URL(doc.url, origin).toString() === copiado;
      };
      const resultados = [];
      await pagina.goto(`${base}/admin`, { waitUntil: "networkidle" });

      for (const coleccion of ["media", "documentos", "videos"]) {
        const r = { caso: coleccion, ancho: ancho.nombre };
        await pagina.goto(`${base}/admin/collections/${coleccion}?limit=10`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(1500);
        r.filas = await pagina.locator("table tbody tr").count();
        const botones = pagina.getByRole("button", { name: /^Copiar dirección de / });
        r.botones = await botones.count();
        if (!r.filas) {
          resultados.push({ ...r, omitido: "lista vacía en este preview", bien: true });
          continue;
        }
        await vaciar();
        await botones.first().scrollIntoViewIfNeeded();
        await botones.first().click();
        await pagina.waitForTimeout(400);
        r.copiado = await portapapeles();
        r.esUnaDireccion = await esDireccionDe(coleccion, r.copiado);
        r.anunciado = await pagina
          .locator(".pq-accion-archivo-aviso[aria-live='polite']", { hasText: "Copiada" })
          .count();
        r.sigueEnLaLista = new URL(pagina.url()).pathname
          .replace(/\/$/, "")
          .endsWith(`/collections/${coleccion}`);
        await pagina.screenshot({
          path: path.join(salida, `copiar-${coleccion}-${ancho.nombre}.png`),
        });
        r.copiado = r.copiado ? `${r.copiado.slice(0, 8)}…${r.copiado.split("/").pop()}` : "";
        r.bien = Boolean(
          r.botones === r.filas && r.esUnaDireccion && r.anunciado && r.sigueEnLaLista,
        );
        resultados.push(r);
      }

      // «Elegir existente» en un vídeo nuevo sin guardar (como el caso `cajon` de `vista-previa`).
      const cajon = { caso: "elegir-existente", ancho: ancho.nombre };
      await pagina.goto(`${base}/admin/collections/videos/create`, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(1500);
      await pagina.evaluate(async () => {
        for (let y = 0; y <= document.documentElement.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
      });
      const elegir = pagina.locator(".upload__listToggler").first();
      await elegir.waitFor({ state: "attached", timeout: 15_000 }).catch(() => {});
      cajon.botonElegir = await elegir.count();
      if (cajon.botonElegir) {
        await elegir.scrollIntoViewIfNeeded();
        await elegir.click();
        const copiarEnCajon = pagina
          .locator('[class*="modal-item"]')
          .getByRole("button", { name: /^Copiar dirección de / })
          .first();
        await copiarEnCajon.waitFor({ timeout: 30_000 });
        await vaciar();
        await copiarEnCajon.scrollIntoViewIfNeeded();
        await copiarEnCajon.click();
        await pagina.waitForTimeout(600);
        cajon.esUnaDireccion = await esDireccionDe("media", await portapapeles());
        cajon.anunciado = await pagina
          .locator('[class*="modal-item"] .pq-accion-archivo-aviso', { hasText: "Copiada" })
          .count();
        // La fila no se elige: el cajón sigue abierto, con el botón a la vista.
        cajon.cajonSigueAbierto = await copiarEnCajon.isVisible();
        cajon.sigueEnLaFicha = /\/collections\/videos\/create\/?$/.test(
          new URL(pagina.url()).pathname,
        );
        await pagina.screenshot({
          path: path.join(salida, `copiar-elegir-existente-${ancho.nombre}.png`),
        });
      }
      cajon.bien = Boolean(
        cajon.botonElegir &&
        cajon.esUnaDireccion &&
        cajon.anunciado &&
        cajon.cajonSigueAbierto &&
        cajon.sigueEnLaFicha,
      );
      resultados.push(cajon);

      for (const r of resultados) {
        hallazgos.push({ pantalla: "copiar", ...r });
        decir(
          `${r.bien ? "✓" : "✗"} copiar dirección · ${r.caso} (${r.ancho}): ${JSON.stringify(r)}`,
        );
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `vista-previa` (tanda 27 t5): el ojo de «Fotos y archivos». En la lista de Imágenes,
     * Documentos (uno con «Páginas como imágenes» y otro sin ellas, si los hay), Vídeos y Fuentes
     * abre la ventana de la primera fila y anota: que no sale de la lista, que la ventana cabe en
     * la pantalla, que el foco queda dentro (también con Tab), los datos, «Dónde se usa», y que
     * Escape cierra y devuelve el foco al ojo. Después, en «Elegir existente» de una ficha nueva
     * sin guardar: la ventana se abre sobre el cajón y Escape cierra SOLO la ventana. Y sin
     * sesión, el endpoint responde 403. Solo lee.
     */
    if (MODO === "vista-previa") {
      const api = (ruta) =>
        pagina.evaluate(async (r) => {
          const x = await fetch(r, { credentials: "include" });
          return { status: x.status, cuerpo: await x.json().catch(() => null) };
        }, ruta);
      await pagina.goto(`${base}/admin`, { waitUntil: "networkidle" });

      const primero = async (coleccion, filtro = "") =>
        (await api(`/api/${coleccion}/?depth=0&limit=1${filtro}`)).cuerpo?.docs?.[0]?.id ?? null;
      const casos = [
        { nombre: "imagen", coleccion: "media", id: await primero("media") },
        {
          nombre: "pdf-libro",
          coleccion: "documentos",
          id: await primero("documentos", "&where[paginas][exists]=true"),
        },
        {
          nombre: "pdf-sin-paginas",
          coleccion: "documentos",
          id: await primero("documentos", "&where[paginas][exists]=false"),
        },
        { nombre: "video", coleccion: "videos", id: await primero("videos") },
        { nombre: "fuente", coleccion: "fuentes", id: await primero("fuentes") },
      ];

      // Lo que se mira de la ventana abierta.
      const medir = () =>
        pagina.evaluate(() => {
          const d = document.querySelector("dialog.pq-vp[open]");
          if (!d) return null;
          const c = d.getBoundingClientRect();
          const cuerpo = d.querySelector(".pq-vp__cuerpo");
          return {
            cabeEnVentana:
              c.left >= 0 &&
              c.top >= 0 &&
              c.right <= window.innerWidth + 1 &&
              c.bottom <= window.innerHeight + 1,
            sinDesbordeHorizontal: cuerpo ? cuerpo.scrollWidth <= cuerpo.clientWidth + 1 : null,
            focoDentro: d.contains(document.activeElement),
            titulo: d.querySelector(".pq-vp__titulo")?.textContent?.trim().slice(0, 120),
            datos: [...d.querySelectorAll(".pq-vp__datos div")].map((x) =>
              x.textContent.trim().slice(0, 80),
            ),
            usos:
              d.querySelectorAll(".pq-vp__usos li").length ||
              d.querySelector(".pq-vp__usos p")?.textContent?.trim(),
            aviso: d.querySelector(".pq-aviso")?.textContent?.trim().slice(0, 120) ?? null,
            dentroDeCajon: Boolean(d.parentElement?.closest('[class*="modal-item"]')),
          };
        });
      const tabDentro = async () => {
        let dentro = true;
        for (let i = 0; i < 12; i++) {
          await pagina.keyboard.press(i % 4 === 3 ? "Shift+Tab" : "Tab");
          dentro &&= await pagina.evaluate(() =>
            Boolean(document.querySelector("dialog.pq-vp[open]")?.contains(document.activeElement)),
          );
        }
        return dentro;
      };
      const focoEnElOjo = () =>
        pagina.evaluate(() =>
          (document.activeElement?.getAttribute("aria-label") ?? "").startsWith("Vista previa de "),
        );

      // `vista-previa cajon`: solo el caso de «Elegir existente».
      const soloCajon = process.argv.slice(4).includes("cajon");
      const resultados = [];
      for (const caso of soloCajon ? [] : casos) {
        const r = { caso: caso.nombre, ancho: ancho.nombre };
        if (caso.id === null) {
          resultados.push({ ...r, omitido: "no hay ninguno en este preview", bien: true });
          continue;
        }
        const lista = `${base}/admin/collections/${caso.coleccion}?where[id][equals]=${caso.id}`;
        await pagina.goto(lista, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        const ojo = pagina.getByRole("button", { name: /^Vista previa de / }).first();
        r.boton = await ojo.count();
        if (!r.boton) {
          resultados.push({ ...r, bien: false });
          continue;
        }
        await ojo.scrollIntoViewIfNeeded();
        await ojo.click();
        await pagina.locator("dialog.pq-vp[open] .pq-vp__usos").waitFor({ timeout: 30_000 });
        // La imagen, las páginas del libro o el contador de páginas, antes de la captura.
        await pagina.waitForTimeout(3500);
        r.sigueEnLaLista = new URL(pagina.url()).pathname
          .replace(/\/$/, "")
          .endsWith(`/collections/${caso.coleccion}`);
        Object.assign(r, await medir());
        await pagina.screenshot({
          path: path.join(salida, `vista-previa-${caso.nombre}-${ancho.nombre}.png`),
        });
        r.tabDentro = await tabDentro();
        await pagina.keyboard.press("Escape");
        await pagina.waitForTimeout(400);
        r.escapeCierra = (await pagina.locator("dialog.pq-vp").count()) === 0;
        r.focoVuelve = await focoEnElOjo();
        r.bien = Boolean(
          r.sigueEnLaLista &&
          r.cabeEnVentana &&
          r.sinDesbordeHorizontal &&
          r.focoDentro &&
          r.tabDentro &&
          r.usos &&
          r.escapeCierra &&
          r.focoVuelve,
        );
        resultados.push(r);
      }

      // «Elegir existente», en una ficha nueva que no se guarda.
      const cajon = { caso: "elegir-existente", ancho: ancho.nombre };
      // Un vídeo nuevo: su «Imagen de póster» es un campo de subida a la vista, sin pestañas, y
      // el editor puede crear vídeos. Payload pinta cada campo al acercarse a la pantalla
      // (`RenderIfInViewport`), así que se recorre la página antes de buscar el botón (en
      // «Marcas», el logo va en otra pestaña y el botón no llegaba a existir).
      await pagina.goto(`${base}/admin/collections/videos/create`, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(1500);
      await pagina.evaluate(async () => {
        for (let y = 0; y <= document.documentElement.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
      });
      const elegir = pagina.locator(".upload__listToggler").first();
      await elegir.waitFor({ state: "attached", timeout: 15_000 }).catch(() => {});
      cajon.botonElegir = await elegir.count();
      if (cajon.botonElegir) {
        await elegir.scrollIntoViewIfNeeded();
        await elegir.click();
        const ojo = pagina
          .locator('[class*="modal-item"]')
          .getByRole("button", { name: /^Vista previa de / })
          .first();
        await ojo.waitFor({ timeout: 30_000 });
        await ojo.scrollIntoViewIfNeeded();
        await ojo.click();
        await pagina.locator("dialog.pq-vp[open] .pq-vp__usos").waitFor({ timeout: 30_000 });
        await pagina.waitForTimeout(2500);
        Object.assign(cajon, await medir());
        await pagina.screenshot({
          path: path.join(salida, `vista-previa-elegir-existente-${ancho.nombre}.png`),
        });
        cajon.tabDentro = await tabDentro();
        await pagina.keyboard.press("Escape");
        await pagina.waitForTimeout(600);
        cajon.escapeCierra = (await pagina.locator("dialog.pq-vp").count()) === 0;
        // El cajón sigue abierto: el ojo de la fila sigue a la vista y con el foco.
        cajon.cajonSigueAbierto = await ojo.isVisible();
        cajon.focoVuelve = await focoEnElOjo();
        cajon.sigueEnLaFicha = /\/collections\/videos\/create\/?$/.test(
          new URL(pagina.url()).pathname,
        );
      }
      cajon.bien = Boolean(
        cajon.botonElegir &&
        cajon.dentroDeCajon &&
        cajon.cabeEnVentana &&
        cajon.focoDentro &&
        cajon.tabDentro &&
        cajon.escapeCierra &&
        cajon.cajonSigueAbierto &&
        cajon.focoVuelve &&
        cajon.sigueEnLaFicha,
      );
      resultados.push(cajon);

      // Sin sesión, el endpoint no da nada: 403.
      const anonimo = await navegador.newContext();
      await instalarDerivacion(anonimo, origin, bypass);
      const sinSesion = await anonimo.newPage();
      await sinSesion.goto(`${base}/admin/login`, { waitUntil: "domcontentloaded" });
      const estadoSinSesion = await sinSesion.evaluate(
        async () => (await fetch("/api/media/1/vista-previa/")).status,
      );
      await anonimo.close();
      resultados.push({
        caso: "sin-sesion",
        ancho: ancho.nombre,
        status: estadoSinSesion,
        bien: estadoSinSesion === 403,
      });

      for (const r of resultados) {
        hallazgos.push({ pantalla: "vista-previa", ...r });
        decir(`${r.bien ? "✓" : "✗"} vista previa · ${r.caso} (${r.ancho}): ${JSON.stringify(r)}`);
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `archivo-eliminado` (tanda 30, T1): `panel:revision -- <preview> archivo-eliminado
     * <testimonio> <media>`. Con el editor (que no puede eliminar archivos), en la ficha de un
     * testimonio cuya foto es <media>:
     * - una petición DELETE de esa imagen enseña ANTES el aviso «Se usa en N sitios» con la lista;
     *   «Cancelar» y Escape no envían nada (Payload recibe «No se eliminó…»);
     * - «Quitar de todos y eliminar» sí la envía (el editor recibe 403: la foto se queda);
     * - el aviso de archivo eliminado (`pq:archivos-eliminados`) vacía el campo al instante.
     * No escribe nada: el borrado real lo hace un administrador o el script del preview.
     */
    if (MODO === "archivo-eliminado") {
      const [idTestimonio, idMedia] = process.argv
        .slice(3)
        .filter((x) => /^\d+$/.test(x))
        .map(Number);
      if (!idTestimonio || !idMedia) throw new Error("Uso: archivo-eliminado <testimonio> <media>");
      const borrados = [];
      pagina.on("request", (r) => {
        if (r.method() === "DELETE") borrados.push(new URL(r.url()).pathname);
      });
      await pagina.goto(`${base}/admin/collections/testimonios/${idTestimonio}`, {
        waitUntil: "networkidle",
      });
      const campoFoto = () =>
        pagina.evaluate(() => {
          const f = document.querySelector(".field-type.upload");
          return {
            conArchivo: Boolean(f?.querySelector(".upload-relationship-details")),
            texto: (f?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120),
          };
        });
      // La foto está en la pestaña «Fotos».
      await pagina.getByRole("button", { name: "Fotos", exact: true }).first().click();
      await pagina.waitForTimeout(500);
      const antes = await campoFoto();
      await pagina.screenshot({ path: path.join(salida, `archivo-antes-${ancho.nombre}.png`) });

      const lanzar = () =>
        pagina.evaluate((id) => {
          window.__pqBorrado = fetch(`/api/media/${id}`, {
            method: "DELETE",
            credentials: "include",
            headers: { "content-type": "application/json" },
          }).then(async (r) => ({ status: r.status, cuerpo: await r.json().catch(() => null) }));
        }, idMedia);
      const resultado = () => pagina.evaluate(() => window.__pqBorrado);
      const aviso = () =>
        pagina.evaluate(() => {
          const m = document.querySelector(".pq-eliminar-en-uso");
          if (!m) return null;
          const c = m.getBoundingClientRect();
          return {
            titulo: m.querySelector("h1,h2,h3")?.textContent?.trim(),
            sitios: [...m.querySelectorAll(".pq-eliminar-en-uso__lista li")].map((li) =>
              li.textContent.replace(/\s+/g, " ").trim().slice(0, 100),
            ),
            enlaces: [...m.querySelectorAll(".pq-eliminar-en-uso__lista a")].map(
              (a) => new URL(a.href).pathname,
            ),
            botones: [...m.querySelectorAll("button")].map((b) => b.textContent.trim()),
            cabeEnVentana:
              c.left >= 0 && c.top >= 0 && c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1,
            focoDentro: m.contains(document.activeElement),
          };
        });
      const esperarAviso = async () => {
        try {
          await pagina
            .locator(".pq-eliminar-en-uso")
            .first()
            .waitFor({ state: "visible", timeout: 15000 });
        } catch (error) {
          await pagina.screenshot({
            path: path.join(salida, `archivo-sin-aviso-${ancho.nombre}.png`),
          });
          const pista = await pagina.evaluate(async () => ({
            fetchEnvuelto: !/native code/.test(String(window.fetch)),
            borrado: await Promise.race([
              window.__pqBorrado,
              new Promise((r) => setTimeout(() => r("pendiente"), 500)),
            ]),
            usos: await fetch(
              `/api/media/usos/?ids=${new URL(location.href).pathname.split("/").pop()}`,
            ).then((x) => x.status),
          }));
          throw new Error(
            `sin aviso: ${JSON.stringify(pista)} · DELETE enviados ${borrados.length} · ${error}`,
          );
        }
        await pagina.waitForTimeout(400);
      };

      // 1. Cancelar.
      await lanzar();
      await esperarAviso();
      const visto = await aviso();
      await pagina.screenshot({ path: path.join(salida, `archivo-aviso-${ancho.nombre}.png`) });
      await pagina.getByRole("button", { name: "Cancelar", exact: true }).click();
      const trasCancelar = await resultado();
      const enviadosTrasCancelar = borrados.length;

      // 2. Escape.
      await lanzar();
      await esperarAviso();
      await pagina.keyboard.press("Escape");
      const trasEscape = await resultado();
      const enviadosTrasEscape = borrados.length;

      // 3. Confirmar: se envía (el editor recibe 403).
      await lanzar();
      await esperarAviso();
      await pagina.getByRole("button", { name: "Quitar de todos y eliminar" }).click();
      const trasConfirmar = await resultado();
      const enviadosTrasConfirmar = borrados.length;
      await pagina.waitForTimeout(600);
      const fotoTras403 = await campoFoto();

      // 4. El aviso de archivo eliminado vacía el campo, sin recargar.
      await pagina.evaluate((id) => {
        window.dispatchEvent(
          new CustomEvent("pq:archivos-eliminados", { detail: { slug: "media", ids: [id] } }),
        );
      }, idMedia);
      await pagina.waitForTimeout(800);
      const despues = await campoFoto();
      const avisoInfo = await pagina.evaluate(() =>
        [...document.querySelectorAll("[data-sonner-toast], .pq-emergente, [role='status']")]
          .map((t) => t.textContent.trim())
          .filter((t) => t.includes("archivo eliminado"))
          .slice(0, 2),
      );
      await pagina.screenshot({ path: path.join(salida, `archivo-vaciado-${ancho.nombre}.png`) });

      const r = {
        ancho: ancho.nombre,
        antes,
        aviso: visto,
        cancelar: {
          status: trasCancelar?.status,
          mensaje: trasCancelar?.cuerpo?.errors?.[0]?.message,
          enviados: enviadosTrasCancelar,
        },
        escape: { status: trasEscape?.status, enviados: enviadosTrasEscape },
        confirmar: {
          status: trasConfirmar?.status,
          enviados: enviadosTrasConfirmar,
          fotoSigue: fotoTras403.conArchivo,
        },
        despues,
        avisoInfo,
      };
      r.bien =
        antes.conArchivo &&
        !!visto &&
        visto.sitios.length >= 1 &&
        visto.cabeEnVentana &&
        trasCancelar?.status === 400 &&
        enviadosTrasCancelar === 0 &&
        trasEscape?.status === 400 &&
        enviadosTrasEscape === 0 &&
        enviadosTrasConfirmar >= 1 &&
        fotoTras403.conArchivo &&
        !despues.conArchivo;
      hallazgos.push({ pantalla: "archivo-eliminado", ...r });
      decir(`${r.bien ? "✓" : "✗"} archivo eliminado (${ancho.nombre}): ${JSON.stringify(r)}`);
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    if (MODO === "abrir") {
      const colecciones = (process.argv[4] ?? "marcas-maquinaria,solicitudes")
        .split(",")
        .filter(Boolean);
      for (const coleccion of colecciones) {
        const lista = `${base}/admin/collections/${coleccion}?limit=5`;
        await pagina.goto(lista, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        await pagina.screenshot({
          path: path.join(salida, `abrir-${coleccion}-${ancho.nombre}.png`),
          fullPage: false,
        });
        const cabeceras = await pagina
          .locator("table thead th")
          .evaluateAll((ths) => ths.map((th) => th.textContent.trim()));
        const iNombre = cabeceras.findIndex((t) => /^Nombre/.test(t));
        // La primera columna de datos: la que sigue a la casilla de marcar (si la hay).
        const iPrimera = cabeceras.findIndex((t) => t !== "");
        const resultados = [];
        for (const [que, indice] of [
          [`primera celda («${cabeceras[iPrimera] || "-"}»)`, iPrimera],
          ["celda «Nombre»", iNombre],
        ]) {
          if (indice < 0) {
            resultados.push(`${que}: no hay esa columna`);
            continue;
          }
          await pagina.goto(lista, { waitUntil: "networkidle" });
          await pagina.waitForTimeout(1200);
          const celda = pagina.locator("table tbody tr").first().locator("td").nth(indice);
          const enlace = celda.locator("a").first();
          const objetivo = (await enlace.count()) > 0 ? enlace : celda;
          await objetivo.click({ timeout: 5000 }).catch(() => null);
          await pagina.waitForTimeout(2500);
          const ruta = new URL(pagina.url()).pathname;
          const entra = new RegExp(`/collections/${coleccion}/\\d+/?$`).test(ruta);
          resultados.push(`${que}: ${entra ? "ENTRA" : "NO entra"} (${ruta})`);
        }
        hallazgos.push({
          pantalla: `abrir-${coleccion}`,
          ancho: ancho.nombre,
          cabeceras,
          resultados,
        });
        decir(`${coleccion} (${ancho.nombre}): ${resultados.join(" · ")}`);
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      await contexto.close();
      continue;
    }

    /*
     * Modo `csp-subidas` (2026-11-24, para A, tras el #566): los avisos de la CSP HACIENDO cosas en
     * el panel, a 1440: subir una imagen y un PDF (subida directa al Blob), abrir la vista previa
     * del documento, escribir en un texto enriquecido y guardar una ficha (y deshacerlo). Imprime
     * los ids de lo subido: se borra después con la API local (el editor no puede borrar).
     */
    if (MODO === "csp-subidas") {
      if (ancho.movil) {
        await contexto.close();
        continue;
      }
      const consola = [];
      pagina.on("console", (m) => {
        const t = m.text();
        if (/Content[- ]Security[- ]Policy|Report Only/i.test(t)) consola.push(t.slice(0, 300));
      });
      await contexto.addInitScript(() => {
        window.__violaciones = [];
        document.addEventListener("securitypolicyviolation", (e) =>
          window.__violaciones.push(`${e.effectiveDirective} ← ${e.blockedURI}`),
        );
      });
      const limpiar = (v) =>
        v.replace(/(https?:\/\/[^/\s?]+)([^\s?]*)\?\S*/g, "$1$2").replace(origin, "(mismo origen)");
      const pasos = [];
      const anotar = async (paso, extra = "") => {
        const v = await pagina.evaluate(() => window.__violaciones ?? []).catch(() => []);
        const unicas = [...new Set(v.map(limpiar))];
        pasos.push({ paso, violaciones: unicas, extra });
        decir(
          `· ${paso}: ${unicas.length ? unicas.join(" | ") : "limpio"}${extra ? ` (${extra})` : ""}`,
        );
      };
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "csp-subidas-"));
      const png = path.join(tmp, "prueba-csp-panel.png");
      fs.writeFileSync(
        png,
        Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
          "base64",
        ),
      );
      const pdf = path.join(tmp, "prueba-csp-panel.pdf");
      fs.writeFileSync(
        pdf,
        "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000052 00000 n \n0000000101 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n164\n%%EOF\n",
      );
      const guardar = async () => {
        await pagina.getByRole("button", { name: "Guardar" }).first().click();
        await pagina.waitForTimeout(4000);
      };
      const subidos = {};
      for (const [coleccion, fichero, campo, texto] of [
        ["media", png, "alt", "Prueba de subida para la CSP del panel"],
        ["documentos", pdf, "titulo", "Prueba de subida para la CSP del panel"],
      ]) {
        await pagina.goto(`${base}/admin/collections/${coleccion}/create`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(1500);
        await pagina.locator('input[type="file"]').first().setInputFiles(fichero);
        await pagina.waitForTimeout(800);
        await pagina.locator(`input[name="${campo}"]`).fill(texto);
        await guardar();
        await pagina
          .waitForURL((u) => /\/\d+\/?$/.test(u.pathname), { timeout: 30_000 })
          .catch(() => null);
        const id = Number(new URL(pagina.url()).pathname.match(/\/(\d+)\/?$/)?.[1]) || null;
        subidos[coleccion] = id;
        await anotar(`subir a ${coleccion}`, id ? `id ${id}` : "NO se guardó");
      }
      if (subidos.documentos) {
        // La vista previa del documento: su miniatura o el enlace al fichero (otra pestaña o un panel).
        const nueva = contexto.waitForEvent("page", { timeout: 6000 }).catch(() => null);
        await pagina
          .locator(".file-details a, .file-details__thumbnail, .thumbnail, .file-meta__url a")
          .first()
          .click({ timeout: 5000 })
          .catch(() => null);
        const pestana = await nueva;
        await pagina.waitForTimeout(1500);
        await anotar(
          "vista previa del documento",
          pestana
            ? `abre otra pestaña en ${new URL(pestana.url()).host === new URL(base).host ? "el mismo origen" : "otro origen (el Blob)"}`
            : "en el mismo panel",
        );
        if (pestana) await pestana.close();
      }
      // Escribir en un texto enriquecido y guardar; después, deshacerlo y guardar otra vez.
      const leerDescripcion = () =>
        pagina.evaluate(
          async (r) =>
            JSON.stringify(
              (await (await fetch(r, { credentials: "include" })).json())?.descripcion ?? null,
            ),
          `${base}/api/equipos-nuevos/1?depth=0`,
        );
      const antes = await leerDescripcion();
      await pagina.goto(`${base}/admin/collections/equipos-nuevos/1`, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(2000);
      const editor = pagina.locator('[data-lexical-editor="true"]').first();
      await editor.click();
      await pagina.keyboard.press("ControlOrMeta+End");
      await pagina.keyboard.type(" CSP");
      await anotar("escribir en el texto enriquecido");
      await guardar();
      await anotar("guardar la ficha");
      await editor.click();
      await pagina.keyboard.press("ControlOrMeta+End");
      for (let i = 0; i < 4; i++) await pagina.keyboard.press("Backspace");
      await guardar();
      const despues = await leerDescripcion();
      await anotar(
        "deshacer y guardar",
        despues === antes ? "la descripción queda como estaba" : "¡la descripción NO quedó igual!",
      );
      hallazgos.push({
        pantalla: "csp-subidas",
        ancho: ancho.nombre,
        pasos,
        subidos,
        consola,
        // Solo si no quedó igual: para devolverla con la API local.
        ...(despues === antes ? {} : { descripcionAntes: antes }),
      });
      decir(`subidos (para borrar): ${JSON.stringify(subidos)}`);
      fs.rmSync(tmp, { recursive: true, force: true });
      await contexto.close();
      continue;
    }

    /*
     * Modo `codigo` (`… codigo <id o slug de una página de prueba en modo Código> [id o slug con
     * bloque «HTML»]`, p. ej. `codigo prueba-t4-codigo prueba-t4-bloque-html`,
     * 2026-12-02): el EDITOR DE CÓDIGO (Monaco) por efecto, con la CSP aplicada. El #643 se
     * publicó con los editores vacíos: Monaco se pedía a un CDN que la CSP bloquea. Comprueba:
     * - que los editores HTML y CSS se montan (`.monaco-editor`) y COLOREAN (más de un color);
     * - que se puede escribir: añade una línea `<p>QA-monaco-…</p>` al HTML, guarda el borrador y
     *   la lee en la API; después devuelve el HTML como estaba (por la API);
     * - que Monaco se sirve desde el mismo origen y que no hay NINGUNA infracción de la CSP.
     * Falla (código 1) si algo de eso no se cumple. Solo páginas de prueba (QA- o PRUEBA) del preview.
     */
    /*
     * Modo `tema [página con código]` (tanda 29 t5): «Tema del panel» en la cuenta. Elige cada
     * opción y comprueba `data-theme` (Claro → light, Oscuro → dark, Automático → el del sistema
     * emulado, «Según la hora» → el de la hora de Bogotá); que el selector de Payload no se ve;
     * y, con una página con campos de código (id o dirección), que Monaco pinta `vs-dark` en
     * oscuro y `vs` en claro. Captura la cuenta en los dos temas. Deja la elección en «Según la
     * hora» (el valor por defecto).
     */
    if (MODO === "tema") {
      await contexto.addInitScript(() => window.localStorage.removeItem("pq-tema"));
      const tema = () => pagina.evaluate(() => document.documentElement.dataset.theme);
      const elegir = async (etiqueta) => {
        await pagina.getByRole("radio", { name: etiqueta, exact: true }).check();
        await pagina.waitForTimeout(800);
        return tema();
      };
      await pagina.goto(`${base}/admin/account`, { waitUntil: "networkidle" });
      await pagina.waitForSelector(".pq-selector-tema", { timeout: 30_000 });
      const hBogota = Number(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "America/Bogota",
          hour: "numeric",
          hourCycle: "h23",
        }).format(new Date()),
      );
      const esperadoHora = hBogota >= 6 && hBogota < 18 ? "light" : "dark";
      const r = {
        alEntrar: await tema(),
        selectorPayloadVisible: await pagina
          .locator(".payload-settings #field-theme")
          .isVisible()
          .catch(() => false),
        leyenda: await pagina.locator(".pq-selector-tema legend").textContent(),
      };
      r.claro = await elegir("Claro");
      await pagina.screenshot({
        path: path.join(salida, `tema-cuenta-claro-${ancho.nombre}.png`),
        fullPage: true,
      });
      r.oscuro = await elegir("Oscuro");
      await pagina.screenshot({
        path: path.join(salida, `tema-cuenta-oscuro-${ancho.nombre}.png`),
        fullPage: true,
      });
      await pagina.emulateMedia({ colorScheme: "dark" });
      r.autoSistemaOscuro = await elegir("Automático (el del sistema)");
      await pagina.emulateMedia({ colorScheme: "light" });
      await pagina.waitForTimeout(800);
      r.autoSistemaClaro = await tema();
      r.hora = await elegir("Según la hora (claro de 6:00 a 18:00, hora de Bogotá)");
      r.esperadoHora = esperadoHora;
      // Se guarda: tras recargar sigue «Según la hora» marcado.
      await pagina.waitForTimeout(1500);
      await pagina.reload({ waitUntil: "networkidle" });
      await pagina.waitForSelector(".pq-selector-tema", { timeout: 30_000 });
      await pagina.waitForTimeout(1500);
      r.marcadaTrasRecargar = await pagina
        .locator(".pq-selector-tema input:checked")
        .evaluate((i) => i.value)
        .catch(() => null);
      if (process.argv[4]) {
        // Monaco en los dos temas: Claro y Oscuro, y vuelta a «Según la hora».
        const ruta = /^\d+$/.test(process.argv[4])
          ? `/admin/collections/paginas/${process.argv[4]}`
          : null;
        let destino = ruta;
        if (!destino) {
          const res = await pagina.evaluate(
            async (u) => (await fetch(u, { credentials: "include" })).json(),
            `${base}/api/paginas?where[slug][equals]=${encodeURIComponent(process.argv[4])}&depth=0&draft=true&limit=1`,
          );
          destino = `/admin/collections/paginas/${res?.docs?.[0]?.id}`;
        }
        for (const [etiqueta, clase] of [
          ["Oscuro", "vs-dark"],
          ["Claro", "vs"],
        ]) {
          await pagina.goto(`${base}/admin/account`, { waitUntil: "networkidle" });
          await pagina.waitForSelector(".pq-selector-tema", { timeout: 30_000 });
          await elegir(etiqueta);
          await pagina.goto(`${base}${destino}`, { waitUntil: "networkidle" });
          await pagina.waitForTimeout(2500);
          // Payload pinta los campos de más abajo solo al acercarse (§27): se recorre la página.
          await pagina.evaluate(async () => {
            for (let y = 0; y < document.body.scrollHeight; y += 500) {
              window.scrollTo(0, y);
              await new Promise((ok) => setTimeout(ok, 120));
            }
          });
          await pagina.waitForTimeout(2000);
          const monaco = await pagina.evaluate(() =>
            [...document.querySelectorAll(".monaco-editor")].map((m) =>
              m.classList.contains("vs-dark") ? "vs-dark" : m.classList.contains("vs") ? "vs" : "?",
            ),
          );
          r[`monaco${etiqueta}`] = monaco;
          const editor = pagina.locator(".monaco-editor").first();
          if (await editor.count()) {
            await editor.scrollIntoViewIfNeeded();
            await pagina.screenshot({
              path: path.join(salida, `tema-monaco-${clase}-${ancho.nombre}.png`),
            });
          }
          r[`monaco${etiqueta}Bien`] = monaco.length > 0 && monaco.every((c) => c === clase);
        }
        await pagina.goto(`${base}/admin/account`, { waitUntil: "networkidle" });
        await pagina.waitForSelector(".pq-selector-tema", { timeout: 30_000 });
        await elegir("Según la hora (claro de 6:00 a 18:00, hora de Bogotá)");
        await pagina.waitForTimeout(1500);
      }
      const bien =
        !r.selectorPayloadVisible &&
        r.claro === "light" &&
        r.oscuro === "dark" &&
        r.autoSistemaOscuro === "dark" &&
        r.autoSistemaClaro === "light" &&
        r.hora === esperadoHora &&
        r.marcadaTrasRecargar === "hora" &&
        (!process.argv[4] || (r.monacoOscuroBien && r.monacoClaroBien));
      decir(`  tema: ${JSON.stringify(r)}`);
      decir(`${bien ? "✓" : "✗"} tema (${ancho.nombre})`);
      hallazgos.push({ pantalla: "tema", ancho: ancho.nombre, ...r, bien, errores });
      await contexto.close();
      continue;
    }

    if (MODO === "codigo") {
      if (!process.argv[4])
        fallar(
          "Uso: … codigo <id o slug de una página de prueba en modo Código> [id o slug con bloque «HTML»]",
        );
      const consolaCsp = [];
      pagina.on("console", (m) => {
        const t = m.text();
        if (/Content[- ]Security[- ]Policy|Refused to/i.test(t)) consolaCsp.push(t.slice(0, 300));
      });
      const monacoDe = [];
      pagina.on("request", (r) => {
        if (/monaco|\/vs\/loader\.js|editor\.main/i.test(r.url())) {
          const u = new URL(r.url());
          monacoDe.push(u.origin === origin ? "mismo-origen" : u.origin);
        }
      });
      await contexto.addInitScript(() => {
        window.__violaciones = [];
        document.addEventListener("securitypolicyviolation", (e) =>
          window.__violaciones.push(`${e.effectiveDirective} ← ${e.blockedURI} (${e.disposition})`),
        );
      });
      const api = (ruta, init) =>
        pagina.evaluate(
          async ([r, i]) => {
            const res = await fetch(r, { credentials: "include", ...i });
            return { estado: res.status, cuerpo: await res.json().catch(() => null) };
          },
          [`${base}${ruta}`, init ?? {}],
        );
      // La API pide una página abierta del mismo origen.
      await pagina.goto(`${base}/admin`, { waitUntil: "networkidle" });
      /** Un id tal cual; un slug, buscado en la API (borradores incluidos). */
      const resolver = async (valor) => {
        if (!valor || /^\d+$/.test(valor)) return valor ?? null;
        const r = await api(
          `/api/paginas?where[slug][equals]=${encodeURIComponent(valor)}&depth=0&draft=true&limit=1`,
        );
        const encontrado = r.cuerpo?.docs?.[0]?.id;
        if (!encontrado) fallar(`No hay ninguna página con la dirección «${valor}».`);
        return String(encontrado);
      };
      const id = await resolver(process.argv[4]);
      const idBloque = await resolver(process.argv[5]);
      const antes = await api(`/api/paginas/${id}?depth=0&draft=true`);
      const doc = antes.cuerpo;
      if (antes.estado !== 200 || !doc)
        fallar(`No se pudo leer la página ${id} (${antes.estado}).`);
      // Solo páginas de prueba: título o dirección con «QA-» o «PRUEBA».
      if (!/^(QA-|PRUEBA)/i.test(doc.titulo ?? "") && !/^(qa-|prueba-)/i.test(doc.slug ?? ""))
        fallar(`La página ${id} no es de prueba (QA- o PRUEBA): no se toca.`);
      if (doc.construccion !== "codigo") fallar(`La página ${id} no está en modo Código.`);
      const htmlOriginal = doc.codigo?.html ?? "";

      /** Abre la ficha, espera los editores y mide su lenguaje y cuántos colores pintan. */
      const medirEditores = async (ruta, nombre) => {
        await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
        const campos = pagina.locator(".field-type.code");
        await campos
          .first()
          .scrollIntoViewIfNeeded()
          .catch(() => {});
        const hay = await pagina
          .waitForSelector(".monaco-editor .view-lines", { timeout: 30_000 })
          .then(() => true)
          .catch(() => false);
        await pagina.waitForTimeout(1500);
        const editores = await pagina.evaluate(() =>
          [...document.querySelectorAll(".code-editor")].map((e) => ({
            lenguaje: [...e.classList].find((c) => c.startsWith("language--")) ?? "",
            colores: new Set(
              [...e.querySelectorAll(".view-line span span")]
                .filter((s) => s.textContent.trim())
                .map((s) => getComputedStyle(s).color),
            ).size,
            montado: Boolean(e.querySelector(".monaco-editor")),
          })),
        );
        const fichero = path.join(salida, `codigo-${nombre}-${ancho.nombre}.png`);
        await ((await campos.count()) ? campos.first() : pagina)
          .screenshot({ path: fichero })
          .catch(() => {});
        decir(
          `· ${nombre} (${ancho.nombre}): Monaco ${hay ? "montado" : "NO MONTADO"} · ${editores
            .map((e) => `${e.lenguaje || "?"}: ${e.montado ? `${e.colores} colores` : "vacío"}`)
            .join(" · ")}`,
        );
        return { hay, editores };
      };

      const codigo = await medirEditores(`/admin/collections/paginas/${id}`, "pagina");
      const fallos = [];
      if (!codigo.hay) fallos.push("el editor no se monta");
      for (const lenguaje of ["language--html", "language--css"]) {
        const e = codigo.editores.find((x) => x.lenguaje === lenguaje);
        if (!e?.montado) fallos.push(`${lenguaje}: sin editor`);
        else if (e.colores < 2) fallos.push(`${lenguaje}: sale en un solo color`);
      }

      // Escribir y guardar: una línea al final del HTML.
      const marca = `QA-monaco-${Date.now().toString(36)}`;
      let guardado = false;
      if (codigo.hay) {
        const html = pagina.locator(".code-editor.language--html .monaco-editor").first();
        await html.scrollIntoViewIfNeeded();
        await html.locator(".view-lines").click();
        await pagina.keyboard.press("Control+End");
        await pagina.keyboard.press("End");
        await pagina.keyboard.press("Enter");
        await pagina.keyboard.type(`<p>${marca}</p>`);
        await pagina.waitForTimeout(500);
        const boton = (await pagina.locator("#action-save-draft").count())
          ? "#action-save-draft"
          : "#action-save";
        await pagina.locator(boton).click();
        await pagina.waitForTimeout(4000);
        const despues = await api(`/api/paginas/${id}?depth=0&draft=true`);
        guardado = (despues.cuerpo?.codigo?.html ?? "").includes(marca);
        if (!guardado) fallos.push("lo escrito no llegó a guardarse");
        // Devolver el HTML como estaba (solo la página QA-).
        const vuelta = await api(`/api/paginas/${id}?draft=true`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codigo: { ...doc.codigo, html: htmlOriginal } }),
        });
        decir(
          `· escribir y guardar (${ancho.nombre}): ${guardado ? "✓" : "✗"} · HTML devuelto: ${vuelta.estado}`,
        );
      }

      let bloque = null;
      if (idBloque) {
        bloque = await medirEditores(`/admin/collections/paginas/${idBloque}`, "bloque-html");
        if (!bloque.hay) fallos.push("bloque «HTML»: el editor no se monta");
      }

      const violaciones = [...new Set(await pagina.evaluate(() => window.__violaciones ?? []))];
      const origenes = [...new Set(monacoDe)];
      if (violaciones.length) fallos.push(`${violaciones.length} infracciones de CSP`);
      if (!origenes.length) fallos.push("no se pidió ningún fichero de Monaco");
      if (origenes.some((o) => o !== "mismo-origen"))
        fallos.push(`Monaco desde ${origenes.join(", ")}`);
      hallazgos.push({
        pantalla: "codigo",
        ancho: ancho.nombre,
        editores: codigo.editores,
        bloque: bloque?.editores ?? null,
        guardado,
        monacoDesde: origenes,
        violaciones,
        consolaCsp,
        fallos,
      });
      decir(
        `· CSP (${ancho.nombre}): ${violaciones.length} infracciones${violaciones.length ? `: ${violaciones.join(" | ")}` : ""} · Monaco desde ${origenes.join(", ") || "(nada pedido)"}`,
      );
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      await contexto.close();
      if (fallos.length) {
        fs.writeFileSync(path.join(salida, "hallazgos.json"), JSON.stringify(hallazgos, null, 2));
        fallar(`Editor de código (${ancho.nombre}): ${fallos.join("; ")}.`);
      }
      continue;
    }

    /*
     * Modo `csp` (2026-11-23, para A): los avisos de la Content-Security-Policy (en modo
     * report-only) en el panel con sesión: inicio, lista de usadas, una usada y una nueva. Junta los
     * eventos `securitypolicyviolation` de la página y los mensajes de consola que nombran la CSP.
     * Solo lee.
     */
    if (MODO === "csp") {
      const consola = [];
      pagina.on("console", (m) => {
        const t = m.text();
        if (/Content[- ]Security[- ]Policy|Report Only/i.test(t)) consola.push(t.slice(0, 400));
      });
      await contexto.addInitScript(() => {
        window.__violaciones = [];
        document.addEventListener("securitypolicyviolation", (e) =>
          window.__violaciones.push({
            directiva: e.effectiveDirective,
            bloqueado: e.blockedURI,
            fuente: e.sourceFile ? `${e.sourceFile}:${e.lineNumber}` : "",
            disposicion: e.disposition,
            muestra: (e.sample ?? "").slice(0, 80),
          }),
        );
      });
      const idDe = async (coleccion) =>
        pagina.evaluate(
          async (r) => (await (await fetch(r, { credentials: "include" })).json())?.docs?.[0]?.id,
          `${base}/api/${coleccion}?limit=1&sort=id&depth=0`,
        );
      const usada = await idDe("equipos-usados");
      const nueva = await idDe("equipos-nuevos");
      const RUTAS = [
        ["inicio", "/admin"],
        ["lista-usadas", "/admin/collections/equipos-usados"],
        ["ficha-usada", `/admin/collections/equipos-usados/${usada}`],
        ["ficha-nueva", `/admin/collections/equipos-nuevos/${nueva}`],
      ];
      for (const [nombre, ruta] of RUTAS) {
        const antes = consola.length;
        await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(2500);
        const violaciones = await pagina.evaluate(() => window.__violaciones ?? []);
        const unicas = [...new Map(violaciones.map((v) => [JSON.stringify(v), v])).values()];
        // Sin la query: solo origen y ruta de lo bloqueado.
        const limpias = unicas.map((v) => ({
          ...v,
          bloqueado: /^https?:/.test(v.bloqueado)
            ? (() => {
                const u = new URL(v.bloqueado);
                return `${u.origin === origin ? "(mismo origen)" : u.origin}${u.pathname}`;
              })()
            : v.bloqueado,
          fuente: v.fuente.replace(origin, ""),
        }));
        hallazgos.push({
          pantalla: `csp-${nombre}`,
          ancho: ancho.nombre,
          violaciones: limpias,
          consola: consola.slice(antes),
        });
        decir(
          `· ${nombre} (${ancho.nombre}): ${limpias.length} violaciones${limpias.length ? `: ${limpias.map((v) => `${v.directiva} ← ${v.bloqueado}`).join(" | ")}` : ""} · ${consola.length - antes} mensajes de consola`,
        );
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      await contexto.close();
      continue;
    }

    /*
     * Modo `borrador` (`… borrador <id de la página>`, PR 8b): con la sesión abierta, el botón del
     * panel (`/api/borrador/?pagina=<id>`) lleva a la página con su ÚLTIMO BORRADOR y el aviso de
     * vista previa; «Salir de la vista previa» vuelve a lo publicado. El borrador de prueba lo
     * pone y lo quita `scripts/paginas/prueba-borrador.ts` (marca «PRUEBA BORRADOR 8B»).
     */
    /*
     * Modo `vivo` (`… vivo <id> [colección] [campo]`, punto 5): la VISTA PREVIA EN VIVO por efecto.
     * Por defecto, una unidad usada y su nombre. Sin sesión la ruta da 404; con sesión pinta la
     * ficha con `noindex`. A 1440, en el formulario se abre «Vista previa en vivo», se escribe una
     * marca en el campo SIN GUARDAR y el iframe la muestra. En móvil, la ruta misma. Nada se
     * guarda: el contexto se cierra.
     */
    if (MODO === "vivo") {
      const id = process.argv[4];
      if (!/^\d+$/.test(id ?? "")) fallar("Uso: … vivo <id> [colección] [campo]");
      const coleccion = process.argv[5] ?? "equipos-usados";
      const campo = process.argv[6] ?? "nombre";
      const ruta = `${base}/vista-previa/${coleccion}/${id}/`;
      const resultado = [];
      const ok = (texto, bien) => {
        resultado.push(`${bien ? "✓" : "✗"} ${texto}`);
        decir(`${bien ? "✓" : "✗"} ${texto} (${ancho.nombre})`);
      };
      const anonimo = await pagina.evaluate(
        async (r) => (await fetch(r, { credentials: "omit" })).status,
        ruta,
      );
      ok(`sin sesión, la ruta da 404 (HTTP ${anonimo})`, anonimo === 404);
      await pagina.goto(ruta, { waitUntil: "networkidle" });
      const directa = await pagina.evaluate(() => ({
        h1: document.querySelector("h1")?.textContent?.trim() ?? "",
        robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "",
      }));
      ok(`con sesión pinta la ficha («${directa.h1.slice(0, 50)}»)`, directa.h1.length > 0);
      ok(`noindex (${directa.robots})`, /noindex/.test(directa.robots));
      await pagina.screenshot({
        path: path.join(salida, `vivo-ruta-${coleccion}-${ancho.nombre}.png`),
      });
      if (!ancho.movil) {
        const MARCA = " PRUEBA VIVO";
        // Lo guardado antes de empezar: al final tiene que seguir igual (la vista previa no guarda).
        const huella = () =>
          pagina.evaluate(
            async ([b, c, i]) => {
              const doc = await (await fetch(`${b}/api/${c}/${i}?depth=0`)).json();
              const v = await (
                await fetch(`${b}/api/${c}/versions?where[parent][equals]=${i}&limit=1`)
              ).json();
              return `${doc.updatedAt} · ${v.totalDocs} versiones`;
            },
            [base, coleccion, id],
          );
        const antes = await huella();
        // La petición a la función de servidor (las pintadas en el servidor), para repetirla sin sesión.
        let accion = null;
        pagina.on("request", (r) => {
          const h = r.headers();
          if (!accion && r.method() === "POST" && h["next-action"])
            accion = { url: r.url(), cuerpo: r.postData() ?? "", cabeceras: h };
        });
        await pagina.goto(`${base}/admin/collections/${coleccion}/${id}`, {
          waitUntil: "networkidle",
        });
        const paso = async (nombrePaso, accion) => {
          try {
            await accion();
          } catch (e) {
            await pagina.screenshot({ path: path.join(salida, `vivo-fallo-${ancho.nombre}.png`) });
            const estado = await pagina.evaluate(() => {
              const v = document.querySelector(".live-preview-window");
              const f = document.querySelector("iframe.live-preview-iframe");
              const caja = (el) => (el ? JSON.stringify(el.getBoundingClientRect()) : "—");
              return {
                ventana: v ? `${v.className} ${caja(v)}` : "no hay",
                iframe: f ? `${f.getAttribute("src")} ${caja(f)}` : "no hay",
                boton: document.querySelector(".live-preview-toggler")?.className ?? "no hay",
                html: v ? v.innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, "").slice(0, 1500) : "",
              };
            });
            decir(`   estado: ${JSON.stringify(estado)}`);
            fallar(`vivo: falló «${nombrePaso}» (${String(e).split("\n")[0]})`);
          }
        };
        // Payload recuerda por usuario si la dejó abierta: solo se pulsa si está cerrada.
        await paso("abrir la vista previa en vivo", async () => {
          const boton = pagina.locator(".live-preview-toggler").first();
          await boton.waitFor({ timeout: 10000 });
          const activa = (await boton.getAttribute("class"))?.includes("--active");
          if (!activa) await boton.click();
        });
        const marco = pagina.frameLocator("#live-preview-iframe");
        await paso("la ficha en el iframe", () =>
          marco.locator("h1").first().waitFor({ timeout: 20000 }),
        );
        const entrada = pagina.locator(`#field-${campo}`);
        await entrada.click();
        await entrada.press("End");
        await entrada.pressSequentially(MARCA, { delay: 30 });
        // Las pintadas en el servidor tardan más (pausa de 500 ms y la petición): hasta 20 s.
        let vivo = false;
        for (let i = 0; i < 40 && !vivo; i++) {
          await pagina.waitForTimeout(500);
          vivo = ((await marco.locator("body").textContent()) ?? "").includes(MARCA.trim());
        }
        ok(`al escribir en «${campo}» sin guardar, el iframe lo muestra`, vivo);
        if (coleccion !== "equipos-usados") {
          ok("la ficha la pide a la función de servidor", Boolean(accion));
          if (accion) {
            // La misma petición, SIN cookies: no puede devolver la ficha ni lo escrito.
            const cabeceras = { ...accion.cabeceras };
            delete cabeceras.cookie;
            const anon = await pagina.evaluate(
              async ([u, h, c]) => {
                const r = await fetch(u, {
                  method: "POST",
                  headers: h,
                  body: c,
                  credentials: "omit",
                });
                const t = await r.text();
                return { estado: r.status, largo: t.length, texto: t.slice(0, 4000) };
              },
              [accion.url, cabeceras, accion.cuerpo],
            );
            const filtra = anon.texto.includes(MARCA.trim()) || /<h1|"h1"/.test(anon.texto);
            ok(
              `sin sesión, la función de servidor no pinta nada (HTTP ${anon.estado}, ${anon.largo} bytes)`,
              !filtra,
            );
            hallazgos.push({
              pantalla: "vivo-sin-sesion",
              coleccion,
              respuesta: anon.texto.slice(0, 500),
            });
          }
        }
        const despues = await huella();
        ok(`no se guardó nada (${antes} → ${despues})`, antes === despues);
        await pagina.screenshot({
          path: path.join(salida, `vivo-panel-${coleccion}-${ancho.nombre}.png`),
        });
      }
      hallazgos.push({
        pantalla: "vivo",
        ancho: ancho.nombre,
        coleccion,
        id,
        resultado,
        errores,
        fallidas,
      });
      // Sin guardar: se cierra el contexto y lo escrito se pierde.
      await contexto.close();
      continue;
    }

    /*
     * Modo `versiones-orden` (`… versiones-orden <colección> <id>`, #578 de B): la lista de
     * versiones sale por fecha, la más reciente primero, y la hora de la lista, de la comparación y
     * del aviso de «Restaurar» es la de Colombia (no la UTC). NO restaura: el aviso se cancela.
     */
    if (MODO === "versiones-orden") {
      const coleccion = process.argv[4] ?? "equipos-usados";
      const id = process.argv[5] ?? "27";
      const resultado = [];
      const ok = (texto, bien) => {
        resultado.push(`${bien ? "✓" : "✗"} ${texto}`);
        decir(`${bien ? "✓" : "✗"} ${texto} (${ancho.nombre})`);
      };
      const hora = (iso, zona) =>
        new Intl.DateTimeFormat("es-CO", {
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
          timeZone: zona,
        }).format(new Date(iso));
      await pagina.goto(`${base}/admin/collections/${coleccion}/${id}/versions`, {
        waitUntil: "networkidle",
      });
      await pagina.waitForTimeout(1500);
      const api = await pagina.evaluate(
        async ([b, c, i]) =>
          (
            await (
              await fetch(
                `${b}/api/${c}/versions?where[parent][equals]=${i}&sort=-updatedAt&limit=10&depth=0`,
              )
            ).json()
          ).docs.map((d) => ({ id: d.id, updatedAt: d.updatedAt })),
        [base, coleccion, id],
      );
      const filas = await pagina
        .locator("table tbody tr")
        .evaluateAll((trs) =>
          trs.map((tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent?.trim() ?? "")),
        );
      // La columna del id de versión: la que coincide con los ids de la API.
      const ids = filas.map((f) => f.find((c) => /^\d+$/.test(c)) ?? "");
      ok(
        `la lista va por fecha, la más reciente primero (${ids.join(",")})`,
        ids.join(",") === api.map((v) => String(v.id)).join(","),
      );
      const reciente = api[0];
      const colombia = hora(reciente.updatedAt, "America/Bogota");
      const utc = hora(reciente.updatedAt, "UTC");
      ok(
        `la primera fila lleva la hora de Colombia (${colombia}; UTC sería ${utc}): «${filas[0]?.[0]}»`,
        (filas[0] ?? []).join(" ").includes(colombia),
      );
      await pagina.screenshot({
        path: path.join(salida, `versiones-orden-lista-${ancho.nombre}.png`),
      });
      await pagina.goto(`${base}/admin/collections/${coleccion}/${id}/versions/${reciente.id}`, {
        waitUntil: "networkidle",
      });
      await pagina.waitForTimeout(1500);
      const migas =
        (await pagina.locator(".step-nav, nav[aria-label]").first().textContent()) ?? "";
      ok(
        `las migas de la comparación, en hora de Colombia («${migas.trim().slice(-30)}»)`,
        migas.includes(colombia) && !migas.includes(utc),
      );
      await pagina.screenshot({
        path: path.join(salida, `versiones-orden-comparar-${ancho.nombre}.png`),
      });
      const boton = pagina.getByRole("button", { name: /Restaurar/i }).first();
      if (await boton.count()) {
        await boton.click();
        await pagina.waitForTimeout(800);
        const aviso =
          (await pagina
            .locator("dialog, [role=dialog], .modal, .confirmation-modal")
            .last()
            .textContent()
            .catch(() => "")) ?? "";
        ok(
          `el aviso de «Restaurar», en hora de Colombia («${aviso.trim().slice(0, 120)}»)`,
          aviso.includes(colombia) && !aviso.includes(utc),
        );
        await pagina.screenshot({
          path: path.join(salida, `versiones-orden-aviso-${ancho.nombre}.png`),
        });
        await pagina
          .getByRole("button", { name: /Cancelar/i })
          .last()
          .click()
          .catch(() => pagina.keyboard.press("Escape"));
      } else {
        ok("hay botón «Restaurar» en la comparación", false);
      }
      hallazgos.push({
        pantalla: "versiones-orden",
        ancho: ancho.nombre,
        coleccion,
        id,
        resultado,
        errores,
        fallidas,
      });
      await contexto.close();
      continue;
    }

    if (MODO === "borrador") {
      const id = process.argv[4];
      if (!/^\d+$/.test(id ?? "")) fallar("Uso: … borrador <id de la página>");
      const MARCA_BORRADOR = "PRUEBA BORRADOR 8B";
      const leer = () =>
        pagina.evaluate(
          (marca) => ({
            ruta: location.pathname,
            marca: document.body.innerText.includes(marca),
            aviso: document.body.innerText.includes("Vista previa del borrador"),
            h1: document.querySelector("h1")?.textContent?.trim().slice(0, 80) ?? "",
          }),
          MARCA_BORRADOR,
        );
      await pagina.goto(`${base}/api/borrador/?pagina=${id}`, { waitUntil: "networkidle" });
      const dentro = await leer();
      await pagina.screenshot({ path: path.join(salida, `borrador-dentro-${ancho.nombre}.png`) });
      await Promise.all([
        pagina.waitForNavigation({ waitUntil: "networkidle" }),
        pagina.getByRole("button", { name: "Salir de la vista previa" }).click(),
      ]).catch(() => fallar(`No se pudo salir de la vista previa (${ancho.nombre}).`));
      const fuera = await leer();
      await pagina.screenshot({ path: path.join(salida, `borrador-fuera-${ancho.nombre}.png`) });
      hallazgos.push({ pantalla: "borrador", ancho: ancho.nombre, dentro, fuera });
      decir(
        `borrador (${ancho.nombre}): dentro ${JSON.stringify(dentro)} · fuera ${JSON.stringify(fuera)}`,
      );
      if (!dentro.marca || !dentro.aviso)
        fallar(`La vista previa no muestra el borrador (${ancho.nombre}).`);
      if (fuera.marca || fuera.aviso) fallar(`Al salir sigue el borrador (${ancho.nombre}).`);
      if (fuera.ruta !== dentro.ruta) fallar(`Al salir cambió de página: ${fuera.ruta}.`);
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `fuentes` (`… fuentes <carpeta>`): sube por el formulario del panel
     * cada `*.woff2`, `*.woff`, `*.ttf` y `*.otf` de la carpeta con el tipo
     * que manda Chrome en Windows (`application/octet-stream`) y lee lo que
     * guardó Payload (tipo MIME y «Formato»). Crea fuentes «PRUEBA FUENTES —»:
     * borrarlas después (un editor no puede).
     */
    if (MODO === "fuentes") {
      const carpeta = process.argv[4];
      if (!carpeta || !fs.existsSync(carpeta)) fallar("Uso: … fuentes <carpeta con las fuentes>");
      if (ancho.movil) {
        await contexto.close();
        continue;
      }
      const ficheros = fs.readdirSync(carpeta).filter((f) => /\.(woff2?|ttf|otf)$/i.test(f));
      for (const nombre of ficheros) {
        await pagina.goto(`${base}/admin/collections/fuentes/create`, { waitUntil: "networkidle" });
        await pagina.locator('input[type="file"]').setInputFiles({
          name: nombre,
          mimeType: "application/octet-stream",
          buffer: fs.readFileSync(path.join(carpeta, nombre)),
        });
        await pagina.locator("#field-nombre").fill(`PRUEBA FUENTES — ${nombre} ${Date.now()}`);
        await pagina.locator("#action-save").click();
        const creada = await pagina
          .waitForURL((u) => /\/fuentes\/\d+/.test(u.pathname), { timeout: 30_000 })
          .then(() => true)
          .catch(() => false);
        await pagina.waitForTimeout(1500);
        const fichero = path.join(salida, `fuente-${nombre}.png`);
        await pagina.screenshot({ path: fichero, fullPage: true });
        if (!creada) {
          const aviso = await pagina
            .locator(".toast-error, .Toastify__toast--error, [data-sonner-toast]")
            .allTextContents();
          hallazgos.push({ pantalla: "fuente", nombre, creada, aviso });
          decir(`✗ ${nombre}: no se guardó — ${aviso.join(" | ").slice(0, 200)}`);
          continue;
        }
        const id = new URL(pagina.url()).pathname.split("/").filter(Boolean).pop();
        const doc = await pagina.evaluate(async (i) => {
          const r = await fetch(`/api/fuentes/${i}?depth=0`, { credentials: "include" });
          const d = await r.json();
          return { mimeType: d.mimeType, formato: d.formato, filename: d.filename };
        }, id);
        hallazgos.push({ pantalla: "fuente", nombre, creada, id, ...doc });
        decir(`✓ ${nombre}: id ${id} · ${doc.mimeType} · formato ${doc.formato}`);
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      await contexto.close();
      continue;
    }

    /*
     * Modo `imagenes` (`… imagenes <carpeta>`): sube por el formulario del panel cada JPEG, PNG y
     * WebP de la carpeta y lee lo que guardó Payload (nombre, tipo, peso y medidas) y lo que
     * sirve el almacén, para comprobar la reducción al subir (3840 px de ancho, WebP). Crea
     * imágenes «Prueba de reducción al subir…» y las BORRA al terminar (si no puede, lo dice).
     */
    if (MODO === "imagenes") {
      const carpeta = process.argv[4];
      if (!carpeta || !fs.existsSync(carpeta)) fallar("Uso: … imagenes <carpeta con las imágenes>");
      if (ancho.movil) {
        await contexto.close();
        continue;
      }
      const TIPOS = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
      const ficheros = fs.readdirSync(carpeta).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
      for (const nombre of ficheros) {
        const datos = fs.readFileSync(path.join(carpeta, nombre));
        await pagina.goto(`${base}/admin/collections/media/create`, { waitUntil: "networkidle" });
        await pagina.locator('input[type="file"]').setInputFiles({
          name: nombre,
          mimeType: TIPOS[nombre.split(".").pop().toLowerCase()],
          buffer: datos,
        });
        await pagina
          .locator("#field-alt")
          .fill(
            `Prueba de reducción al subir, fichero ${nombre.replace(/\W+/g, " ")} ${Date.now()}`,
          );
        await pagina.locator("#action-save").click();
        const creada = await pagina
          .waitForURL((u) => /\/media\/\d+/.test(u.pathname), { timeout: 60_000 })
          .then(() => true)
          .catch(() => false);
        await pagina.waitForTimeout(1500);
        const avisos = await pagina.locator("[data-sonner-toast]").allTextContents();
        await pagina.screenshot({
          path: path.join(salida, `imagen-${nombre}.png`),
          fullPage: true,
        });
        if (!creada) {
          hallazgos.push({ pantalla: "imagen", nombre, creada, avisos });
          decir(`✗ ${nombre}: no se guardó — ${avisos.join(" | ").slice(0, 300)}`);
          continue;
        }
        const id = new URL(pagina.url()).pathname.split("/").filter(Boolean).pop();
        const doc = await pagina.evaluate(async (i) => {
          const r = await fetch(`/api/media/${i}?depth=0`, { credentials: "include" });
          const d = await r.json();
          const f = await fetch(d.url);
          const b = new Uint8Array(await f.arrayBuffer());
          const firma = String.fromCharCode(...b.slice(0, 4), ...b.slice(8, 12));
          // Un fichero vacío o roto no se puede abrir: se anota, no se rompe la pasada.
          const mapa = await createImageBitmap(new Blob([b])).catch(() => ({
            width: 0,
            height: 0,
          }));
          return {
            filename: d.filename,
            mimeType: d.mimeType,
            filesize: d.filesize,
            medidas: `${d.width}x${d.height}`,
            servido: {
              estado: f.status,
              tipo: f.headers.get("content-type"),
              bytes: b.length,
              firma,
              medidas: `${mapa.width}x${mapa.height}`,
            },
          };
        }, id);
        const borrada = await pagina.evaluate(async (i) => {
          const r = await fetch(`/api/media/${i}`, { method: "DELETE", credentials: "include" });
          return r.status;
        }, id);
        /*
         * Lo SERVIDO tiene que ser lo que dice el registro: mismo tamaño (y no 0), mismo tipo en
         * la cabecera, mismo formato REAL (por la firma del contenido) y mismas medidas. Con
         * Payload 3.90 las WebP de subida directa quedaban en 0 bytes con el registro «bien».
         */
        const FIRMAS = { "image/webp": /^RIFFWEBP/, "image/png": /^.PNG/, "image/jpeg": /^ÿØÿ/ };
        const igual =
          doc.servido.estado === 200 &&
          doc.servido.bytes > 0 &&
          doc.servido.bytes === doc.filesize &&
          doc.servido.tipo === doc.mimeType &&
          (FIRMAS[doc.mimeType]?.test(doc.servido.firma) ?? false) &&
          doc.servido.medidas === doc.medidas;
        hallazgos.push({
          pantalla: "imagen",
          nombre,
          original: datos.length,
          id,
          ...doc,
          servidoIgualQueElRegistro: igual,
          avisos,
          borrada,
        });
        if (!igual) {
          decir(
            `✗ ${nombre}: lo servido NO coincide con el registro — registro ${doc.mimeType} ` +
              `${doc.filesize} bytes ${doc.medidas}; servido ${JSON.stringify(doc.servido)}`,
          );
        }
        decir(
          `${igual ? "✓" : "·"} ${nombre} (${datos.length} bytes) → id ${id} · ${doc.filename} · ${doc.mimeType} · ` +
            `${doc.filesize} bytes · ${doc.medidas} · servido ${JSON.stringify(doc.servido)} · ` +
            `avisos: ${avisos.join(" | ").slice(0, 300) || "ninguno"} · borrado: HTTP ${borrada}`,
        );
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      await contexto.close();
      continue;
    }

    /*
     * Modo `archivo-viejo` (2026-12-01, subida a Payload 3.90): un archivo subido ANTES de que
     * existiera la columna `_objectkey` tiene que seguir sirviéndose, editándose y borrándose.
     * Solo toca imágenes cuyo texto alternativo empieza por «QA- archivo viejo».
     *   … archivo-viejo crear  → contra un preview con el código ANTERIOR: sube la imagen de prueba.
     *   … archivo-viejo        → contra el preview nuevo: la sirve, le cambia el alt y la borra.
     */
    if (MODO === "archivo-viejo") {
      if (ancho.movil) {
        await contexto.close();
        continue;
      }
      const MARCA = "QA- archivo viejo";
      const buscar = () =>
        pagina.evaluate(async (marca) => {
          const r = await fetch(
            `/api/media?depth=0&limit=5&sort=-createdAt&where[alt][like]=${encodeURIComponent(marca)}`,
            { credentials: "include" },
          );
          const d = await r.json();
          return (d.docs ?? []).filter((x) => String(x.alt ?? "").startsWith(marca));
        }, MARCA);
      const servido = (url) =>
        pagina.evaluate(async (u) => {
          const r = await fetch(`${u}?qa=${Date.now()}`, { cache: "no-store" });
          return r.status;
        }, url);
      const anotar = (paso, ok, detalle) => {
        hallazgos.push({ pantalla: "archivo-viejo", paso, ok, detalle });
        decir(`${ok ? "✓" : "✗"} ${paso} — ${detalle}`);
      };

      if (process.argv[4] === "crear") {
        await pagina.goto(`${base}/admin/collections/media/create`, { waitUntil: "networkidle" });
        // Una imagen propia, pintada aquí mismo: sin ficheros ni dependencias.
        const png = await pagina.evaluate(async () => {
          const lienzo = document.createElement("canvas");
          lienzo.width = 640;
          lienzo.height = 400;
          const c = lienzo.getContext("2d");
          c.fillStyle = "#d92035";
          c.fillRect(0, 0, 640, 400);
          c.fillStyle = "#ffffff";
          c.font = "bold 40px sans-serif";
          c.fillText("QA archivo viejo", 40, 210);
          const blob = await new Promise((listo) => lienzo.toBlob(listo, "image/png"));
          return Array.from(new Uint8Array(await blob.arrayBuffer()));
        });
        await pagina.locator('input[type="file"]').setInputFiles({
          name: `qa-archivo-viejo-${Date.now()}.png`,
          mimeType: "image/png",
          buffer: Buffer.from(png),
        });
        await pagina.locator("#field-alt").fill(`${MARCA}, imagen de prueba ${Date.now()}`);
        await pagina.locator("#action-save").click();
        const creada = await pagina
          .waitForURL((u) => /\/media\/\d+/.test(u.pathname), { timeout: 60_000 })
          .then(() => true)
          .catch(() => false);
        const id = creada ? new URL(pagina.url()).pathname.split("/").filter(Boolean).pop() : null;
        anotar(
          "crear",
          creada,
          creada ? `imagen ${id} subida con el código de este preview` : "no se guardó",
        );
        await pagina.screenshot({ path: path.join(salida, "archivo-viejo-crear.png") });
      } else {
        const [doc] = await buscar();
        if (!doc)
          fallar(`No hay ninguna imagen «${MARCA}…»: créala antes con «archivo-viejo crear».`);
        // «(sin columna)»: el código de este preview no conoce el campo.
        const clave = "_objectKey" in doc ? doc._objectKey || "(vacía)" : "(sin columna)";
        anotar("encontrada", true, `imagen ${doc.id} · ${doc.filename} · _objectKey: ${clave}`);
        const antes = await servido(doc.url);
        anotar("se sirve", antes === 200, `HTTP ${antes}`);

        const altNuevo = `${MARCA}, alt cambiado ${Date.now()}`;
        await pagina.goto(`${base}/admin/collections/media/${doc.id}`, {
          waitUntil: "networkidle",
        });
        await pagina.locator("#field-alt").fill(altNuevo);
        const guardado = pagina
          .waitForResponse(
            (r) => r.request().method() === "PATCH" && r.url().includes(`/api/media/${doc.id}`),
            { timeout: 60_000 },
          )
          .then((r) => r.status())
          .catch(() => 0);
        await pagina.locator("#action-save").click();
        const estadoGuardar = await guardado;
        await pagina.waitForTimeout(1500);
        await pagina.screenshot({ path: path.join(salida, "archivo-viejo-editada.png") });
        const [tras] = await buscar();
        anotar(
          "editar el alt",
          estadoGuardar === 200 && tras?.alt === altNuevo && tras?.url === doc.url,
          `guardar HTTP ${estadoGuardar}; alt guardado: ${tras?.alt === altNuevo}; misma URL: ${tras?.url === doc.url}`,
        );
        const despues = await servido(doc.url);
        anotar("se sigue sirviendo tras editar", despues === 200, `HTTP ${despues}`);

        const borrada = await pagina.evaluate(async (i) => {
          const r = await fetch(`/api/media/${i}`, { method: "DELETE", credentials: "include" });
          return r.status;
        }, doc.id);
        const quedan = (await buscar()).filter((x) => x.id === doc.id).length;
        anotar(
          "borrar",
          borrada === 200 && quedan === 0,
          `HTTP ${borrada}; sigue en la lista: ${quedan > 0}`,
        );
        // El CDN del Blob puede tardar hasta 60 s en dejar de servir un fichero borrado (§10.32).
        await pagina.waitForTimeout(70_000);
        const final = await servido(doc.url);
        anotar(
          "el fichero deja de servirse",
          final === 404,
          `HTTP ${final} a los 70 s del borrado${final === 404 ? "" : " (el fichero sigue en el Blob)"}`,
        );
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `vista-rapida` (tanda 28 t1): la miniatura de una fila abre la ventana con sus fotos y
     * datos. Por lista: la miniatura es un botón con nombre y el nombre sigue enlazando a la ficha;
     * la ventana carga, ←/→ pasan de foto, «Siguiente» cambia de fila sin cerrar, nada desborda,
     * Esc cierra y el foco vuelve a la miniatura de la fila que se veía. Sin sesión, 403. Solo lee.
     * Capturas: `vista-rapida-<lista>-<ancho>.png`.
     */
    if (MODO === "vista-rapida") {
      const LISTAS = ancho.movil
        ? ["equipos-usados", "equipos-nuevos", "modelos-repuesto"]
        : ["equipos-usados", "equipos-nuevos", "modelos-repuesto", "marcas", "articulos"];
      const anotar = (lista, paso, ok, detalle = "") => {
        hallazgos.push({ pantalla: "vista-rapida", ancho: ancho.nombre, lista, paso, ok, detalle });
        decir(
          `${ok ? "✓" : "✗"} ${lista} (${ancho.nombre}): ${paso}${detalle ? ` — ${detalle}` : ""}`,
        );
      };
      for (const lista of LISTAS) {
        await pagina.goto(`${base}/admin/collections/${lista}?limit=10`, {
          waitUntil: "networkidle",
        });
        const botones = pagina.locator("button[data-vista-rapida]");
        const cuantos = await botones.count();
        if (cuantos === 0) {
          anotar(lista, "la lista tiene miniaturas con vista rápida", false, "ninguna");
          continue;
        }
        const primero = botones.first();
        const etiqueta = (await primero.getAttribute("aria-label")) ?? "";
        const idFila = await primero.getAttribute("data-id");
        anotar(
          lista,
          "la miniatura es un botón con nombre",
          /^Vista rápida de .+/.test(etiqueta),
          etiqueta,
        );
        // El nombre de la fila sigue abriendo la ficha (un enlace, fuera del botón).
        const enlaces = await pagina
          .locator(`table a[href$="/collections/${lista}/${idFila}"]`)
          .count();
        anotar(
          lista,
          "el nombre de la fila enlaza a la ficha",
          enlaces > 0,
          `${enlaces} enlace(s)`,
        );

        await primero.click();
        const ventana = pagina.locator("dialog.pq-vp[open]");
        await ventana.waitFor({ timeout: 15_000 });
        await ventana
          .locator(".pq-vp__datos, .pq-aviso")
          .first()
          .waitFor({ timeout: 30_000 })
          .catch(() => {});
        const leer = () =>
          ventana.evaluate((d) => ({
            titulo: d.querySelector(".pq-vp__titulo")?.textContent?.trim() ?? "",
            datos: [...d.querySelectorAll(".pq-vp__datos dt")].map((n) => n.textContent.trim()),
            fotos:
              d.querySelectorAll(".pq-vr__mini").length ||
              (d.querySelector(".pq-vp__imagen") ? 1 : 0),
            contador: d.querySelector(".pq-vr__contador")?.textContent?.trim() ?? "",
            estado: d.querySelector(".pq-vr__estado")?.textContent?.trim() ?? "",
            editar: d.querySelector(".pq-vr__accion--principal")?.getAttribute("href") ?? "",
            // El texto de los botones se tiene que LEER: contraste del texto con su fondo.
            // Los colores de los botones, como canales: el contraste se calcula fuera,
            // con `contraste` (src/lib/qa/contraste.mjs), que tiene sus pruebas.
            colores: [...d.querySelectorAll(".pq-vr__accion")].map((a) => {
              // El navegador convierte cualquier color (oklch, color-mix…) a sus cuatro
              // canales al pintarlo en un lienzo: se leen de ahí, sin interpretar texto.
              const canales = (color) => {
                const c = document.createElement("canvas").getContext("2d");
                c.clearRect(0, 0, 1, 1);
                c.fillStyle = color;
                c.fillRect(0, 0, 1, 1);
                return [...c.getImageData(0, 0, 1, 1).data];
              };
              // El fondo es el del primer elemento, de este hacia arriba, que pinta uno
              // opaco: un botón de fondo transparente se lee sobre el de la ventana.
              let fondo = null;
              for (let e = a; e && !fondo; e = e.parentElement) {
                const c = canales(getComputedStyle(e).backgroundColor);
                if (c[3] >= 250) fondo = c;
              }
              return {
                nombre: a.textContent.trim(),
                texto: canales(getComputedStyle(a).color),
                fondo,
              };
            }),
            verEnSitio: [...d.querySelectorAll(".pq-vr__accion")].some((a) =>
              a.textContent.includes("Ver en el sitio"),
            ),
            posicion: d.querySelector(".pq-vr__posicion")?.textContent?.trim() ?? "",
            dentro: d.contains(document.activeElement),
            desborda:
              d.querySelector(".pq-vp__caja").scrollWidth >
                d.querySelector(".pq-vp__caja").clientWidth ||
              document.documentElement.scrollWidth > window.innerWidth,
            cabe: d.getBoundingClientRect().right <= window.innerWidth + 1,
          }));
        let v = await leer();
        anotar(
          lista,
          "la ventana carga sus datos",
          v.datos.length > 0 && v.editar.endsWith(`/collections/${lista}/${idFila}`),
          `«${v.titulo.slice(0, 70)}» · ${v.fotos} foto(s) · ${v.estado || "sin estado"} · ` +
            `datos: ${v.datos.join(", ")} · ver en el sitio: ${v.verEnSitio ? "sí" : "no"}`,
        );
        anotar(lista, "el foco queda dentro y nada desborda", v.dentro && !v.desborda && v.cabe);
        anotar(
          lista,
          "el texto de «Editar» y «Ver en el sitio» se lee (contraste de 4,5 o más)",
          v.colores.length > 0 && v.colores.every((c) => contraste(c.texto, c.fondo) >= 4.5),
          v.colores
            .map(
              (c) =>
                `${c.nombre}: ${contraste(c.texto, c.fondo)} (texto ${c.texto.slice(0, 3).join(",")} sobre ${c.fondo ? c.fondo.slice(0, 3).join(",") : "sin fondo opaco"})`,
            )
            .join(" · "),
        );
        if (v.fotos > 1) {
          await pagina.keyboard.press("ArrowRight");
          await pagina.waitForTimeout(300);
          const tras = (await leer()).contador;
          anotar(lista, "→ pasa a la foto siguiente", /^Foto 2 de /.test(tras), tras);
        }
        // La foto se tiene que VER: cargada y con tamaño. Se espera a que cargue antes de
        // capturar (una captura anterior salió sin foto porque aún no había llegado).
        if (v.fotos > 0) {
          const vista = await esperarFoto(ventana);
          anotar(
            lista,
            "la foto se ve en la ventana (cargada y con tamaño)",
            vista.cargada && vista.ancho >= 80 && vista.alto >= 60,
            `${vista.cargada ? "cargada" : "sin cargar"}, ${vista.ancho} × ${vista.alto} px`,
          );
        }
        await pagina.screenshot({
          path: path.join(salida, `vista-rapida-${lista}-${ancho.nombre}.png`),
        });

        const siguiente = ventana.locator(".pq-vr__fila", { hasText: "Siguiente" });
        let idActual = idFila;
        if (
          (await siguiente.count()) > 0 &&
          (await siguiente.getAttribute("aria-disabled")) !== "true"
        ) {
          await siguiente.click();
          await ventana
            .locator(".pq-vp__datos")
            .first()
            .waitFor({ timeout: 30_000 })
            .catch(() => {});
          const otra = await leer();
          anotar(
            lista,
            "«Siguiente» cambia de fila sin cerrar",
            otra.posicion.startsWith("2 de") && otra.editar !== v.editar,
            `${otra.posicion} · «${otra.titulo.slice(0, 60)}»`,
          );
          idActual = otra.editar.split("/").pop();
          v = otra;
        }
        await pagina.keyboard.press("Escape");
        await pagina.waitForTimeout(400);
        const cierre = await pagina.evaluate(() => ({
          abierta: !!document.querySelector("dialog.pq-vp[open]"),
          foco: document.activeElement?.getAttribute("data-id") ?? null,
          esBoton: document.activeElement?.hasAttribute("data-vista-rapida") ?? false,
        }));
        anotar(
          lista,
          "Esc cierra y el foco vuelve a la miniatura de la fila vista",
          !cierre.abierta && cierre.esBoton && cierre.foco === idActual,
          JSON.stringify(cierre),
        );
        if (lista === "equipos-usados" && !ancho.movil) {
          sondas.add(`/api/${lista}/${idFila}/vista-rapida/`);
          const sinSesion = await pagina.evaluate(async (ruta) => {
            const r = await fetch(ruta, { credentials: "omit" });
            return r.status;
          }, `/api/${lista}/${idFila}/vista-rapida/`);
          anotar(
            lista,
            "sin sesión, el servidor no da los datos",
            sinSesion === 403,
            `HTTP ${sinSesion}`,
          );
        }
      }

      /*
       * OTROS ANCHOS Y ZOOM (solo en la pasada de escritorio): la ventana abierta a 768, 1024,
       * 1920 y 2560 en las tres listas de producto, a 3840 solo en usadas, y con zoom del 200 % a
       * 1440 (una ventana de 720 px con el doble de densidad). Una página cada vez. Comprueba que
       * la ventana cabe, que nada desborda y que el foco queda dentro; deja una captura por vista.
       */
      if (!ancho.movil) {
        const PRODUCTOS = ["equipos-usados", "equipos-nuevos", "modelos-repuesto"];
        const VISTAS = [
          { nombre: "768", viewport: { width: 768, height: 1024 }, listas: PRODUCTOS },
          { nombre: "1024", viewport: { width: 1024, height: 768 }, listas: PRODUCTOS },
          { nombre: "1920", viewport: { width: 1920, height: 1080 }, listas: PRODUCTOS },
          { nombre: "2560", viewport: { width: 2560, height: 1440 }, listas: PRODUCTOS },
          { nombre: "3840", viewport: { width: 3840, height: 2160 }, listas: ["equipos-usados"] },
          {
            nombre: "1440-zoom200",
            viewport: { width: 720, height: 450 },
            densidad: 2,
            listas: PRODUCTOS,
          },
        ];
        const sesion = await contexto.storageState();
        for (const vista of VISTAS) {
          const otro = await navegador.newContext({
            viewport: vista.viewport,
            deviceScaleFactor: vista.densidad ?? 1,
            locale: "es-CO",
            storageState: sesion,
          });
          await instalarDerivacion(otro, origin, bypass);
          const pag = await otro.newPage();
          for (const lista of vista.listas) {
            await pag.goto(`${base}/admin/collections/${lista}?limit=10`, {
              waitUntil: "networkidle",
            });
            const boton = pag.locator("button[data-vista-rapida]").first();
            if ((await boton.count()) === 0) {
              anotar(lista, `a ${vista.nombre}: hay miniaturas con vista rápida`, false, "ninguna");
              continue;
            }
            await boton.scrollIntoViewIfNeeded();
            await boton.click();
            const abierta = pag.locator("dialog.pq-vp[open]");
            await abierta.waitFor({ timeout: 15_000 });
            await abierta
              .locator(".pq-vp__datos, .pq-aviso")
              .first()
              .waitFor({ timeout: 30_000 })
              .catch(() => {});
            const m = await abierta.evaluate((d) => {
              const caja = d.querySelector(".pq-vp__caja");
              const r = d.getBoundingClientRect();
              return {
                datos: d.querySelectorAll(".pq-vp__datos dt").length,
                cabe:
                  r.left >= -1 &&
                  r.top >= -1 &&
                  r.right <= window.innerWidth + 1 &&
                  r.bottom <= window.innerHeight + 1,
                desborda:
                  caja.scrollWidth > caja.clientWidth ||
                  document.documentElement.scrollWidth > window.innerWidth,
                dentro: d.contains(document.activeElement),
                ancho: Math.round(r.width),
                alto: Math.round(r.height),
              };
            });
            anotar(
              lista,
              `a ${vista.nombre}: la ventana cabe, no desborda y tiene el foco`,
              m.datos > 0 && m.cabe && !m.desborda && m.dentro,
              `${m.ancho}×${m.alto} px · ${m.datos} datos`,
            );
            // Como a 1440: la captura espera a la foto (antes salía con el hueco gris reservado).
            if ((await abierta.locator("img.pq-vp__imagen").count()) > 0)
              await esperarFoto(abierta);
            await pag.screenshot({
              path: path.join(salida, `vista-rapida-${lista}-${vista.nombre}.png`),
            });
            await pag.keyboard.press("Escape");
            await pag.waitForTimeout(300);
          }
          await otro.close();
        }
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `listas` (F3, decisiones-panel.md §24): captura las listas con
     * estados, fechas y miniaturas, y registra el resultado de ORDENAR, FILTRAR
     * y BUSCAR (las primeras filas) para comparar antes y después. Solo lee.
     * Solicitudes, con un filtro que no encuentra nada: no carga datos personales.
     */
    if (MODO === "listas") {
      const LISTAS = [
        ["lista-equipos-nuevos", "/admin/collections/equipos-nuevos"],
        ["lista-equipos-usados", "/admin/collections/equipos-usados"],
        ["lista-modelos", "/admin/collections/modelos-repuesto"],
        ["lista-articulos", "/admin/collections/articulos"],
        ["lista-imagenes", "/admin/collections/media"],
        ["lista-documentos", "/admin/collections/documentos"],
        ["lista-testimonios", "/admin/collections/testimonios"],
        ["lista-preguntas", "/admin/collections/preguntas-frecuentes"],
        ["lista-redirecciones", "/admin/collections/redirects"],
        ["lista-solicitudes-vacia", "/admin/collections/solicitudes?where[id][equals]=0"],
      ];
      const filas = () =>
        pagina.evaluate(() =>
          [...document.querySelectorAll("table tbody tr")]
            .slice(0, 5)
            .map((tr) => tr.querySelector("td:nth-child(2)")?.textContent?.trim().slice(0, 60)),
        );
      for (const [nombre, ruta] of LISTAS) {
        await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        await pagina.screenshot({
          path: path.join(salida, `${nombre}-${ancho.nombre}.png`),
          fullPage: true,
        });
        const celdas = await pagina.evaluate(() => ({
          insignias: [...document.querySelectorAll(".pq-insignia")].map((e) =>
            e.textContent.trim(),
          ),
          fechas: [...document.querySelectorAll(".pq-fecha")].slice(0, 3).map((e) => ({
            texto: e.textContent.trim(),
            title: e.getAttribute("title"),
            tabIndex: e.tabIndex,
          })),
          miniaturas: [...document.querySelectorAll(".pq-miniatura img, .file__thumbnail img")]
            .slice(0, 3)
            .map((i) => ({
              loading: i.getAttribute("loading"),
              // Solo SI pasa por el optimizador: la URL lleva dentro el host
              // del almacén, que no debe acabar en ningún fichero de hallazgos.
              optimizada: (i.getAttribute("src") ?? "").startsWith("/_next/image"),
            })),
          columnas: [...document.querySelectorAll("table thead th")].map((th) =>
            th.textContent.trim(),
          ),
        }));
        hallazgos.push({ pantalla: nombre, ancho: ancho.nombre, ...celdas });
        decir(`✓ ${nombre} (${ancho.nombre})`);
      }
      // ORDENAR, FILTRAR y BUSCAR: mismas URL antes y después; se comparan las filas.
      const PRUEBAS = [
        ["orden-nombre-asc", "/admin/collections/equipos-nuevos?sort=nombre"],
        ["orden-nombre-desc", "/admin/collections/equipos-nuevos?sort=-nombre"],
        ["orden-actualizado", "/admin/collections/media?sort=-updatedAt"],
        ["filtro-disponible", "/admin/collections/equipos-usados?where[disponible][equals]=true"],
        ["filtro-sin-fotos", "/admin/collections/equipos-nuevos?where[imagenes][exists]=false"],
        ["busqueda-modelos", "/admin/collections/modelos-repuesto?search=320"],
        ["busqueda-articulos", "/admin/collections/articulos?search=excavadora"],
      ];
      const resultados = {};
      for (const [nombre, ruta] of PRUEBAS) {
        await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1000);
        resultados[nombre] = {
          filas: await filas(),
          total: await pagina
            .locator(".page-controls__page-info")
            .first()
            .textContent()
            .catch(() => null),
        };
      }
      hallazgos.push({ pantalla: "ordenar-filtrar-buscar", ancho: ancho.nombre, resultados });
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `orden` (2026-10-26, #379): las listas de tipos y de equipos nuevos de Case,
     * ordenadas por la columna «Orden» (vacíos al final), con la columna a la vista. Solo lee.
     */
    if (MODO === "orden") {
      const LISTAS = [
        [
          "orden-tipos-case",
          "/admin/collections/tipos-maquinaria?sort=orden&where[marca.slug][equals]=case-construction",
        ],
        [
          "orden-equipos-case",
          "/admin/collections/equipos-nuevos?sort=orden&where[marca.slug][equals]=case-construction",
        ],
      ];
      for (const [nombre, ruta] of LISTAS) {
        await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        await pagina.screenshot({
          path: path.join(salida, `${nombre}-${ancho.nombre}.png`),
          fullPage: true,
        });
        const lista = await pagina.evaluate(() => {
          const columnas = [...document.querySelectorAll("table thead th")].map((th) =>
            th.textContent.trim(),
          );
          const iOrden = columnas.findIndex((c) => /^orden/i.test(c));
          return {
            columnas,
            filas: [...document.querySelectorAll("table tbody tr")].slice(0, 8).map((tr) => ({
              nombre: tr.querySelector("td:nth-child(2)")?.textContent?.trim().slice(0, 50),
              orden: iOrden >= 0 ? tr.children[iOrden]?.textContent?.trim() : null,
            })),
          };
        });
        hallazgos.push({ pantalla: nombre, ancho: ancho.nombre, ...lista });
        decir(`✓ ${nombre} (${ancho.nombre})`);
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `emergentes` (tanda 30, T2): la pila de avisos emergentes. NO GUARDA NADA: abre el
     * formulario de una pregunta frecuente nueva con `?pq-avisos-prueba=N`, y la pila lanza N avisos
     * de error de prueba (solo en un preview). 7 avisos seguidos: deben verse 5, apilados sin
     * solaparse (el más viejo abajo) y 2 en cola. Comprueba también la pausa con el ratón encima,
     * que al irse el primero entra uno de la cola, el botón «Cerrar aviso», el contraste del texto y,
     * en móvil, que no tapan los botones de guardar. En la pasada de escritorio repite la medida a
     * 768, 1024, 720 × 450 (1440 al 200 %), 1920 y 2560.
     */
    if (MODO === "emergentes") {
      const RUTA = "/admin/collections/preguntas-frecuentes/create";
      const conContraste = (m) => ({
        ...m,
        items: m.items.map(({ colTitulo, colCerrar, fondo, ...x }) => ({
          ...x,
          contrasteTitulo: colTitulo ? contraste(colTitulo, fondo) : null,
          contrasteCerrar: colCerrar ? contraste(colCerrar, fondo) : null,
        })),
      });
      const medir = async () =>
        conContraste(
          await pagina.evaluate(() => {
            // Canales de color pintados en un lienzo; el contraste se calcula fuera, con
            // `contraste` (src/lib/qa/contraste.mjs), que tiene sus pruebas.
            const canales = (color) => {
              const c = document.createElement("canvas").getContext("2d");
              c.clearRect(0, 0, 1, 1);
              c.fillStyle = color;
              c.fillRect(0, 0, 1, 1);
              return [...c.getImageData(0, 0, 1, 1).data];
            };
            const items = [...document.querySelectorAll(".pq-emergente")].map((li) => {
              const r = li.getBoundingClientRect();
              const caja = li.querySelector(".pq-emergente__caja");
              const titulo = li.querySelector(".pq-emergente__titulo");
              const cerrar = li.querySelector(".pq-emergente__cerrar");
              const fondo = caja ? canales(getComputedStyle(caja).backgroundColor) : null;
              return {
                id: li.dataset.avisoId,
                tipo: li.dataset.tipo,
                top: Math.round(r.top),
                bottom: Math.round(r.bottom),
                derecha: Math.round(window.innerWidth - r.right),
                texto: titulo?.textContent?.trim().slice(0, 60),
                colTitulo: titulo ? canales(getComputedStyle(titulo).color) : null,
                colCerrar: cerrar ? canales(getComputedStyle(cerrar).color) : null,
                fondo,
              };
            });
            const ordenados = [...items].sort((a, b) => a.top - b.top);
            let solapes = 0;
            for (let i = 1; i < ordenados.length; i++)
              if (ordenados[i].top < ordenados[i - 1].bottom - 1) solapes++;
            // El más viejo (id menor) debe ser el de más abajo.
            const porLlegada = [...items].sort((a, b) => Number(a.id) - Number(b.id));
            const viejoAbajo = porLlegada.every(
              (x, i) => i === 0 || x.bottom <= porLlegada[i - 1].top + 1,
            );
            const botones = [
              ...document.querySelectorAll(
                "#action-save, #action-publish, #action-save-draft, .doc-controls__controls button",
              ),
            ]
              .filter((b) => b.offsetParent !== null)
              .map((b) => b.getBoundingClientRect());
            const tapados = botones.filter((b) =>
              items.some(
                (x) => x.top < b.bottom && x.bottom > b.top && b.right > window.innerWidth - 400,
              ),
            ).length;
            const payload = document.querySelector(".payload-toast-container");
            return {
              ventana: `${window.innerWidth}×${window.innerHeight}`,
              visibles: items.length,
              enCola: document.querySelector(".pq-emergentes__cola")?.textContent?.trim() ?? null,
              solapes,
              viejoAbajo,
              botonesTapados: tapados,
              sonnerDePayloadVisible: payload
                ? getComputedStyle(payload).display !== "none"
                : false,
              dentroDeLaVentana: items.every((x) => x.top >= 0 && x.derecha >= 0),
              regionUrgente:
                document
                  .querySelector('[role="alert"][aria-live="assertive"]')
                  ?.textContent?.slice(0, 80) ?? null,
              items,
            };
          }),
        );
      // Payload valida en el navegador: un formulario vacío no saca avisos. Los lanza la propia pila
      // con `?pq-avisos-prueba=N`, que solo funciona en un preview y no escribe nada.
      const lanzar = async (n) => {
        await pagina.goto(`${base}${RUTA}?pq-avisos-prueba=${n}`, { waitUntil: "networkidle" });
        await pagina.mouse.move(5, 5);
        await pagina.waitForTimeout(n * 150 + 900);
      };
      const foto = (nombre) =>
        pagina.screenshot({ path: path.join(salida, `${nombre}-${ancho.nombre}.png`) });

      await lanzar(7);
      await foto("emergentes-7");
      hallazgos.push({ pantalla: "emergentes-7", ancho: ancho.nombre, ...(await medir()) });

      // Pausa: con el ratón encima 10 s, no se va ninguno (el error dura 8 s).
      const pila = pagina.locator(".pq-emergentes");
      await pila.hover();
      await pagina.waitForTimeout(10000);
      hallazgos.push({ pantalla: "emergentes-pausa-10s", ancho: ancho.nombre, ...(await medir()) });
      await pagina.mouse.move(5, 5);
      // Fuera: a los ~8,5 s los de la primera tanda se van y entran los de la cola.
      await pagina.waitForTimeout(8700);
      await foto("emergentes-tras-8s");
      hallazgos.push({ pantalla: "emergentes-tras-8s", ancho: ancho.nombre, ...(await medir()) });

      // «Cerrar aviso» con el teclado sobre el de abajo.
      await lanzar(3);
      const antes = (await medir()).visibles;
      const cerrar = pagina.locator(".pq-emergente .pq-emergente__cerrar").first();
      await cerrar.focus();
      await foto("emergentes-foco-cerrar");
      await pagina.keyboard.press("Enter");
      await pagina.waitForTimeout(500);
      const despues = await medir();
      hallazgos.push({
        pantalla: "emergentes-cerrar",
        ancho: ancho.nombre,
        antes,
        despues: despues.visibles,
        enCola: despues.enCola,
      });

      if (!ancho.movil) {
        const OTROS = [
          { width: 768, height: 1024 },
          { width: 1024, height: 768 },
          { width: 720, height: 450 },
          { width: 1920, height: 1080 },
          { width: 2560, height: 1440 },
        ];
        for (const v of OTROS) {
          await pagina.setViewportSize(v);
          await lanzar(6);
          await pagina.screenshot({
            path: path.join(salida, `emergentes-${v.width}x${v.height}.png`),
          });
          hallazgos.push({
            pantalla: `emergentes-${v.width}x${v.height}`,
            ancho: ancho.nombre,
            ...(await medir()),
          });
        }
        await pagina.setViewportSize(ancho.viewport);
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `redes` (tanda 29 t3): «Redes sociales» de «SEO y datos de la empresa». Arrastra la
     * segunda fila por su asa por encima de la primera y lee el orden de las direcciones antes y
     * después. NO guarda: sale de la página sin pulsar «Guardar».
     */
    if (MODO === "redes") {
      await pagina.goto(`${base}/admin/globals/seo`, { waitUntil: "networkidle" });
      await pagina.waitForSelector('input[name^="empresa.redes."]', { timeout: 30_000 });
      await pagina.waitForTimeout(1500);
      const leer = () =>
        pagina.evaluate(() =>
          [...document.querySelectorAll('input[name^="empresa.redes."][name$=".url"]')].map(
            (i) => i.value,
          ),
        );
      const antes = await leer();
      // Las dos primeras filas a la vista antes de medir: fuera de pantalla no hay asa que coger.
      await pagina.evaluate(() =>
        document
          .querySelector('input[name="empresa.redes.0.url"]')
          ?.closest(".array-field")
          ?.scrollIntoView({ block: "start" }),
      );
      await pagina.waitForTimeout(500);
      const asas = await pagina.evaluate(() => {
        const campo = document
          .querySelector('input[name="empresa.redes.0.url"]')
          ?.closest(".array-field");
        const filas = campo ? [...campo.querySelectorAll(".array-field__draggable-rows > *")] : [];
        return {
          campo: !!campo,
          clases: campo?.className ?? "",
          filas: filas.length,
          asas: filas.map((f) => {
            const asa = f.querySelector(".collapsible__drag");
            if (!asa) return null;
            const r = asa.getBoundingClientRect();
            const encima = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            const cs = getComputedStyle(asa);
            return {
              caja: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
              display: cs.display,
              visible: cs.visibility,
              encima: encima ? `${encima.tagName}.${encima.className}` : null,
              dentro: !!encima && asa.contains(encima),
              atributos: [...asa.attributes].map((a) => `${a.name}=${a.value}`).join(" "),
            };
          }),
        };
      });
      decir(`  redes antes: ${JSON.stringify(antes)}`);
      decir(`  asas: ${JSON.stringify(asas)}`);
      const asa = pagina.locator(".array-field__draggable-rows > * .collapsible__drag");
      if ((await asa.count()) >= 2) {
        const a = await asa.nth(1).boundingBox();
        const b = await asa.nth(0).boundingBox();
        await pagina.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await pagina.mouse.down();
        // dnd-kit se activa tras 5 px de movimiento: primero un paso corto, luego el recorrido.
        await pagina.mouse.move(a.x + a.width / 2, a.y + a.height / 2 - 8, { steps: 4 });
        for (let i = 1; i <= 20; i++)
          await pagina.mouse.move(
            a.x + a.width / 2,
            a.y + a.height / 2 + ((b.y - 4 - a.y - a.height / 2) * i) / 20,
          );
        await pagina.waitForTimeout(300);
        await pagina.mouse.up();
        await pagina.waitForTimeout(1000);
      }
      const despues = await leer();
      decir(`  redes después de arrastrar: ${JSON.stringify(despues)}`);
      await pagina.screenshot({ path: path.join(salida, `redes-${ancho.nombre}.png`) });
      hallazgos.push({ pantalla: "redes", ancho: ancho.nombre, antes, asas, despues, errores });
      await contexto.close();
      continue;
    }

    /*
     * Modo `barra` (tanda 30, T3 v2): el menú lateral con el modelo de Figma. Graba un VÍDEO de
     * la pasada (carpeta `video/`). A 1440: desplegada; acordeón (un grupo abierto); desplazamiento
     * al pasar el ratón; buscador (Ctrl+K, resultados, Esc); flechas; la píldora sobre la activa
     * tras navegar; menú del usuario (foco dentro, Esc); plegar con Ctrl+B; globo; clic en el icono
     * de un grupo (despliega con ese grupo); sigue plegada al recargar; 1024 (empieza plegada y,
     * desplegada, va encima), 1920, 2560 y 720×450. En 768 y en móvil: el cajón (foco atrapado, Esc,
     * toque en el fondo y deslizar). Solo escribe las preferencias del menú (plegado y grupo
     * abierto) y lo deja desplegado.
     */
    /*
     * Modo `orden-menu` (JP, 2026-12-04; `orden` ya era el del #379): «Ordenar el menú» en tres zonas. En escritorio, a 1440×900,
     * 1366×768, 1280×720 y 720×450 (1440 al 200 %): entrando con la barra PLEGADA, que se despliega
     * sola; la flecha desactivada con su globo; la cabecera fija, la lista con scroll propio sin
     * solaparse con la tarjeta del usuario; el desplazamiento automático al arrastrar cerca del
     * borde de abajo; y que «Bajar» deja a la vista lo movido. «Restaurar orden» al final y «Listo»
     * devuelve la barra plegada. En móvil, lo mismo dentro del cajón. Además, el modo normal con
     * todos los grupos largos: scroll solo en el centro.
     */
    if (MODO === "orden-menu") {
      const foto = (nombre) =>
        pagina.screenshot({ path: path.join(salida, `${nombre}-${ancho.nombre}.png`) });
      const medirOrden = () =>
        pagina.evaluate(() => {
          const rect = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return [Math.round(r.top), Math.round(r.bottom)];
          };
          const lista =
            document.querySelector(".pq-orden-menu__lista") ??
            document.querySelector(".pq-barra__lista");
          const marco = lista?.parentElement;
          const pie = document.querySelector(".pq-barra__pie");
          const cabeza =
            document.querySelector(".pq-orden-menu__cabeza") ??
            document.querySelector(".pq-barra__cabecera");
          const alternar = document.querySelector(".pq-barra__alternar");
          const rl = lista?.getBoundingClientRect();
          const rp = pie?.getBoundingClientRect();
          return {
            ventana: `${innerWidth}×${innerHeight}`,
            ordenando: !!document.querySelector(".pq-orden-menu"),
            plegada: !!document.querySelector(".pq-barra--plegada"),
            flechaDesactivada: alternar?.getAttribute("aria-disabled") ?? null,
            flechaEtiqueta: alternar?.getAttribute("aria-label") ?? null,
            globo: document.querySelector(".pq-barra-globo:not([hidden])")?.textContent ?? null,
            listo: !!document.querySelector(".pq-orden-menu__listo"),
            restaurar: !!document.querySelector(".pq-orden-menu__restaurar"),
            cabeza: rect(cabeza),
            lista: rect(lista),
            pie: rect(pie),
            // La lista nunca entra en la tarjeta del usuario.
            solapaPie: !!(rl && rp && rl.bottom > rp.top + 0.5),
            listaConScroll: lista ? lista.scrollHeight > lista.clientHeight + 1 : null,
            scrollTop: lista ? Math.round(lista.scrollTop) : null,
            sombraArriba: marco?.getAttribute("data-sombra-arriba") ?? null,
            sombraAbajo: marco?.getAttribute("data-sombra-abajo") ?? null,
            // La tarjeta del menú cabe en la ventana (la PÁGINA sí puede ser más larga).
            menuDesborda: (() => {
              const t = document.querySelector(".pq-barra__tarjeta")?.getBoundingClientRect();
              return t ? t.bottom > innerHeight + 1 || t.top < -1 : null;
            })(),
          };
        });
      const anotar = async (pantalla, extra = {}) =>
        hallazgos.push({ pantalla, ancho: ancho.nombre, ...(await medirOrden()), ...extra });
      const plegar = async (quiero) => {
        const ya = (await pagina.locator(".pq-barra--plegada").count()) > 0;
        if (ya !== quiero) {
          await pagina.locator(".pq-barra__alternar").click();
          await pagina.waitForTimeout(500);
        }
      };
      const enLista = (selector) =>
        pagina.evaluate((sel) => {
          const el = document.activeElement?.closest(sel);
          const l = document.querySelector(".pq-orden-menu__lista");
          if (!el || !l) return null;
          const a = el.getBoundingClientRect();
          const b = l.getBoundingClientRect();
          return a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
        }, selector);

      await pagina.goto(`${base}/admin/collections/equipos-nuevos`, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(1500);

      const vistas = ancho.movil
        ? [ancho.viewport]
        : [
            { width: 1440, height: 900 },
            { width: 1366, height: 768 },
            { width: 1280, height: 720 },
            { width: 720, height: 450 },
          ];
      for (const v of vistas) {
        const nombre = `${v.width}x${v.height}`;
        await pagina.setViewportSize(v);
        await pagina.waitForTimeout(600);
        const cajon = v.width < 1024;
        if (cajon) {
          await pagina
            .locator(".app-header__mobile-nav-toggler, .template-default__nav-toggler")
            .filter({ visible: true })
            .first()
            .click();
          await pagina.waitForTimeout(500);
        } else if (v.width >= 1280) {
          await plegar(true);
        }
        // Modo normal: todos los grupos que caben abiertos de uno en uno; el más largo.
        if (!cajon && v.width >= 1280) await plegar(false);
        await anotar(`normal-${nombre}`);
        await foto(`normal-${nombre}`);
        if (!cajon && v.width >= 1280) await plegar(true);

        // Entrar en «Ordenar» (plegada, desde su icono).
        await pagina.locator(".pq-nav-ordenar").click();
        await pagina.waitForTimeout(600);
        await anotar(`ordenando-${nombre}`);
        await foto(`ordenando-${nombre}`);
        if (!cajon) {
          await pagina.locator(".pq-barra__alternar").hover();
          await pagina.waitForTimeout(300);
          await anotar(`ordenando-flecha-${nombre}`);
          await pagina.locator(".pq-barra__alternar").click({ force: true });
          await pagina.waitForTimeout(400);
          await anotar(`ordenando-flecha-pulsada-${nombre}`);
          await pagina.keyboard.press("Control+KeyB");
          await pagina.waitForTimeout(400);
          await anotar(`ordenando-ctrl-b-${nombre}`);
          await pagina.mouse.move(v.width - 20, v.height / 2);
        }

        // Teclado: «Bajar» el primer grupo hasta el final; tiene que seguir a la vista.
        const grupos = await pagina.locator(".pq-orden-menu__fila--grupo").count();
        const bajar = pagina
          .locator(".pq-orden-menu__fila--grupo")
          .first()
          .locator("button")
          .nth(1);
        await bajar.focus();
        for (let i = 0; i < grupos - 1; i++) {
          await pagina.keyboard.press("Enter");
          await pagina.waitForTimeout(120);
        }
        await pagina.waitForTimeout(300);
        await anotar(`ordenando-teclado-${nombre}`, {
          movidoALaVista: await enLista(".pq-orden-menu__fila"),
        });
        await foto(`ordenando-teclado-${nombre}`);

        // Arrastre: una fila hasta el borde de abajo de la lista; se desplaza sola.
        await pagina.evaluate(() => {
          const l = document.querySelector(".pq-orden-menu__lista");
          if (l) l.scrollTop = 0;
        });
        await pagina.waitForTimeout(200);
        const antes = await pagina.evaluate(
          () => document.querySelector(".pq-orden-menu__lista")?.scrollTop ?? null,
        );
        const fila = pagina.locator(".pq-orden-menu__fila--grupo").first();
        const caja = await fila.boundingBox();
        const lista = await pagina.locator(".pq-orden-menu__lista").boundingBox();
        // Con ratón también en el cajón (720×450). En el móvil táctil el arrastre nativo no existe:
        // allí la vía son «Subir» y «Bajar» (medidas en `ordenando-teclado`).
        let autodesplazo = ancho.movil ? "no aplica: táctil, sin arrastre nativo" : null;
        if (caja && lista && !ancho.movil) {
          await pagina.mouse.move(caja.x + 20, caja.y + caja.height / 2);
          await pagina.mouse.down();
          await pagina.mouse.move(caja.x + 20, caja.y + caja.height / 2 + 12, { steps: 3 });
          for (let i = 0; i < 12; i++) {
            await pagina.mouse.move(caja.x + 22 + (i % 2), lista.y + lista.height - 8, {
              steps: 2,
            });
            await pagina.waitForTimeout(80);
          }
          const durante = await pagina.evaluate(
            () => document.querySelector(".pq-orden-menu__lista")?.scrollTop ?? null,
          );
          await pagina.keyboard.press("Escape");
          await pagina.mouse.up();
          autodesplazo = { antes, durante };
        }
        await pagina.waitForTimeout(300);
        await anotar(`ordenando-arrastre-${nombre}`, { autodesplazo });

        // «Restaurar orden» (deshace lo movido) y «Listo».
        await pagina.locator(".pq-orden-menu__restaurar").click();
        await pagina.waitForTimeout(400);
        await pagina.locator(".pq-orden-menu__listo").click();
        await pagina.waitForTimeout(600);
        await anotar(`listo-${nombre}`);
        if (cajon) {
          await pagina.keyboard.press("Escape");
          await pagina.waitForTimeout(400);
        }
      }
      // La cuenta queda desplegada.
      if (!ancho.movil) {
        await pagina.setViewportSize(ancho.viewport);
        await pagina.waitForTimeout(500);
        await plegar(false);
      }

      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    if (MODO === "barra") {
      const conContraste = ({ colores, ...resto }) => ({
        ...resto,
        contraste: Object.fromEntries(
          Object.entries(colores).map(([k, c]) => [k, c ? contraste(c.texto, c.fondo) : null]),
        ),
      });
      const medir = async () =>
        conContraste(
          await pagina.evaluate(() => {
            // Canales de color pintados en un lienzo; el contraste se calcula fuera, con
            // `contraste` (src/lib/qa/contraste.mjs), que tiene sus pruebas.
            const canales = (color) => {
              const c = document.createElement("canvas").getContext("2d");
              c.clearRect(0, 0, 1, 1);
              c.fillStyle = color;
              c.fillRect(0, 0, 1, 1);
              return [...c.getImageData(0, 0, 1, 1).data];
            };
            const par = (el) => {
              if (!el) return null;
              let fondo = null;
              for (let e = el; e && !fondo; e = e.parentElement) {
                const c = canales(getComputedStyle(e).backgroundColor);
                if (c[3] >= 250) fondo = c;
              }
              return { texto: canales(getComputedStyle(el).color), fondo };
            };
            const rect = (el) => {
              if (!el) return null;
              const r = el.getBoundingClientRect();
              return [
                Math.round(r.left),
                Math.round(r.top),
                Math.round(r.width),
                Math.round(r.height),
              ];
            };
            const nav = document.querySelector(".nav");
            const tarjeta = document.querySelector(".pq-barra__tarjeta");
            const boton = document.querySelector(".pq-barra__alternar");
            const activa = [...document.querySelectorAll('[data-activa="true"]')].find(
              (e) => e.offsetParent !== null,
            );
            const pildora = document.querySelector(".pq-barra__pildora");
            const globo = document.querySelector(".pq-barra-globo");
            const main = document.querySelector(".template-default__wrap");
            const buscar = document.getElementById("pq-barra-buscar");
            const menuUsuario = document.querySelector(".pq-usuario__menu");
            const foco = document.activeElement;
            const r = nav?.getBoundingClientRect();
            return {
              ventana: `${window.innerWidth}×${window.innerHeight}`,
              plegada: !!document.querySelector(".pq-barra--plegada"),
              flotante: !!document.querySelector(".pq-barra--flotante"),
              anchoMenu: r ? Math.round(r.width) : null,
              tarjeta: rect(tarjeta),
              menuVisible: r ? r.right > 0 && getComputedStyle(nav).visibility !== "hidden" : false,
              inert: nav?.hasAttribute("inert") ?? null,
              botonEtiqueta: boton?.getAttribute("aria-label"),
              botonExpanded: boton?.getAttribute("aria-expanded"),
              gruposAbiertos: [
                ...document.querySelectorAll('.nav-group__toggle[aria-expanded="true"]'),
              ].map((b) => b.dataset.grupo),
              secciones: [...document.querySelectorAll(".pq-barra__titulo-seccion")].map(
                (t) => t.textContent,
              ),
              itemsVisibles: [...document.querySelectorAll("[data-nav-foco]")].filter(
                (e) => e.offsetParent !== null,
              ).length,
              activa: activa?.textContent?.trim().slice(0, 40) ?? null,
              pildoraSobreActiva:
                activa && pildora
                  ? JSON.stringify(rect(activa)) === JSON.stringify(rect(pildora)) &&
                    getComputedStyle(pildora).opacity === "1"
                  : null,
              buscador: buscar ? buscar.value : null,
              globo: globo && !globo.hidden ? globo.textContent : null,
              menuUsuario: menuUsuario
                ? [...menuUsuario.querySelectorAll("[role=menuitem]")].map((o) => o.textContent)
                : null,
              usuarioExpanded: document
                .querySelector(".pq-usuario__boton")
                ?.getAttribute("aria-expanded"),
              tarjetaUsuario:
                document.querySelector(".pq-usuario__boton")?.textContent?.trim().slice(0, 60) ??
                null,
              fondoCajon: !!document.querySelector(".pq-barra-fondo--visible"),
              foco: foco
                ? `${foco.tagName.toLowerCase()}${foco.id ? "#" + foco.id : ""} ${(
                    foco.getAttribute("aria-label") ||
                    foco.textContent ||
                    ""
                  )
                    .trim()
                    .slice(0, 30)}`
                : null,
              focoEnMenu: !!(foco && nav?.contains(foco)),
              desbordeX: document.documentElement.scrollWidth - window.innerWidth,
              editorVisible: main ? Math.round(main.getBoundingClientRect().width) : null,
              colores: {
                titulo: par(document.querySelector(".nav-group__label")),
                entrada: par(document.querySelector(".nav__link .nav__link-label")),
                tituloSeccion: par(document.querySelector(".pq-barra__titulo-seccion")),
                rol: par(document.querySelector(".pq-usuario__rol")),
                buscador: par(document.getElementById("pq-barra-buscar")),
                activa: par(activa?.querySelector(".nav__link-label")),
              },
            };
          }),
        );
      const anotar = async (pantalla) =>
        hallazgos.push({ pantalla, ancho: ancho.nombre, ...(await medir()) });
      const foto = (nombre) =>
        pagina.screenshot({ path: path.join(salida, `${nombre}-${ancho.nombre}.png`) });
      const desplazamiento = (selector) =>
        pagina.evaluate((sel) => getComputedStyle(document.querySelector(sel)).transform, selector);
      const quitarFoco = () => pagina.evaluate(() => document.activeElement?.blur());
      await pagina.goto(`${base}/admin/collections/equipos-nuevos`, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(1500);

      if (!ancho.movil) {
        // Desplegada (si la cuenta la tenía plegada, se despliega primero).
        if (await pagina.locator(".pq-barra--plegada").count()) {
          await pagina.locator(".pq-barra__alternar").click();
          await pagina.waitForTimeout(500);
        }
        await pagina.mouse.move(900, 500);
        await foto("barra-desplegada");
        await anotar("barra-desplegada");

        // Acordeón: abrir otro grupo cierra el anterior.
        await pagina.locator('.nav-group__toggle[aria-expanded="false"]').first().click();
        await pagina.waitForTimeout(400);
        await anotar("barra-acordeon");

        // Desplazamiento al pasar el ratón (3 px, 200 ms).
        const enlace = pagina.locator(".nav-group__toggle").first();
        await enlace.hover();
        await pagina.waitForTimeout(300);
        hallazgos.push({
          pantalla: "barra-hover",
          ancho: ancho.nombre,
          transform: await desplazamiento(".nav-group__toggle:hover > .pq-nav__cuerpo"),
        });
        await pagina.mouse.move(900, 500);

        // Buscador: Ctrl+K, escribir, flechas y Esc.
        await quitarFoco();
        await pagina.keyboard.press("Control+KeyK");
        await pagina.waitForTimeout(200);
        await pagina.keyboard.type("marcas");
        await pagina.waitForTimeout(300);
        await foto("barra-buscador");
        await anotar("barra-buscador");
        await pagina.keyboard.press("ArrowDown");
        await pagina.keyboard.press("ArrowDown");
        await anotar("barra-buscador-flechas");
        await pagina.locator("#pq-barra-buscar").focus();
        await pagina.keyboard.press("Escape");
        await pagina.waitForTimeout(200);
        await anotar("barra-buscador-esc");

        // Navegar a otra sección: la píldora se desliza a la nueva activa.
        await pagina.locator('.nav-group__toggle[data-grupo="Blog"]').click();
        await pagina.waitForTimeout(300);
        await pagina.locator("#nav-articulos").click();
        await pagina.waitForURL(/articulos/);
        await pagina.waitForTimeout(900);
        await anotar("barra-pildora-tras-navegar");

        // Menú del usuario.
        await pagina.locator(".pq-usuario__boton").click();
        await pagina.waitForTimeout(250);
        await foto("barra-menu-usuario");
        await anotar("barra-menu-usuario");
        await pagina.keyboard.press("ArrowDown");
        await pagina.keyboard.press("Escape");
        await pagina.waitForTimeout(200);
        await anotar("barra-menu-usuario-esc");

        // Plegar con Ctrl+B.
        await quitarFoco();
        await pagina.keyboard.press("Control+KeyB");
        await pagina.waitForTimeout(500);
        await pagina.mouse.move(900, 500);
        await foto("barra-plegada");
        await anotar("barra-plegada");
        await pagina.locator(".pq-barra__grupo-icono").nth(1).hover();
        await pagina.waitForTimeout(300);
        await foto("barra-globo");
        await anotar("barra-globo");
        await pagina.keyboard.press("Escape");
        await pagina.mouse.move(900, 500);

        // Clic en el icono de un grupo: despliega con ese grupo abierto.
        const grupoIcono = pagina.locator(".pq-barra__grupo-icono").nth(2);
        const grupoPedido = await grupoIcono.getAttribute("data-grupo");
        await grupoIcono.click();
        await pagina.waitForTimeout(500);
        hallazgos.push({ pantalla: "barra-icono-de-grupo", ancho: ancho.nombre, grupoPedido });
        await anotar("barra-icono-de-grupo");

        // Plegada otra vez, y sigue plegada al recargar.
        await pagina.locator(".pq-barra__alternar").click();
        await pagina.waitForTimeout(500);
        await pagina.reload({ waitUntil: "networkidle" });
        await pagina.waitForTimeout(1200);
        await anotar("barra-plegada-recarga");

        // 1024: empieza plegada; desplegada va encima del contenido; Esc la pliega.
        await pagina.locator(".pq-barra__alternar").click();
        await pagina.waitForTimeout(500);
        await pagina.setViewportSize({ width: 1024, height: 768 });
        await pagina.reload({ waitUntil: "networkidle" });
        await pagina.waitForTimeout(1200);
        await pagina.mouse.move(900, 500);
        await pagina.screenshot({ path: path.join(salida, "barra-1024-plegada.png") });
        await anotar("barra-1024-inicio");
        await pagina.locator(".pq-barra__alternar").click();
        await pagina.waitForTimeout(500);
        await pagina.screenshot({ path: path.join(salida, "barra-1024-desplegada.png") });
        await anotar("barra-1024-desplegada");
        await pagina.keyboard.press("Escape");
        await pagina.waitForTimeout(400);
        await anotar("barra-1024-esc");

        for (const v of [
          { width: 1920, height: 1080 },
          { width: 2560, height: 1440 },
          { width: 720, height: 450 },
        ]) {
          await pagina.setViewportSize(v);
          await pagina.waitForTimeout(500);
          await pagina.screenshot({ path: path.join(salida, `barra-${v.width}x${v.height}.png`) });
          await anotar(`barra-${v.width}x${v.height}`);
        }
        await pagina.setViewportSize(ancho.viewport);
        await pagina.waitForTimeout(600);
        await anotar("barra-desplegada-final");
        await pagina.setViewportSize({ width: 768, height: 1024 });
        await pagina.waitForTimeout(600);
      }

      // Cajón (móvil, y 768 en la pasada de escritorio).
      const togglerCajon = pagina
        .locator(".app-header__mobile-nav-toggler, .template-default__nav-toggler")
        .filter({ visible: true })
        .first();
      await pagina.screenshot({ path: path.join(salida, `cajon-cerrado-${ancho.nombre}.png`) });
      await anotar("cajon-cerrado");
      await togglerCajon.click();
      await pagina.waitForTimeout(500);
      await foto("cajon-abierto");
      await anotar("cajon-abierto");
      // Trampa de foco: Tab desde el último elemento vuelve al primero, dentro del menú.
      await pagina.locator(".pq-usuario__boton").focus();
      await pagina.keyboard.press("Tab");
      await anotar("cajon-tab-desde-el-ultimo");
      // Diagnóstico del Esc: cada cambio de clase del menú durante 600 ms (¿se cierra y se reabre?).
      await pagina.evaluate(() => {
        const nav = document.querySelector(".nav");
        const t0 = performance.now();
        window.__pqClasesNav = [];
        const mo = new MutationObserver(() =>
          window.__pqClasesNav.push(
            `${Math.round(performance.now() - t0)}ms abierto=${nav.classList.contains("nav--nav-open")}`,
          ),
        );
        mo.observe(nav, { attributes: true, attributeFilter: ["class"] });
        setTimeout(() => mo.disconnect(), 600);
      });
      await pagina.keyboard.press("Escape");
      await pagina.waitForTimeout(700);
      await anotar("cajon-esc");
      hallazgos.push({
        pantalla: "cajon-esc-clases",
        ancho: ancho.nombre,
        cambios: await pagina.evaluate(() => window.__pqClasesNav),
      });
      // Si el Esc no lo cerró, se cierra con su botón para que el resto de pasos se midan.
      if (await pagina.locator(".nav.nav--nav-open").count()) {
        await pagina.locator(".pq-barra__alternar").click();
        await pagina.waitForTimeout(500);
      }
      await togglerCajon.click();
      await pagina.waitForTimeout(500);
      const vp = pagina.viewportSize();
      await pagina.mouse.click(vp.width - 10, vp.height / 2);
      await pagina.waitForTimeout(500);
      await anotar("cajon-toque-fondo");
      // Deslizar a la izquierda.
      await togglerCajon.click();
      await pagina.waitForTimeout(500);
      await pagina.evaluate(() => {
        const t = document.querySelector(".pq-barra");
        const toque = (x) => new Touch({ identifier: 1, target: t, clientX: x, clientY: 300 });
        t.dispatchEvent(
          new TouchEvent("touchstart", {
            bubbles: true,
            touches: [toque(260)],
            changedTouches: [toque(260)],
          }),
        );
        t.dispatchEvent(
          new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [toque(120)] }),
        );
      });
      await pagina.waitForTimeout(500);
      await anotar("cajon-deslizar");

      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `pestanas` (2026-11-19, #507): las fichas con pestañas (Contenido · Fotos · Buscadores y
     * redes · Avanzado), solo a 1440: un equipo usado (maquinaria) y una línea de lubricantes.
     * Pulsa cada pestaña, la captura y anota qué pestañas ve la cuenta (un editor no ve
     * «Avanzado») y si sale el aviso de foto pequeña. Solo lee: no guarda nada.
     */
    if (MODO === "pestanas") {
      if (ancho.movil) {
        await contexto.close();
        continue;
      }
      const FICHAS = [
        ["pestanas-equipo-usado", "equipos-usados"],
        ["pestanas-linea-lubricante", "categorias-lubricante"],
      ];
      for (const [nombre, coleccion] of FICHAS) {
        const primero = await pagina.evaluate(
          async (u) => (await (await fetch(u, { credentials: "include" })).json()).docs?.[0]?.id,
          `/api/${coleccion}/?limit=1&depth=0&select[nombre]=true`,
        );
        if (!primero) {
          decir(`· ${nombre}: la colección está vacía`);
          continue;
        }
        await pagina.goto(`${base}/admin/collections/${coleccion}/${primero}`, {
          waitUntil: "networkidle",
        });
        await pagina.waitForTimeout(1500);
        const botones = pagina.locator(".tabs-field__tab-button");
        const etiquetas = (await botones.allInnerTexts()).map((t) => t.trim());
        const vistas = [];
        for (let i = 0; i < etiquetas.length; i++) {
          await botones.nth(i).click();
          await pagina.waitForTimeout(1200);
          const aviso = await pagina
            .locator(".pq-aviso")
            .filter({ hasText: /pequeñ/ })
            .count();
          const fichero = `${nombre}-${i + 1}-${etiquetas[i]
            .normalize("NFD")
            .replace(/\p{Diacritic}/gu, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")}-${ancho.nombre}.png`;
          await pagina.screenshot({ path: path.join(salida, fichero), fullPage: true });
          vistas.push({ pestana: etiquetas[i], avisoFotoPequena: aviso > 0, fichero });
          decir(`✓ ${nombre} · ${etiquetas[i]}${aviso ? " (aviso de foto pequeña)" : ""}`);
        }
        hallazgos.push({ pantalla: nombre, ancho: ancho.nombre, pestanas: etiquetas, vistas });
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `menu-orden` (tanda 29 t4; puesto al día con el menú del #673): que el orden del menú
     * se GUARDA por usuario. Con el teclado, en el editor «Ordenar el menú»: baja el primer grupo
     * con su «Bajar» (Enter), comprueba el anuncio `aria-live`, pulsa «Listo», recarga y relee el
     * orden en el editor; después «Restaurar orden», «Listo», recarga y comprueba que vuelve al de
     * antes (dos recargas). El orden se lee en el propio editor, así no depende de que la barra
     * esté plegada. Las vistas, el scroll y el arrastre los mide `orden-menu`. Escribe solo la
     * preferencia de orden del editor, y la deja vacía.
     */
    if (MODO === "menu-orden") {
      const abrirEditor = async () => {
        if (ancho.movil || ancho.viewport.width < 1024) {
          await pagina
            .locator(".app-header__mobile-nav-toggler, .template-default__nav-toggler")
            .filter({ visible: true })
            .first()
            .click();
          await pagina.waitForTimeout(500);
        }
        await pagina.locator(".pq-nav-ordenar").click();
        await pagina.waitForSelector(".pq-orden-menu", { timeout: 10_000 });
        await pagina.waitForTimeout(400);
      };
      const ordenEnEditor = () =>
        pagina.evaluate(() =>
          [...document.querySelectorAll(".pq-orden-menu__fila--grupo .pq-orden-menu__nombre")].map(
            (n) => n.textContent.trim(),
          ),
        );
      const listoYRecargar = async () => {
        await pagina.getByRole("button", { name: "Listo" }).click();
        // El guardado va en orden y con `keepalive`, pero se le da margen antes de recargar.
        await pagina.waitForTimeout(1500);
        await pagina.reload({ waitUntil: "networkidle" });
        await abrirEditor();
        return ordenEnEditor();
      };
      await pagina.goto(`${base}/admin`, { waitUntil: "networkidle" });
      await abrirEditor();
      const focoTitulo = await pagina.evaluate(() => document.activeElement?.id);
      const antes = await ordenEnEditor();
      const primero = antes[0];
      // «Bajar» del GRUPO: un grupo y una entrada pueden llamarse igual («Portada»).
      await pagina
        .locator(".pq-orden-menu__fila--grupo")
        .filter({ has: pagina.locator(".pq-orden-menu__nombre", { hasText: primero }) })
        .first()
        .getByRole("button", { name: `Bajar ${primero}`, exact: true })
        .focus();
      await pagina.keyboard.press("Enter");
      await pagina.waitForTimeout(800);
      const anuncio = await pagina.locator(".pq-orden-menu [role=status]").textContent();
      const enEditor = await ordenEnEditor();
      await pagina.screenshot({ path: path.join(salida, `menu-orden-${ancho.nombre}.png`) });
      const trasRecargar = await listoYRecargar();
      await pagina.getByRole("button", { name: "Restaurar orden" }).click();
      await pagina.waitForTimeout(800);
      const anuncioRestaurar = await pagina.locator(".pq-orden-menu [role=status]").textContent();
      const final = await listoYRecargar();
      await pagina.reload({ waitUntil: "networkidle" });
      await abrirEditor();
      const finalOtraVez = await ordenEnEditor();
      await pagina.getByRole("button", { name: "Listo" }).click();
      const res = {
        antes,
        focoTitulo,
        anuncio,
        enEditor,
        trasRecargar,
        anuncioRestaurar,
        final,
        finalOtraVez,
      };
      decir(`  menu-orden: ${JSON.stringify(res)}`);
      const bien =
        enEditor[1] === primero &&
        trasRecargar[1] === primero &&
        /posición 2/.test(anuncio ?? "") &&
        JSON.stringify(final) === JSON.stringify(antes) &&
        JSON.stringify(finalOtraVez) === JSON.stringify(antes);
      decir(`${bien ? "✓" : "✗"} menu-orden (${ancho.nombre})`);
      hallazgos.push({ pantalla: "menu-orden", ancho: ancho.nombre, ...res, bien, errores });
      await contexto.close();
      continue;
    }

    /*
     * Modo `arrastrar` (2026-11-09, #441): la lista de «Categorías de maquinaria nueva» tal como
     * entra el editor (desde el menú, sin `?sort`), con su asa por fila. A 1440, ARRASTRA la
     * última fila al principio, comprueba por su efecto que el índice de tipos y «Por tipo de
     * máquina» del menú la ponen primera y la DEVUELVE a su sitio (y comprueba que todo queda
     * como estaba). A 390 solo captura. Escribe solo el orden, y lo deja como lo encontró.
     */
    if (MODO === "arrastrar") {
      const LISTA = "/admin/collections/categorias-maquinaria";
      const INDICE = "/maquinaria-pesada/maquinaria-pesada-nueva/tipos/";
      const filas = async () => {
        await pagina.goto(`${base}${LISTA}`, { waitUntil: "networkidle" });
        await pagina.waitForSelector("table tbody tr", { timeout: 30_000 });
        await pagina.waitForTimeout(1000);
        return pagina.evaluate(() =>
          [...document.querySelectorAll("table tbody tr")].map((tr) => ({
            nombre: tr.querySelector("a")?.textContent?.trim() ?? "",
            asa: !!tr.querySelector(".sort-row"),
            activa: !!tr.querySelector(".sort-row.active"),
          })),
        );
      };
      // El índice y el menú, leídos del HTML servido (sin pintar): el orden de los enlaces.
      const ordenPublico = async () => {
        // Por una pestaña del mismo contexto: la derivación solo va por sus rutas (`derivacion.mjs`).
        const lector = await contexto.newPage();
        await lector.goto(`${base}${INDICE}`, { waitUntil: "domcontentloaded" });
        const html = await lector.content();
        await lector.close();
        const enlaces = (trozo) =>
          [
            ...new Set(
              [
                ...trozo.matchAll(
                  /href="\/maquinaria-pesada\/maquinaria-pesada-nueva\/([a-z0-9-]+)\/"/g,
                ),
              ].map((m) => m[1]),
            ),
          ].filter((s) => !["tipos", "marcas", "pagina"].includes(s));
        const main = html.slice(html.indexOf("<main"));
        const menu = html.slice(html.indexOf("Por tipo de máquina"), html.indexOf("<main"));
        return { indice: enlaces(main), menu: enlaces(menu) };
      };
      const arrastrar = async (desde, hasta) => {
        const asas = pagina.locator("table tbody tr .sort-row");
        const a = await asas.nth(desde).boundingBox();
        const b = await asas.nth(hasta).boundingBox();
        if (!a || !b) fallar("No encuentro las asas de arrastre.");
        const respuesta = pagina.waitForResponse((r) => r.url().includes("/reorder"), {
          timeout: 30_000,
        });
        await pagina.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await pagina.mouse.down();
        const destinoY = hasta < desde ? b.y + 2 : b.y + b.height - 2;
        for (let i = 1; i <= 15; i++)
          await pagina.mouse.move(
            a.x + a.width / 2,
            a.y + a.height / 2 + ((destinoY - a.y - a.height / 2) * i) / 15,
          );
        await pagina.waitForTimeout(300);
        await pagina.mouse.up();
        const r = await respuesta.catch(() => null);
        return r ? r.status() : "sin petición";
      };
      const esperarPrimera = async (slug, deMenu = true) => {
        for (let i = 0; i < 18; i++) {
          const o = await ordenPublico();
          if (o.indice[0] === slug && (!deMenu || o.menu[0] === slug))
            return { ...o, segundos: i * 5 };
          await pagina.waitForTimeout(5000);
        }
        return { ...(await ordenPublico()), segundos: "más de 90" };
      };

      const antes = await filas();
      await pagina.screenshot({
        path: path.join(salida, `arrastrar-lista-${ancho.nombre}.png`),
        fullPage: true,
      });
      const ingles = await pagina.evaluate(
        (re) => (document.body.innerText.match(new RegExp(re.source, "g")) ?? []).slice(0, 10),
        { source: INGLES.source },
      );
      hallazgos.push({ pantalla: "arrastrar-lista", ancho: ancho.nombre, filas: antes, ingles });
      decir(
        `✓ lista (${ancho.nombre}): ${antes.length} filas, ${antes.filter((f) => f.asa).length} con asa, ${antes.filter((f) => f.activa).length} activas · ${antes.map((f) => f.nombre).join(" · ")}`,
      );
      if (!ancho.movil && antes.length >= 2) {
        const publicoAntes = await ordenPublico();
        decir(`  índice antes: ${publicoAntes.indice.join(" · ")}`);
        decir(`  menú antes:   ${publicoAntes.menu.join(" · ")}`);
        const ultima = antes.length - 1;
        const estado1 = await arrastrar(ultima, 0);
        const despues = await filas();
        await pagina.screenshot({
          path: path.join(salida, `arrastrar-movida-${ancho.nombre}.png`),
          fullPage: true,
        });
        decir(
          `  arrastrar «${antes[ultima].nombre}» al principio: reorder ${estado1} · lista ${despues.map((f) => f.nombre).join(" · ")}`,
        );
        const slugMovida = publicoAntes.indice[publicoAntes.indice.length - 1];
        const publicoMovido = await esperarPrimera(slugMovida);
        decir(`  índice tras ${publicoMovido.segundos} s: ${publicoMovido.indice.join(" · ")}`);
        decir(`  menú:         ${publicoMovido.menu.join(" · ")}`);
        // Devolverla: de la primera fila a la última.
        const estado2 = await arrastrar(0, despues.length - 1);
        const final = await filas();
        decir(`  devolverla: reorder ${estado2} · lista ${final.map((f) => f.nombre).join(" · ")}`);
        const publicoFinal = await esperarPrimera(publicoAntes.indice[0]);
        decir(`  índice tras ${publicoFinal.segundos} s: ${publicoFinal.indice.join(" · ")}`);
        decir(`  menú:         ${publicoFinal.menu.join(" · ")}`);
        const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
        decir(
          `  restaurado: lista ${igual(
            final.map((f) => f.nombre),
            antes.map((f) => f.nombre),
          )} · índice ${igual(publicoFinal.indice, publicoAntes.indice)} · menú ${igual(publicoFinal.menu, publicoAntes.menu)}`,
        );
        hallazgos.push({
          pantalla: "arrastrar",
          antes,
          despues,
          final,
          publicoAntes,
          publicoMovido,
          publicoFinal,
          estado1,
          estado2,
        });
      }
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Modo `avisos` (F4, decisiones-panel.md §22): abre cada pantalla donde sale
     * un aviso del panel y captura la página y cada aviso. No guarda nada: en
     * las vistas de crear solo se mira (y en el equipo usado se desmarca
     * «Disponible» SIN guardar). Las solicitudes se abren con un filtro que no
     * encuentra ninguna, así que no se carga ninguna fila con datos personales.
     */
    if (MODO === "avisos") {
      const primero = async (coleccion, filtro = "") => {
        await pagina.goto(`${base}/admin/collections/${coleccion}${filtro}`, {
          waitUntil: "networkidle",
        });
        const hrefs = await pagina
          .locator(`table a[href*="/admin/collections/${coleccion}/"]`)
          .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
        return hrefs.find((h) => h && !/\/create\/?$/.test(h)) ?? null;
      };
      const paginaNosotros = await primero("paginas", "?where[slug][equals]=nosotros");
      // La portada: el aviso de diapositiva sin imagen para móvil (§30).
      const paginaPortada = await primero("paginas", "?where[slug][equals]=inicio");
      const redireccion = await primero("redirects");
      const CASOS = [
        { nombre: "aviso-alt-flojos", ruta: "/admin/collections/media" },
        { nombre: "aviso-sin-fotos-equipo", ruta: "/admin/collections/equipos-nuevos/create" },
        { nombre: "aviso-sin-fotos-modelo", ruta: "/admin/collections/modelos-repuesto/create" },
        {
          nombre: "aviso-no-disponible",
          ruta: "/admin/collections/equipos-usados/create",
          antes: async () => {
            const casilla = pagina.locator("#field-disponible");
            if (await casilla.isChecked()) await casilla.uncheck({ force: true });
          },
        },
        { nombre: "aviso-autorizacion", ruta: "/admin/collections/testimonios/create" },
        { nombre: "aviso-buscadores", ruta: "/admin/globals/seo" },
        ...(redireccion ? [{ nombre: "aviso-redirecciones", ruta: redireccion }] : []),
        // Filtro imposible: la lista sale vacía y no se piden filas.
        { nombre: "aviso-solicitudes", ruta: "/admin/collections/solicitudes?where[id][equals]=0" },
        ...(paginaNosotros ? [{ nombre: "aviso-bloques", ruta: paginaNosotros }] : []),
        ...(paginaPortada
          ? [
              {
                nombre: "aviso-recorte-movil",
                ruta: paginaPortada,
                // Payload pinta cada diapositiva al acercarse (`RenderIfInViewport`):
                // se recorre la página antes de contar los avisos.
                antes: async () => {
                  const alto = await pagina.evaluate(() => document.documentElement.scrollHeight);
                  for (let y = 0; y <= alto; y += 600) {
                    await pagina.evaluate((v) => window.scrollTo(0, v), y);
                    await pagina.waitForTimeout(80);
                  }
                  await pagina.evaluate(() => window.scrollTo(0, 0));
                },
              },
            ]
          : []),
      ];
      for (const caso of CASOS) {
        await pagina.goto(`${base}${caso.ruta}`, { waitUntil: "networkidle" });
        await pagina.waitForTimeout(1500);
        if (caso.antes) {
          await caso.antes();
          await pagina.waitForTimeout(500);
        }
        const avisos = pagina.locator(".pq-aviso");
        const n = await avisos.count();
        await pagina.screenshot({
          path: path.join(salida, `${caso.nombre}-${ancho.nombre}.png`),
          fullPage: true,
        });
        for (let i = 0; i < n; i++) {
          await avisos
            .nth(i)
            .screenshot({ path: path.join(salida, `${caso.nombre}-${ancho.nombre}-${i + 1}.png`) })
            .catch(() => {});
        }
        const textos = await avisos.allInnerTexts();
        hallazgos.push({ pantalla: caso.nombre, ancho: ancho.nombre, avisos: n, textos });
        decir(`${n ? "✓" : "·"} ${caso.nombre} (${ancho.nombre}): ${n} aviso(s)`);
      }
      // Pasa por las páginas con cambios sin guardar: se cierra sin guardar.
      hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
      hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
      await contexto.close();
      continue;
    }

    /*
     * Payload 3.89 solo pinta un grupo de campos cuando llega a 1000 px de la
     * pantalla (`RenderIfInViewport`, `rootMargin: "1000px"`): una captura de
     * página completa SIN desplazarse deja vacío lo que quede más abajo (la
     * sección SEO de un equipo nuevo largo salía con su título y sin campos).
     * Se recorre la página hasta el final, hasta que deja de crecer, y se
     * vuelve arriba antes de capturar.
     */
    const pintarTodo = async () => {
      let alto = 0;
      for (let vuelta = 0; vuelta < 10; vuelta++) {
        const nuevo = await pagina.evaluate(() => document.documentElement.scrollHeight);
        if (nuevo === alto) break;
        alto = nuevo;
        for (let y = 0; y <= alto; y += 600) {
          await pagina.evaluate((v) => window.scrollTo(0, v), y);
          await pagina.waitForTimeout(80);
        }
        await pagina.waitForTimeout(500);
      }
      await pagina.evaluate(() => window.scrollTo(0, 0));
      await pagina.waitForTimeout(500);
    };

    const visitar = async (nombre, ruta, { formulario = false } = {}) => {
      await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(1500); // dejar asentar (CLAUDE.md §10.24)
      // Control: si los campos SEO ya estaban antes de recorrer la página.
      const seoSinRecorrer = formulario
        ? await pagina.evaluate(() => Boolean(document.querySelector("#field-seo__metaTitle")))
        : undefined;
      await pintarTodo();
      const fichero = path.join(salida, `${nombre}-${ancho.nombre}.png`);
      await pagina.screenshot({ path: fichero, fullPage: true });
      const texto = await pagina.locator("body").innerText();
      const ingles = [...new Set(texto.split(/\n+/).filter((l) => INGLES.test(l)))].slice(0, 15);
      /*
       * FICHAS CON PESTAÑAS (organización del panel, 2026-11-18): el bloque SEO vive en «Buscadores
       * y redes» y Payload no lo pinta hasta abrirla. Si la pestaña existe, se abre, se recorre y
       * se captura aparte (`<pantalla>-<ancho>-buscadores.png`) ANTES de buscar los campos.
       */
      let pestanaBuscadores = false;
      if (formulario) {
        const pestana = pagina.getByRole("button", { name: "Buscadores y redes", exact: true });
        if (await pestana.count()) {
          await pestana.first().click();
          await pagina.waitForTimeout(1000);
          await pintarTodo();
          await pagina.screenshot({
            path: path.join(salida, `${nombre}-${ancho.nombre}-buscadores.png`),
            fullPage: true,
          });
          pestanaBuscadores = true;
        }
      }
      // En un formulario, que la sección SEO llegó a pintarse con sus campos.
      const seo = formulario
        ? await pagina.evaluate(() => ({
            titulo: Boolean(document.querySelector("#field-seo__metaTitle")),
            descripcion: Boolean(document.querySelector("#field-seo__metaDescription")),
            vistaGoogle: document.querySelector(".pq-seo__google-titulo")?.textContent ?? null,
          }))
        : undefined;
      if (seo) {
        seo.sinRecorrer = seoSinRecorrer;
        seo.enPestana = pestanaBuscadores;
      }
      hallazgos.push({ pantalla: nombre, ancho: ancho.nombre, ingles, ...(seo ? { seo } : {}) });
      const marcaSeo = seo
        ? ` · SEO ${seo.titulo && seo.descripcion ? "con campos" : "SIN CAMPOS"}${pestanaBuscadores ? " (pestaña «Buscadores y redes»)" : ""}`
        : "";
      decir(`✓ ${nombre} (${ancho.nombre}) → ${path.basename(fichero)}${marcaSeo}`);
    };

    for (const p of PANTALLAS) await visitar(p.nombre, p.ruta);

    // La PORTADA PROPIA (F2): estructura y que de «solicitudes» no haya
    // ningún enlace a una solicitud concreta (solo contadores).
    await pagina.goto(`${base}/admin`, { waitUntil: "networkidle" });
    const portada = await pagina.evaluate(() => ({
      h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()),
      secciones: [...document.querySelectorAll(".pq-portada h2")].map((h) => h.textContent.trim()),
      tarjetas: [...document.querySelectorAll(".pq-portada__tarjeta h3")].map((h) =>
        h.textContent.trim(),
      ),
      avisos: [...document.querySelectorAll(".pq-portada .pq-aviso")].map((a) =>
        a.textContent.trim(),
      ),
      accesos: [...document.querySelectorAll(".pq-portada__acceso")].map((a) =>
        a.textContent.trim(),
      ),
      recientes: document.querySelectorAll(".pq-portada__reciente").length,
      // Una solicitud concreta es /collections/solicitudes/<id>; la lista (con o sin barra y
      // filtros) y «crear» no cuentan. Desde el #515 (decisiones-panel.md §35) la portada las
      // enlaza A PROPÓSITO en el bloque «Mensajes» (las 5 nuevas más recientes): se separan las
      // de ese bloque de las de cualquier otro sitio.
      ...(() => {
        const concretas = [
          ...document.querySelectorAll('a[href*="/collections/solicitudes"]'),
        ].filter((a) =>
          /\/collections\/solicitudes\/(?!create(?:[/?#]|$))[^/?#]+/.test(
            a.getAttribute("href") ?? "",
          ),
        );
        const enMensajes = (a) =>
          Boolean(a.closest('section[aria-labelledby="pq-portada-mensajes"]'));
        return {
          mensajesEnlazados: concretas.filter(enMensajes).length,
          enlacesASolicitudes: concretas
            .filter((a) => !enMensajes(a))
            .map((a) => a.getAttribute("href") ?? ""),
        };
      })(),
    }));
    hallazgos.push({ pantalla: "portada-estructura", ancho: ancho.nombre, ...portada });
    if (portada.enlacesASolicitudes.length) {
      fallar(
        "La portada enlaza a solicitudes concretas fuera de «Mensajes»: ahí solo debe haber contadores.",
      );
    }
    if (portada.mensajesEnlazados > 5) {
      fallar(
        `«Mensajes» de la portada enlaza ${portada.mensajesEnlazados} solicitudes: el tope es 5.`,
      );
    }

    // El MENÚ LATERAL desplegado (F1 del rediseño): se abre con su botón y se
    // captura la ventana visible, que es donde vive el menú.
    // En escritorio el botón está junto a las migas; en móvil, en la cabecera.
    const toggler = pagina
      .locator(ancho.movil ? ".app-header__mobile-nav-toggler" : ".template-default__nav-toggler")
      .first();
    if (!(await pagina.locator(".nav--nav-open").count())) await toggler.click().catch(() => {});
    await pagina.waitForTimeout(1500);
    const ficheroMenu = path.join(salida, `menu-${ancho.nombre}.png`);
    await pagina.screenshot({ path: ficheroMenu });
    const menu = await pagina.evaluate(() => {
      const caja = (e) => {
        if (!e) return null;
        const r = e.getBoundingClientRect();
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) };
      };
      const scroll = document.querySelector(".nav__scroll");
      const controles = document.querySelector(".nav__controls");
      return {
        abierto: Boolean(document.querySelector(".nav--nav-open")),
        grupos: [...document.querySelectorAll(".nav-group")].map((g) => ({
          grupo: g.querySelector(".nav-group__label")?.textContent?.trim(),
          id: g.id,
          entradas: [...g.querySelectorAll("a")].map((a) => a.textContent.trim()),
          icono: Boolean(g.querySelector(".nav-group__label svg")),
        })),
        // ¿Se puede llegar a la última entrada? El pie («Salir») va fijo abajo.
        scroll: scroll && { alto: scroll.clientHeight, contenido: scroll.scrollHeight },
        controles: controles && {
          ...caja(controles),
          fondo: getComputedStyle(controles).backgroundColor,
          position: getComputedStyle(controles).position,
        },
      };
    });
    // Desplaza el menú hasta el final y captura: la última entrada no puede
    // quedar debajo del pie.
    await pagina.evaluate(() => {
      const s = document.querySelector(".nav__scroll");
      if (s) s.scrollTop = s.scrollHeight;
    });
    await pagina.waitForTimeout(500);
    menu.final = await pagina.evaluate(() => {
      const enlaces = [...document.querySelectorAll(".nav-group a")];
      const ultimo = enlaces[enlaces.length - 1];
      const pie = document.querySelector(".nav__controls");
      const u = ultimo?.getBoundingClientRect();
      const p = pie?.getBoundingClientRect();
      return {
        ultimo: ultimo?.textContent.trim(),
        ultimoBottom: u && Math.round(u.bottom),
        pieTop: p && Math.round(p.top),
        anchoPie: p && Math.round(p.width),
        anchoMenu: Math.round(
          document.querySelector(".nav__scroll")?.getBoundingClientRect().width ?? 0,
        ),
      };
    });
    await pagina.screenshot({ path: path.join(salida, `menu-final-${ancho.nombre}.png`) });
    hallazgos.push({ pantalla: "menu", ancho: ancho.nombre, menu });
    decir(`✓ menú (${ancho.nombre}) → ${path.basename(ficheroMenu)}`);

    const fichas = {};
    for (const f of FORMULARIOS) {
      await pagina.goto(`${base}/admin/collections/${f.coleccion}${f.filtro ?? ""}`, {
        waitUntil: "networkidle",
      });
      // Un enlace de FILA de la tabla: el primero de la página es el de «Crear».
      const enlaces = await pagina
        .locator(`table a[href*="/admin/collections/${f.coleccion}/"]`)
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      const enlace = enlaces.find((h) => h && !/\/create\/?$/.test(h));
      if (enlace) {
        fichas[f.coleccion] = new URL(enlace, base).pathname;
        await visitar(f.nombre, fichas[f.coleccion], { formulario: true });
      } else decir(`· sin registros en ${f.coleccion}: no hay formulario (${ancho.nombre})`);
    }

    /*
     * Modo `ficha` (opcional: `npm run panel:revision -- <preview> ficha`):
     * la ficha técnica de un equipo nuevo con más de 4 «Destacar» y la vista
     * de subir un PDF. Marca la 5.ª fila y pulsa «Guardar»: la validación lo
     * RECHAZA, así que no se escribe nada; después lo comprueba leyendo el
     * equipo por la API (§10.15). Nunca guarda con 4 o menos.
     */
    if (MODO === "ficha" && fichas["equipos-nuevos"]) {
      const ruta = fichas["equipos-nuevos"];
      const id = ruta.split("/").filter(Boolean).pop();
      // Desde la página: así pasa por el interceptor que añade el token del preview.
      const leer = async () =>
        pagina.evaluate(
          async (u) => (await fetch(u, { credentials: "include" })).json(),
          `/api/equipos-nuevos/${id}?depth=0`,
        );
      const antes = (await leer()).fichaTecnica ?? [];
      const marcadasAntes = antes.filter((f) => f.destacar).length;
      await pagina.goto(`${base}${ruta}`, { waitUntil: "networkidle" });
      await pagina.waitForTimeout(1500);
      const casillas = pagina.locator(
        'input[type="checkbox"][id^="field-fichaTecnica__"][id$="__destacar"]',
      );
      const total = await casillas.count();
      let marcadas = 0;
      for (let i = 0; i < total; i++) if (await casillas.nth(i).isChecked()) marcadas++;
      for (let i = 0; i < total && marcadas <= 4; i++) {
        if (!(await casillas.nth(i).isChecked())) {
          await casillas.nth(i).check({ force: true });
          marcadas++;
        }
      }
      if (marcadas <= 4) {
        decir(
          `· ficha: el equipo tiene ${total} filas; hacen falta 5 para ver el aviso (${ancho.nombre})`,
        );
      } else {
        await pagina.locator("#action-save").click();
        await pagina.waitForTimeout(2500);
        const avisos = await pagina.locator(".payload-toast-container").allInnerTexts();
        // Junto a cada casilla: el tooltip de error de Payload y la casilla en error.
        const junto = await pagina.evaluate(() => ({
          casillasEnError: document.querySelectorAll(".checkbox.error, .field-type.checkbox.error")
            .length,
          tooltips: [...document.querySelectorAll(".field-error")].map((e) => ({
            texto: e.textContent.trim(),
            visible:
              e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== "hidden",
          })),
        }));
        const fichero = path.join(salida, `ficha-aviso-mas-de-4-${ancho.nombre}.png`);
        await pagina.screenshot({ path: fichero, fullPage: true });
        const despues = (await leer()).fichaTecnica ?? [];
        const marcadasDespues = despues.filter((f) => f.destacar).length;
        hallazgos.push({
          pantalla: "ficha-aviso-mas-de-4",
          ancho: ancho.nombre,
          avisos: [...new Set(avisos.map((a) => a.trim()).filter(Boolean))],
          junto,
          destacadasAntes: marcadasAntes,
          destacadasDespues: marcadasDespues,
        });
        decir(
          `✓ ficha: aviso con ${marcadas} marcadas → ${path.basename(fichero)} · en la base ${marcadasAntes} antes y ${marcadasDespues} después (${ancho.nombre})`,
        );
        if (marcadasDespues !== marcadasAntes)
          fallar("La ficha técnica SE GUARDÓ con más de 4: revisar a mano.");
      }
      // Página nueva: la anterior tiene cambios sin guardar y no se navega desde ella.
      await pagina.close();
      pagina = await contexto.newPage();
      pagina.on("console", (m) => m.type() === "error" && errores.push(m.text().slice(0, 200)));
      await visitar("documentos-crear", "/admin/collections/documentos/create");
    }

    hallazgos.push({ pantalla: "consola", ancho: ancho.nombre, errores });
    hallazgos.push({ pantalla: "peticiones-fallidas", ancho: ancho.nombre, fallidas });
    await contexto.close();
  }
} catch (error) {
  // Un error (una espera que vence, un elemento que no está) ya no pierde la pasada: queda
  // anotado como hallazgo, se escribe el fichero con lo comprobado hasta aquí y se sale con 1.
  const corte = hallazgoDeCorte(error);
  hallazgos.push(corte);
  console.error(`✗ La pasada se cortó: ${corte.detalle}`);
  process.exitCode = 1;
} finally {
  await navegador.close();
}

fs.writeFileSync(path.join(salida, "hallazgos.json"), JSON.stringify(hallazgos, null, 2));
decir(`\nCapturas y hallazgos en ${salida}`);
for (const h of hallazgos) {
  if (h.ingles?.length)
    decir(`· posible inglés en ${h.pantalla} (${h.ancho}): ${h.ingles.join(" | ")}`);
  if (h.errores?.length) decir(`· errores de consola (${h.ancho}): ${h.errores.length}`);
  if (h.fallidas?.length) decir(`· peticiones fallidas (${h.ancho}): ${h.fallidas.length}`);
}
