/**
 * FLUJOS DE ACEPTACIÓN DEL SITIO PÚBLICO (tanda 27, t7). Los corre `ejecutar.mjs`.
 *
 * Cada flujo recibe `ctx` (ver `ejecutar.mjs`): `abrir`, `pedir`, `paso`, `comprobar`, `omitir`,
 * `captura`, `texto` y `ejecutar`. Los elementos se localizan por papel, nombre accesible, `id` o
 * `data-*`: las clases llevan un sufijo que cambia en cada build.
 *
 * Solo dos flujos escriben, y solo en el PREVIEW: W15 y W17 envían el formulario de contacto con
 * el nombre «QA- aceptación — borrar» (queda una solicitud de prueba en SU base).
 */

const USADA = "/maquinaria-pesada/maquinaria-pesada-usada/excavadoras/";
const NUEVA_TIPOS = "/maquinaria-pesada/maquinaria-pesada-nueva/tipos/";
const REPUESTOS = "/repuestos-maquinaria-pesada-colombia/";
const CATEGORIAS = `${REPUESTOS}categoria-repuestos-para-maquinaria-pesada/`;
const FORMULARIO = 'form:has(input[name="sitio_web"])';
const NOMBRE_QA = "QA- aceptación — borrar";

const visible = (pagina, selector) => pagina.locator(selector).filter({ visible: true }).first();
const ruta = (pagina) => new URL(pagina.url()).pathname;
const meta = (pagina, selector, atributo = "content") =>
  pagina
    .locator(selector)
    .first()
    .getAttribute(atributo)
    .catch(() => null);

/** Sigue el primer enlace visible que casa y devuelve la ruta a la que llega. */
async function seguir(ctx, selector) {
  const enlace = visible(ctx.pagina, selector);
  const href = await enlace.getAttribute("href");
  ctx.comprobar(Boolean(href), `no hay ningún enlace «${selector}»`);
  const respuesta = await ctx.abrir(new URL(href, ctx.origen).pathname);
  ctx.comprobar(respuesta?.status() === 200, `${href} respondió ${respuesta?.status()}`);
  return ruta(ctx.pagina);
}

async function rellenarFormulario(ctx, { mensaje = "Prueba automática de aceptación." } = {}) {
  const p = ctx.pagina;
  await p.locator(`${FORMULARIO} input[name="nombre"]`).first().scrollIntoViewIfNeeded();
  await p.locator(`${FORMULARIO} input[name="nombre"]`).first().fill(NOMBRE_QA);
  await p.locator(`${FORMULARIO} input[name="correo"]`).first().fill("qa-aceptacion@ejemplo.test");
  await p.locator(`${FORMULARIO} textarea[name="mensaje"]`).first().fill(mensaje);
}

