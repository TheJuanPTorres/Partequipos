/**
 * WIDGETS INTERACTIVOS CON JAVASCRIPT AISLADO (tanda 28, tarea 2).
 *
 * Una página (en modo Código o en modo Bloques) puede tener una lista de «widgets»: nombre, HTML,
 * CSS, JS y alto inicial. Se colocan con `<pt-widget nombre="…">` en el HTML de la página o con el
 * bloque «Widget». El JavaScript de la PÁGINA se sigue quitando al guardar (`limpiarHtml.ts`) y la
 * CSP del sitio no se relaja: el JavaScript de un widget solo corre DENTRO de su iframe.
 *
 * EL AISLAMIENTO, en tres capas que no dependen unas de otras:
 *
 * 1. `<iframe sandbox="allow-scripts">` SIN `allow-same-origin`: el documento del widget tiene un
 *    ORIGEN OPACO. No lee `document.cookie` del sitio, no llama a `/api` con la sesión (sus
 *    peticiones salen sin cookies del sitio), no toca el DOM de la página que lo contiene. Sin
 *    `allow-top-navigation*`, `allow-popups`, `allow-forms` ni `allow-modals`: no navega la ventana
 *    principal, no abre ventanas, no envía formularios ni saca diálogos.
 * 2. La ruta del widget responde con SU PROPIA CSP (`politicaWidget`), con `sandbox allow-scripts`
 *    también en la cabecera: aunque alguien abra la dirección del widget suelta, fuera del iframe,
 *    el documento sigue aislado. `default-src 'none'`, solo scripts y estilos en línea, imágenes y
 *    vídeos solo de nuestro almacén, `connect-src 'none'`: nada de terceros ni de nuestra API.
 * 3. Lo único que sale del widget es un mensaje con su ALTO (`postMessage`). La página lo acepta
 *    solo si viene de ESE iframe (`event.source`), con origen opaco (`"null"`), con la forma exacta
 *    y con un número acotado (`altoDeMensaje`).
 *
 * Funciones puras: la ruta (`src/app/widget/…`), el componente (`WidgetAislado`) y las pruebas de
 * aislamiento (`aislado.test.ts` y, en un navegador real, `scripts/qa/widgets-aislamiento.ts`)
 * usan estas mismas.
 */

/** El atributo `sandbox` del iframe. Exactamente este: ni una palabra más. */
export const SANDBOX_WIDGET = "allow-scripts";

/** Tipo del único mensaje que la página acepta de un widget. */
export const MENSAJE_ALTO = "pt-widget-alto";

/** Alto de un widget, en px CSS. Fuera de este margen, se acota. */
export const ALTO_MINIMO = 40;
export const ALTO_MAXIMO = 4000;
export const ALTO_INICIAL_POR_DEFECTO = 320;

/** Topes de lo que se guarda (como los del modo Código). */
export const MAXIMO_HTML_WIDGET = 50_000;
export const MAXIMO_CSS_WIDGET = 30_000;
export const MAXIMO_JS_WIDGET = 50_000;
export const MAXIMO_WIDGETS_POR_PAGINA = 10;

/** Nombre de un widget: minúsculas, números y guiones, empieza por letra o número; máx. 40. */
export const PATRON_NOMBRE_WIDGET = /^[a-z0-9][a-z0-9-]{0,39}$/;

export function nombreWidgetValido(nombre: unknown): nombre is string {
  return typeof nombre === "string" && PATRON_NOMBRE_WIDGET.test(nombre);
}

/** Ruta pública del documento del widget. La página va por su dirección, nunca por su id. */
export function rutaWidget(slugPagina: string, nombre: string): string {
  const segmentos = slugPagina.split("/").map(encodeURIComponent).join("/");
  return `/widget/${segmentos}/${encodeURIComponent(nombre)}/`;
}

/** Acota un alto a [ALTO_MINIMO, ALTO_MAXIMO], redondeado. Lo que no es un número finito, null. */
export function acotarAlto(valor: unknown): number | null {
  if (typeof valor !== "number" || !Number.isFinite(valor)) return null;
  return Math.min(ALTO_MAXIMO, Math.max(ALTO_MINIMO, Math.round(valor)));
}

/**
 * El alto que trae un mensaje de un widget, o `null` si el mensaje no vale. Exige:
 * - origen opaco (`"null"`): un widget con sandbox sin `allow-same-origin` siempre lo es; un
 *   mensaje con el origen del sitio o de un tercero NO viene de un widget;
 * - que lo envíe la ventana de ESE iframe (`esDeSuIframe`, lo comprueba quien llama);
 * - la forma exacta `{ tipo: "pt-widget-alto", alto: <número> }`, sin más claves.
 */
