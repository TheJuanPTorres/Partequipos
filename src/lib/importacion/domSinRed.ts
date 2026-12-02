// happy-dom NO es dependencia directa: llega con `@lexical/headless`, que es dependencia de
// `@payloadcms/richtext-lexical` (el conversor de HTML de Payload necesita un DOM).
import { Window } from "happy-dom";

/**
 * EL DOM DE LOS IMPORTADORES, SIN RED Y SIN EJECUTAR NADA.
 *
 * Los importadores de WordPress convierten HTML a texto enriquecido con el conversor de Payload,
 * que pide un constructor con la forma de `JSDOM`. Con los valores por defecto de `happy-dom`, al
 * analizar un `<iframe>` o un `<link rel="stylesheet">` la máquina que importa PIDE esa dirección
 * (GHSA-c8p4-j97h-3vg8), y un `<script>` podría llegar a ejecutarse si alguien activara la
 * ejecución de JavaScript (GHSA-834v-8h66-3h79). El HTML es del WordPress del cliente, no de un
 * desconocido, pero no hay ningún motivo para que un importador salga a la red o ejecute código.
 *
 * Aquí se apaga TODO de forma explícita, para no depender de los valores por defecto de la
 * versión que traiga Payload. Lo comprueba `domSinRed.test.ts` con un servidor local.
 */
export const AJUSTES_SIN_RED = {
  // Ni ejecutar JavaScript ni descargar scripts.
  disableJavaScriptEvaluation: true,
  enableJavaScriptEvaluation: false,
  disableJavaScriptFileLoading: true,
  // Ni hojas de estilo ni páginas de iframes.
  disableCSSFileLoading: true,
  disableIframePageLoading: true,
  // Sin estilos calculados: el conversor solo mira el árbol.
  disableComputedStyleRendering: true,
  // Que un recurso «no cargado» no se trate como error.
  handleDisabledFileLoadingAsSuccess: true,
  navigation: {
    disableMainFrameNavigation: true,
    disableChildFrameNavigation: true,
    disableChildPageNavigation: true,
  },
} as const;

/** Una ventana de happy-dom con esos ajustes, para quien necesite recorrer el HTML a mano. */
export function ventanaSinRed(): Window {
  return new Window({ settings: AJUSTES_SIN_RED });
}

/** Con la forma que el conversor de Payload espera de `JSDOM`: `new X(html).window.document`. */
export class DomSinRed {
  window: { document: Document };
  constructor(html: string) {
    const w = ventanaSinRed();
    w.document.write(`<!doctype html><html><body>${html}</body></html>`);
    this.window = w as unknown as { document: Document };
  }
}