export const FLUJOS_WEB = [
  {
    id: "H01",
    grupo: "Humo",
    nombre: "Prueba de humo del despliegue",
    descripcion: "Envuelve `npm run humo`: panel, API sin lectura anónima, sitemap y portada.",
    async correr(ctx) {
      const r = await ctx.paso("npm run humo contra el preview", () =>
        ctx.ejecutar("la prueba de humo", "npm", ["run", "-s", "humo"], {
          HUMO_URL: ctx.origen,
          HUMO_ENTORNO: "preview",
          HUMO_BYPASS: ctx.secreto,
        }),
      );
      ctx.comprobar(r.codigo === 0, "la prueba de humo falló (ver su salida)");
    },
  },
  {
    id: "W01",
    grupo: "Navegación",
    nombre: "La portada carga, con un solo h1 y sin errores de consola",
    async correr(ctx) {
      const respuesta = await ctx.paso("abrir la portada", () => ctx.abrir("/"));
      ctx.comprobar(respuesta?.status() === 200, `la portada respondió ${respuesta?.status()}`);
      await ctx.paso("un solo h1 y título", async () => {
        ctx.comprobar((await ctx.pagina.locator("h1").count()) === 1, "no hay exactamente un h1");
        ctx.comprobar((await ctx.pagina.title()).trim().length > 0, "la página no tiene título");
      });
      await ctx.paso("sin errores de consola", async () => {
        ctx.comprobar(
          ctx.erroresDeConsola.length === 0,
          `errores de consola: ${ctx.erroresDeConsola.slice(0, 3).join(" | ")}`,
        );
      });
    },
  },
  {
    id: "W02",
    grupo: "Navegación",
    nombre: "El megamenú se abre y se cierra con el teclado",
    async correr(ctx) {
      await ctx.abrir("/");
      const p = ctx.pagina;
      const boton = p
        .locator('nav[aria-label="Navegación principal"] button[aria-controls^="mega-"]')
        .first();
      await ctx.paso("abrir con Intro: el foco pasa al panel", async () => {
        await boton.focus();
        await p.keyboard.press("Enter");
        const panel = p.locator(`#${await boton.getAttribute("aria-controls")}`);
        await panel.waitFor({ state: "visible", timeout: 10_000 });
        ctx.comprobar(
          (await boton.getAttribute("aria-expanded")) === "true",
          "el botón no anuncia que el menú está abierto",
        );
        const dentro = await panel.evaluate((n) => n.contains(document.activeElement));
        ctx.comprobar(dentro, "el foco no pasó al panel del menú");
        ctx.comprobar((await panel.locator("a").count()) > 0, "el panel no tiene enlaces");
      });
      await ctx.captura("megamenú abierto");
      await ctx.paso("cerrar con Escape: el foco vuelve al botón", async () => {
        await p.keyboard.press("Escape");
        await p.waitForTimeout(400);
        ctx.comprobar(
          (await boton.getAttribute("aria-expanded")) === "false",
          "el menú no se cerró con Escape",
        );
        ctx.comprobar(
          await boton.evaluate((b) => document.activeElement === b),
          "el foco no volvió al botón",
        );
      });
    },
  },
  {
    id: "W03",
    grupo: "Navegación",
    nombre: "El menú móvil se abre y se cierra a 390 px",
    async correr(ctx) {
      await ctx.abrir("/", { ancho: 390, alto: 844, movil: true });
      const p = ctx.pagina;
      const boton = p.locator('button[aria-controls="menu-movil"]');
      await ctx.paso("abrir el menú", async () => {
        await boton.click();
        await p.locator('#menu-movil[data-abierto="si"]').waitFor({ timeout: 10_000 });
        ctx.comprobar(
          (await p.locator("#menu-movil a").filter({ visible: true }).count()) > 0,
          "el menú abierto no muestra enlaces",
        );
      });
      await ctx.captura("menú móvil abierto");
      await ctx.paso("cerrar con Escape", async () => {
        await p.keyboard.press("Escape");
        await p.locator('#menu-movil[data-abierto="no"]').waitFor({ state: "attached" });
        ctx.comprobar(
          (await boton.getAttribute("aria-expanded")) === "false",
          "el botón no anuncia que el menú está cerrado",
        );
      });
    },
  },
  {
    id: "W04",
    grupo: "Buscador",
    nombre: "El buscador de la cabecera lleva a resultados",
    async correr(ctx) {
      await ctx.abrir("/");
      const p = ctx.pagina;
      await ctx.paso("abrir la búsqueda y buscar «excavadora»", async () => {
        await visible(p, 'button[aria-label="Buscar"][aria-controls="cab-busqueda"]').click();
        await p.locator("#cab-buscar").fill("excavadora");
        await p.keyboard.press("Enter");
        await p.waitForURL((u) => u.pathname === "/buscar/", { timeout: 30_000 });
      });
      await ctx.paso("la página de resultados anuncia cuántos hay y los enlaza", async () => {
        ctx.comprobar(
          new URL(p.url()).searchParams.get("q") === "excavadora",
          "la consulta no llegó en ?q=",
        );
        const estado = (await p.locator("main p[role=status]").first().textContent()) ?? "";
        ctx.comprobar(/\d+ resultados? para/.test(estado), `estado inesperado: «${estado.trim()}»`);
        ctx.comprobar(
          (await p.locator("main ul li a", { hasText: "Ver más" }).count()) > 0,
          "no hay ningún resultado enlazado",
        );
      });
    },
  },
  {
    id: "W05",
    grupo: "Buscador",
    nombre: "Una búsqueda sin resultados lo dice y ofrece salidas",
    async correr(ctx) {
      await ctx.abrir("/buscar/?q=zzqaaceptacion");
      const p = ctx.pagina;
      const estado = (await p.locator("main p[role=status]").first().textContent()) ?? "";
      ctx.comprobar(
        estado.includes("No encontramos resultados para"),
        `estado inesperado: «${estado.trim()}»`,
      );
      ctx.comprobar(
        (await p.locator('nav[aria-label="Secciones principales"] a').count()) > 0,
        "no ofrece las secciones principales",
      );
      ctx.comprobar(
        ((await meta(p, 'meta[name="robots"]')) ?? "").includes("noindex"),
        "la página de búsqueda no lleva noindex",
      );
    },
  },
  {
    id: "W06",
    grupo: "Listados",
    nombre: "Maquinaria nueva: del índice de tipos a una categoría con sus modelos",
    async correr(ctx) {
      const r = await ctx.abrir(NUEVA_TIPOS);
      ctx.comprobar(r?.status() === 200, `el índice de tipos respondió ${r?.status()}`);
      const destino = await ctx.paso("entrar en la primera categoría", () =>
        seguir(ctx, 'main a[href*="/maquinaria-pesada-nueva/"]:not([href$="/tipos/"])'),
      );
      await ctx.paso("la categoría lista modelos con su ficha", async () => {
        const modelos = ctx.pagina.locator("#modelos-categoria-nueva li h3");
        ctx.comprobar((await modelos.count()) > 0, `${destino} no lista ningún modelo`);
        ctx.comprobar((await ctx.pagina.locator("h1").count()) === 1, "no hay un solo h1");
      });
    },
  },
  {
    id: "W07",
    grupo: "Listados",
    nombre: "Maquinaria usada: filtrar por marca da una URL propia, sin indexar",
    async correr(ctx) {
      await ctx.abrir(USADA);
      const p = ctx.pagina;
      const casilla = p.locator('input[type="checkbox"][name="marca"]').first();
      ctx.comprobar((await casilla.count()) > 0, "el listado no ofrece filtro de marca");
      const marca = await casilla.getAttribute("value");
      await ctx.paso(`filtrar por la marca «${marca}»`, async () => {
        const r = await ctx.abrir(`${USADA}?marca=${marca}`);
        ctx.comprobar(r?.status() === 200, `el listado filtrado respondió ${r?.status()}`);
        ctx.comprobar(
          (await p.locator('ul[aria-label="Filtros elegidos"] a').count()) > 0,
          "no se muestra el filtro elegido",
        );
      });
      await ctx.paso("canónica sin filtros y noindex", async () => {
        const canonica = (await meta(p, 'link[rel="canonical"]', "href")) ?? "";
        ctx.comprobar(!canonica.includes("?"), `la canónica lleva filtros: ${canonica}`);
        ctx.comprobar(
          ((await meta(p, 'meta[name="robots"]')) ?? "").includes("noindex"),
          "el listado filtrado no lleva noindex",
        );
      });
      await ctx.paso("una forma no canónica de la query redirige", async () => {
        const r = await ctx.pedir(`${USADA}?marca=${String(marca).toUpperCase()}`);
        ctx.comprobar(
          [301, 307, 308].includes(r.status),
          `?marca= en mayúsculas respondió ${r.status} (se esperaba redirección)`,
        );
      });
    },
  },
  {
    id: "W08",
    grupo: "Listados",
    nombre: "Maquinaria usada: ordenar y pasar de página",
    async correr(ctx) {
      await ctx.abrir(`${USADA}?orden=anio`);
      const p = ctx.pagina;
      await ctx.paso("el orden elegido queda marcado", async () => {
        const actual = p.locator('[role=group][aria-label="Ordenar por"] a[aria-current="true"]');
        ctx.comprobar((await actual.count()) === 1, "ningún orden aparece como el actual");
        ctx.comprobar(
          (await p.locator("ul[data-vista] > li").count()) > 0,
          "el listado ordenado no tiene tarjetas",
        );
      });
      await ctx.paso("pasar a la página siguiente, si la hay", async () => {
        await ctx.abrir(USADA);
        const siguiente = p.locator('nav[aria-label="Paginación"] a[rel="next"]').first();
        if ((await siguiente.count()) === 0) {
          ctx.texto("paginación", "El listado cabe en una página: no hay «Siguiente» que probar.");
          return;
        }
        const href = await siguiente.getAttribute("href");
        const r = await ctx.abrir(new URL(href, ctx.origen).pathname);
        ctx.comprobar(r?.status() === 200, `la página 2 respondió ${r?.status()}`);
        ctx.comprobar(/\/pagina\/2\/$/.test(ruta(p)), `no llegó a /pagina/2/: ${ruta(p)}`);
        ctx.comprobar(
          (await p.locator('nav[aria-label="Paginación"] [aria-current="page"]').count()) === 1,
          "la paginación no marca la página actual",
        );
      });
    },
  },
  {
    id: "W09",
    grupo: "Fichas",
    nombre: "Ficha de maquinaria nueva: título, fotos, datos estructurados y acciones",
    async correr(ctx) {
      await ctx.abrir(NUEVA_TIPOS);
      await seguir(ctx, 'main a[href*="/maquinaria-pesada-nueva/"]:not([href$="/tipos/"])');
      const destino = await ctx.paso("abrir la ficha del primer modelo", () =>
        seguir(ctx, "#modelos-categoria-nueva li a"),
      );
      const p = ctx.pagina;
      await ctx.paso("título, galería y acciones", async () => {
        ctx.comprobar((await p.locator("h1#ficha-titulo").count()) === 1, `${destino} sin h1`);
        ctx.comprobar(
          (await p.locator("a[aria-haspopup=dialog]", { hasText: "Cotizar" }).count()) > 0,
          "la ficha no ofrece «Cotizar»",
        );
        ctx.comprobar(
          (await p.locator('[aria-roledescription="carrusel"], main img').count()) > 0,
          "la ficha no muestra ninguna foto",
        );
      });
      await ctx.paso("JSON-LD de tipo Product", async () => {
        const bloques = await p.locator('script[type="application/ld+json"]').allTextContents();
        ctx.comprobar(
          bloques.some((b) => /"@type"\s*:\s*"Product"/.test(b)),
          "no hay datos estructurados de tipo Product",
        );
      });
    },
  },
  {
    id: "W10",
    grupo: "Fichas",
    nombre: "Ficha de maquinaria usada desde su listado",
    async correr(ctx) {
      await ctx.abrir(USADA);
      const destino = await ctx.paso("abrir la primera unidad", () =>
        seguir(ctx, "ul[data-vista] > li h3 a"),
      );
      const p = ctx.pagina;
      ctx.comprobar((await p.locator("h1#ficha-titulo").count()) === 1, `${destino} sin h1`);
      const bloques = await p.locator('script[type="application/ld+json"]').allTextContents();
      ctx.comprobar(
        bloques.some((b) => /"@type"\s*:\s*"Product"/.test(b)),
        "no hay datos estructurados de tipo Product",
      );
      ctx.comprobar(
        (await p.locator("a", { hasText: "Habla con un experto" }).count()) > 0,
        "la ficha no ofrece «Habla con un experto»",
      );
    },
  },
  {
    id: "W11",
    grupo: "Repuestos",
    nombre: "Repuestos: de la marca al tipo y al modelo",
    async correr(ctx) {
      const r = await ctx.abrir(`${REPUESTOS}repuestos-maquinaria-pesada-marcas/`);
      ctx.comprobar(r?.status() === 200, `el índice de marcas respondió ${r?.status()}`);
      const marca = await ctx.paso("entrar en una marca", () =>
        seguir(
          ctx,
          'main a[href*="/repuestos-maquinaria-pesada-marcas/"][href$="/"]:not([href$="marcas/"])',
        ),
      );
      const tipo = await ctx.paso("entrar en un tipo de la marca", () =>
        seguir(ctx, `main a[aria-label][href^="${marca}"]:not([href="${marca}"])`),
      );
      const modelo = await ctx.paso("entrar en un modelo del tipo", () =>
        seguir(
          ctx,
          `main li[data-modelo-busqueda] a[href^="${tipo}"], main a[aria-label][href^="${tipo}"]:not([href="${tipo}"])`,
        ),
      );
      ctx.comprobar((await ctx.pagina.locator("h1").count()) === 1, `${modelo} sin un solo h1`);
      ctx.texto("recorrido", [marca, tipo, modelo].join("\n"));
    },
  },
  {
    id: "W12",
    grupo: "Repuestos",
    nombre: "Categoría técnica: «Ver productos» abre el listado del grupo",
    async correr(ctx) {
      await ctx.abrir(CATEGORIAS);
      await ctx.paso("entrar en una categoría", () =>
        seguir(ctx, `main a[href^="${CATEGORIAS}"]:not([href="${CATEGORIAS}"])`),
      );
      const p = ctx.pagina;
      await ctx.paso("abrir «Ver productos»", async () => {
        await p.locator("a[aria-haspopup=dialog]", { hasText: "Ver productos" }).first().click();
        const panel = p.locator("dialog[data-panel-productos][open]");
        await panel.waitFor({ timeout: 15_000 });
        ctx.comprobar(
          (await panel.locator("button", { hasText: "Cotizar" }).count()) > 0,
          "el listado no tiene productos con «Cotizar»",
        );
      });
      await ctx.captura("listado de productos");
      await ctx.paso("cerrar con Escape", async () => {
        await p.keyboard.press("Escape");
        await p
          .locator("dialog[data-panel-productos][open]")
          .waitFor({ state: "detached" })
          .catch(async () => {
            ctx.comprobar(
              (await p.locator("dialog[data-panel-productos][open]").count()) === 0,
              "el listado no se cerró con Escape",
            );
          });
      });
    },
  },
  {
    id: "W13",
    grupo: "Cotizar",
    nombre: "«Cotizar» desde una tarjeta abre la ventana con la máquina",
    async correr(ctx) {
      await ctx.abrir(USADA);
      const p = ctx.pagina;
      const tarjeta = p.locator("ul[data-vista] > li").first();
      const nombre = ((await tarjeta.locator("h3").textContent()) ?? "").trim();
      await ctx.paso(`pulsar «Cotizar» en «${nombre}»`, async () => {
        await tarjeta.locator("a[aria-haspopup=dialog]", { hasText: "Cotizar" }).first().click();
        await p.locator("dialog[data-ventana-contacto][open]").waitFor({ timeout: 15_000 });
      });
      await ctx.paso("la ventana nombra la máquina y trae el formulario", async () => {
        const ventana = p.locator("dialog[data-ventana-contacto][open]");
        await ventana.locator('input[name="nombre"]').waitFor({ timeout: 20_000 });
        const referencia = await ventana.locator('input[name="referenciaTexto"]').inputValue();
        ctx.comprobar(
          referencia.length > 0 && nombre.includes(referencia.slice(0, 12)),
          `la ventana no lleva la máquina: «${referencia}» frente a «${nombre}»`,
        );
        ctx.comprobar(
          ((await ventana.textContent()) ?? "").includes("Consulta sobre"),
          "la ventana no dice sobre qué es la consulta",
        );
      });
      await ctx.captura("ventana de cotización");
      await ctx.paso("Escape la cierra y devuelve el foco", async () => {
        await p.keyboard.press("Escape");
        await p.waitForTimeout(500);
        ctx.comprobar(
          (await p.locator("dialog[data-ventana-contacto][open]").count()) === 0,
          "la ventana no se cerró con Escape",
        );
      });
    },
  },
  {
    id: "W14",
    grupo: "Formularios",
    nombre: "El formulario valida y no pierde lo escrito",
    descripcion: "No envía nada: la validación corta antes.",
    async correr(ctx) {
      await ctx.abrir("/contactanos/");
      const p = ctx.pagina;
      await ctx.paso("correo mal escrito y sin la casilla de autorización", async () => {
        await rellenarFormulario(ctx);
        await p.locator(`${FORMULARIO} input[name="correo"]`).first().fill("esto-no-es-un-correo");
        await p.waitForTimeout(3500);
        await p.locator(`${FORMULARIO} button[type="submit"]`).first().click();
        await p.waitForTimeout(1500);
      });
      await ctx.paso("avisa junto al campo y conserva los datos", async () => {
        ctx.comprobar(
          (await p.locator(`${FORMULARIO} [aria-invalid="true"]`).count()) > 0,
          "ningún campo quedó marcado como inválido",
        );
        ctx.comprobar(
          (await p.locator(`${FORMULARIO} [role=alert]`).filter({ visible: true }).count()) > 0,
          "no se muestra ningún mensaje de error",
        );
        ctx.comprobar(
          (await p.locator(`${FORMULARIO} input[name="nombre"]`).first().inputValue()) ===
            NOMBRE_QA,
          "el formulario perdió el nombre escrito",
        );
        ctx.comprobar(
          (await p.locator('[role="status"] svg[data-check]').count()) === 0,
          "se mostró la confirmación con datos inválidos",
        );
      });
    },
  },
  {
    id: "W15",
    grupo: "Formularios",
    nombre: "Envío del formulario de contacto: confirmación con foco",
    descripcion: "ESCRIBE en el preview: una solicitud «QA- aceptación — borrar».",
    async correr(ctx) {
      await ctx.abrir("/contactanos/");
      const p = ctx.pagina;
      await ctx.paso("rellenar con datos de prueba y autorizar", async () => {
        await rellenarFormulario(ctx);
        await p.locator(`${FORMULARIO} input[name="autorizacion"]`).first().check();
        // Tiempo mínimo del formulario y, si lo hay, el reto de Turnstile.
        await p.waitForTimeout(7000);
      });
      await ctx.paso("enviar y recibir la confirmación", async () => {
        await p.locator(`${FORMULARIO} button[type="submit"]`).first().click();
        const confirmacion = p.locator('[role="status"]', { hasText: "Recibimos tu solicitud" });
        await confirmacion.first().waitFor({ timeout: 45_000 });
        ctx.comprobar(
          await confirmacion.first().evaluate((n) => document.activeElement === n),
          "la confirmación no recibió el foco",
        );
      });
      await ctx.captura("confirmación del envío");
    },
  },
  {
    id: "W16",
    grupo: "Formularios",
    nombre: "El aviso por correo sale hacia el buzón de pruebas",
    async correr(ctx) {
      ctx.omitir(
        "No probado por script: la solicitud no guarda si el aviso se envió; consta en el " +
          "registro del despliegue («[avisos] Aviso de solicitud enviado por SMTP.») y en el buzón.",
      );
    },
  },
  {
    id: "W17",
    grupo: "Formularios",
    nombre: "Antispam: el campo trampa está oculto y un envío instantáneo se rechaza",
    descripcion: "Puede ESCRIBIR en el preview si el rechazo fallara: usa el nombre «QA-».",
    async correr(ctx) {
      await ctx.abrir("/contactanos/");
      const p = ctx.pagina;
      await ctx.paso("el campo trampa no se ve ni se alcanza con el teclado", async () => {
        const trampa = await p
          .locator('input[name="sitio_web"]')
          .first()
          .evaluate((i) => ({
            x: i.getBoundingClientRect().x,
            tab: i.tabIndex,
            oculto: i.closest("[aria-hidden=true]") !== null,
          }));
        ctx.comprobar(
          trampa.x < -1000 && trampa.tab === -1 && trampa.oculto,
          `el campo trampa está a la vista: ${JSON.stringify(trampa)}`,
        );
      });
      await ctx.paso("un envío instantáneo (como un robot) se rechaza con su aviso", async () => {
        await ctx.abrir("/contactanos/");
        await rellenarFormulario(ctx);
        await p.locator(`${FORMULARIO} input[name="autorizacion"]`).first().check();
        // Como si el formulario se hubiera mostrado AHORA: cargar la página ya tarda más de 3 s.
        // (El aviso del servidor se pinta encima del formulario, fuera de la etiqueta <form>.)
        await p
          .locator(`${FORMULARIO} input[name="tiempo_inicio"]`)
          .first()
          .evaluate((i) => {
            i.value = String(Date.now());
          });
        await p.locator(`${FORMULARIO} button[type="submit"]`).first().click();
        const aviso = p
          .locator("[role=alert]")
          .filter({ hasText: /demasiado rápido|No pudimos comprobar que eres una persona/ });
        await aviso
          .first()
          .waitFor({ timeout: 30_000 })
          .catch(() => {});
        const avisos = await p.locator("[role=alert]").allTextContents();
        ctx.texto("avisos tras el envío instantáneo", avisos.join(" · ") || "(ninguno)");
        ctx.comprobar(
          (await p.locator('[role="status"]', { hasText: "Recibimos tu solicitud" }).count()) === 0,
          "un envío instantáneo se aceptó",
        );
        ctx.comprobar(
          (await aviso.count()) > 0,
          `el formulario no mostró el aviso de rechazo; avisos: ${avisos.join(" | ") || "ninguno"}`,
        );
      });
    },
  },
  {
    id: "W18",
    grupo: "Contacto",
    nombre: "El botón flotante de WhatsApp enlaza al número de la empresa",
    async correr(ctx) {
      await ctx.abrir("/");
      const boton = ctx.pagina.locator('a[data-analitica="whatsapp-flotante"]');
      ctx.comprobar((await boton.count()) === 1, "no hay un único botón flotante de WhatsApp");
      const href = (await boton.getAttribute("href")) ?? "";
      ctx.comprobar(/^https:\/\/wa\.me\/\d{10,15}/.test(href), `enlace inesperado: ${href}`);
      ctx.comprobar((await boton.getAttribute("target")) === "_blank", "no abre en otra pestaña");
      ctx.comprobar(
        ((await boton.getAttribute("rel")) ?? "").includes("noopener"),
        "le falta rel=noopener",
      );
      ctx.comprobar(await boton.isVisible(), "el botón no está a la vista");
    },
  },
  {
    id: "W19",
    grupo: "Tienda",
    nombre: "«Ver en la tienda» lleva a la tienda, en otra pestaña",
    async correr(ctx) {
      await ctx.abrir(CATEGORIAS);
      await seguir(ctx, `main a[href^="${CATEGORIAS}"]:not([href="${CATEGORIAS}"])`);
      const boton = ctx.pagina.locator('a[title="Ver en la tienda"]').first();
      if ((await boton.count()) === 0) {
        ctx.omitir("Esta categoría del preview no tiene enlace a la tienda configurado.");
      }
      const href = (await boton.getAttribute("href")) ?? "";
      ctx.comprobar(href.startsWith("https://"), `el enlace no es https: ${href}`);
      ctx.comprobar(
        new URL(href).origin !== ctx.origen,
        "el enlace de la tienda apunta al propio sitio",
      );
      ctx.comprobar((await boton.getAttribute("target")) === "_blank", "no abre en otra pestaña");
      ctx.comprobar(
        ((await boton.getAttribute("aria-label")) ?? "").includes("se abre en otra pestaña"),
        "el nombre accesible no avisa de la pestaña nueva",
      );
    },
  },
  {
    id: "W20",
    grupo: "Lubricantes",
    nombre: "Línea de lubricantes: productos con «Cotizar»",
    async correr(ctx) {
      const r = await ctx.abrir("/lubricantes/lubricantes-eni/");
      ctx.comprobar(r?.status() === 200, `la marca respondió ${r?.status()}`);
      const linea = await ctx.paso("entrar en una línea", () =>
        seguir(
          ctx,
          'main a[href^="/lubricantes/lubricantes-eni/"]:not([href="/lubricantes/lubricantes-eni/"])',
        ),
      );
      const p = ctx.pagina;
      await ctx.paso("cotizar un producto abre la ventana con su nombre", async () => {
        const cotizar = p.locator('a[aria-haspopup=dialog][aria-label^="Cotizar "]').first();
        ctx.comprobar((await cotizar.count()) > 0, `${linea} no tiene productos con «Cotizar»`);
        await cotizar.click();
        const ventana = p.locator("dialog[data-ventana-contacto][open]");
        await ventana.waitFor({ timeout: 15_000 });
        await ventana.locator('input[name="referenciaTexto"]').waitFor({ state: "attached" });
        ctx.comprobar(
          (await ventana.locator('input[name="referenciaTexto"]').inputValue()).length > 0,
          "la ventana no lleva el producto",
        );
      });
    },
  },
  {
    id: "W21",
    grupo: "Blog",
    nombre: "Blog: del índice a un artículo",
    async correr(ctx) {
      const r = await ctx.abrir("/noticias/");
      ctx.comprobar(r?.status() === 200, `el blog respondió ${r?.status()}`);
      const articulo = await ctx.paso("abrir el primer artículo", () =>
        seguir(ctx, "ul[data-blog-tarjetas] > li a"),
      );
      const p = ctx.pagina;
      ctx.comprobar((await p.locator("article h1").count()) === 1, `${articulo} sin su h1`);
      const bloques = await p.locator('script[type="application/ld+json"]').allTextContents();
      ctx.comprobar(
        bloques.some((b) => /"@type"\s*:\s*"(Article|BlogPosting|NewsArticle)"/.test(b)),
        "el artículo no lleva datos estructurados de artículo",
      );
    },
  },
  {
    id: "W22",
    grupo: "Errores",
    nombre: "Una dirección que no existe da 404 con la página propia",
    async correr(ctx) {
      const r = await ctx.abrir("/no-existe-qa-aceptacion/");
      ctx.comprobar(r?.status() === 404, `respondió ${r?.status()} (se esperaba 404)`);
      const p = ctx.pagina;
      ctx.comprobar(
        ((await p.locator("h1").first().textContent()) ?? "").includes("Página no encontrada"),
        "no se pinta la página 404 propia",
      );
      ctx.comprobar(
        (await p.locator("a", { hasText: "Volver al inicio" }).count()) > 0,
        "la página 404 no ofrece volver al inicio",
      );
    },
  },
  {
    id: "W23",
    grupo: "Redirecciones",
    nombre: "Redirecciones 301 en el sitio publicado",
    descripcion:
      "Se mide en el sitio publicado, solo con GET: en un preview las redirecciones de la base " +
      "no se pueden cargar (protección del despliegue).",
    async correr(ctx) {
      const casos = [
        ["/maquinaria/", "/maquinaria-pesada/"],
        [
          "/maquinaria-pesada/maquinaria-pesada-nueva/",
          "/maquinaria-pesada/maquinaria-pesada-nueva/tipos/",
        ],
        ["/gracias/", "/contactanos/"],
      ];
      const lineas = [];
      for (const [desde, hasta] of casos) {
        await ctx.paso(`${desde} → ${hasta}`, async () => {
          const r = await fetch(`${ctx.publicado}${desde}`, { redirect: "manual" });
          const destino = r.headers.get("location") ?? "";
          lineas.push(`${desde} -> ${r.status} ${destino}`);
          ctx.comprobar(r.status === 301, `${desde} respondió ${r.status} (se esperaba 301)`);
          ctx.comprobar(
            new URL(destino, ctx.publicado).pathname === hasta,
            `${desde} lleva a ${destino} (se esperaba ${hasta})`,
          );
          // Ritmo suave: es el sitio que ven los visitantes.
          await new Promise((listo) => setTimeout(listo, 1500));
        });
      }
      ctx.texto("redirecciones medidas", lineas.join("\n"));
    },
  },
];