export function altoDeMensaje(evento: {
  origin: string;
  data: unknown;
  esDeSuIframe: boolean;
}): number | null {
  if (!evento.esDeSuIframe || evento.origin !== "null") return null;
  const d = evento.data;
  if (typeof d !== "object" || d === null || Array.isArray(d)) return null;
  const claves = Object.keys(d).sort();
  if (claves.length !== 2 || claves[0] !== "alto" || claves[1] !== "tipo") return null;
  const { tipo, alto } = d as { tipo: unknown; alto: unknown };
  if (tipo !== MENSAJE_ALTO) return null;
  return acotarAlto(alto);
}

/** Origen público del almacén de Blob (`https://<id>.public.blob.vercel-storage.com`), o null. */
export function origenAlmacen(idAlmacen: string | null): string | null {
  return idAlmacen && /^[a-z0-9]+$/.test(idAlmacen)
    ? `https://${idAlmacen}.public.blob.vercel-storage.com`
    : null;
}

/**
 * La CSP del documento de un widget (cabecera `Content-Security-Policy` de su ruta). Sin almacén
 * conocido, ni imágenes ni vídeos. Sin `font-src`: las fuentes del sitio NO cargan en el origen
 * aislado y el widget usa las del sistema (ver `ESTILO_BASE`).
 */
export function politicaWidget(origenDelAlmacen: string | null): string {
  const medios = origenDelAlmacen ?? "'none'";
  return [
    "sandbox allow-scripts",
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    `img-src ${medios}`,
    `media-src ${medios}`,
    "connect-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'self'",
  ].join("; ");
}

/** Cabeceras de la respuesta del widget. */
export function cabecerasWidget(origenDelAlmacen: string | null): Record<string, string> {
  return {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": politicaWidget(origenDelAlmacen),
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "public, max-age=0, must-revalidate",
  };
}

/**
 * Colores y tipografía del sitio dentro del widget. Los colores son los de `@theme` de
 * `globals.css` (lo vigila `aislado.test.ts`). La letra es la del SISTEMA: Inter se sirve desde
 * nuestro origen y el documento aislado no puede cargarla (`default-src 'none'`, sin `font-src`).
 */
export const ESTILO_BASE = `:root{
--color-marca:#e5242d;--color-marca-tenue:#e5242d17;--color-marca-texto:#d41f27;--color-texto:#100f0f;
--color-texto-suave:#56545a;--color-texto-fuerte:#2e2e2e;--color-fondo:#ffffff;
--color-fondo-seccion:#f0f0f0;--boton-radio:50px;--espacio-interno:16px;
--fuente:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
color-scheme:light}
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;background:transparent}
body{font-family:var(--fuente);font-size:16px;line-height:1.5;color:var(--color-texto)}
img,video{max-width:100%;height:auto}`;

/**
 * El script que informa del alto a la página. Va ANTES del JavaScript del editor y en su propio
 * `<script>`: si el del editor falla, el alto se sigue informando. `targetOrigin` es el origen del
 * sitio: el mensaje no llega a ninguna otra ventana.
 */
export function scriptAlto(origenSitio: string): string {
  const destino = JSON.stringify(origenSitio);
  const tipo = JSON.stringify(MENSAJE_ALTO);
  return `(function(){var u=-1;function a(){var h=Math.ceil(document.documentElement.getBoundingClientRect().height);if(h!==u){u=h;parent.postMessage({tipo:${tipo},alto:h},${destino});}}
if(typeof ResizeObserver==="function"){new ResizeObserver(a).observe(document.documentElement);}
window.addEventListener("load",a);a();})();`;
}

/** Que un texto no pueda cerrar el `<script>` o el `<style>` en el que va. */
export function escaparDentroDe(etiqueta: "script" | "style", texto: string): string {
  return texto.replace(new RegExp(`</(${etiqueta})`, "gi"), "<\\/$1").replace(/<!--/g, "<\\!--");
}

export type DatosWidget = {
  nombre: string;
  titulo: string;
  html: string;
  css: string;
  js: string;
};

/**
 * El documento HTML completo del widget. El HTML del editor va TAL CUAL (puede llevar sus propios
 * `<script>` en línea: está aislado); lo externo lo bloquea la CSP. El CSS y el JS no pueden
 * cerrar su etiqueta.
 */
export function documentoWidget(w: DatosWidget, origenSitio: string): string {
  const titulo = w.titulo.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${titulo}</title>
<style>${ESTILO_BASE}</style>
<style>${escaparDentroDe("style", w.css)}</style>
</head>
<body>
${w.html}
<script>${scriptAlto(origenSitio)}</script>
<script>${escaparDentroDe("script", w.js)}</script>
</body>
</html>`;
}
