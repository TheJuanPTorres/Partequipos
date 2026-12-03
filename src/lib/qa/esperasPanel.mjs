/**
 * Esperas de `panel:revision` que no cortan la pasada.
 *
 * El script navegaba con `waitUntil: "networkidle"`. Una pantalla del panel que no deja de pedir
 * cosas (un editor que sondea, una subida) no llega nunca a «red en reposo»: la navegación vencía
 * por tiempo, lanzaba un error y se perdía la pasada entera.
 *
 * Con estas funciones, «networkidle» pasa a ser: esperar al evento `load` (obligatorio) y, después,
 * a la red en reposo SOLO hasta `ESPERA_RED_MS`; si no llega, se sigue.
 */

export const ESPERA_RED_MS = 10_000;

/**
 * Cambia en una página de Playwright `goto`, `waitForLoadState` y `waitForNavigation` para que
 * «networkidle» no pueda vencer. Las demás esperas quedan como estaban. Devuelve la misma página.
 * @template T
 * @param {T} pagina
 * @returns {T}
 */
export function sinCortePorRed(pagina) {
  const ir = pagina.goto.bind(pagina);
  const estado = pagina.waitForLoadState.bind(pagina);
  const navegacion = pagina.waitForNavigation?.bind(pagina);
  const reposo = () => estado("networkidle", { timeout: ESPERA_RED_MS }).catch(() => {});

  pagina.goto = async (url, opciones = {}) => {
    if (opciones.waitUntil !== "networkidle") return ir(url, opciones);
    const respuesta = await ir(url, { ...opciones, waitUntil: "load" });
    await reposo();
    return respuesta;
  };
  pagina.waitForLoadState = (cual, opciones) =>
    cual === "networkidle" ? reposo() : estado(cual, opciones);
  if (navegacion) {
    pagina.waitForNavigation = async (opciones = {}) => {
      if (opciones.waitUntil !== "networkidle") return navegacion(opciones);
      const respuesta = await navegacion({ ...opciones, waitUntil: "load" });
      await reposo();
      return respuesta;
    };
  }
  return pagina;
}

/**
 * Hace que todos los contextos de un navegador de Playwright den páginas con `sinCortePorRed`.
 * @param {{ newContext: (opciones?: object) => Promise<any> }} navegador
 */
export function navegadorSinCortePorRed(navegador) {
  const nuevoContexto = navegador.newContext.bind(navegador);
  navegador.newContext = async (opciones) => {
    const contexto = await nuevoContexto(opciones);
    const nuevaPagina = contexto.newPage.bind(contexto);
    contexto.newPage = async () => sinCortePorRed(await nuevaPagina());
    return contexto;
  };
  return navegador;
}

/**
 * Un error que corta la pasada, como hallazgo: así el fichero de hallazgos se escribe igual, con
 * lo comprobado hasta ese punto y con el motivo del corte.
 * @param {unknown} error
 */
export function hallazgoDeCorte(error) {
  const texto = error instanceof Error ? error.message : String(error);
  return {
    pantalla: "pasada-cortada",
    ok: false,
    // Solo la primera línea y sin query: el resto puede llevar una dirección con parámetros.
    detalle: texto
      .split("\n")[0]
      .replace(/\?[^\s"']*/g, "")
      .slice(0, 300),
  };
}
