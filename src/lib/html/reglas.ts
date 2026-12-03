import { ALMACEN_PREVIEW, ALMACEN_PRODUCCION } from "../blob/almacen";

/**
 * REGLAS DEL HTML Y EL CSS PROPIOS de una página (tanda 27, tarea 4; dirección, aprobado por JP).
 *
 * Es una LISTA BLANCA: lo que no está aquí se quita. La usan el limpiador del HTML
 * (`limpiarHtml.ts`), el del CSS (`limpiarCss.ts`) y el que pinta el árbol (`arbol.ts`). La
 * reutilizará el componente HTML del editor visual (Puck, fase 4).
 */

/** Etiquetas de estructura, texto, enlaces, imágenes y tablas que se conservan. */
export const ETIQUETAS_PERMITIDAS = [
  // estructura y texto
  "div",
  "section",
  "article",
  "header",
  "footer",
  "main",
  "aside",
  "nav",
  "span",
  "p",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",
  "strong",
  "em",
  "b",
  "i",
  "small",
  "br",
  "hr",
  "blockquote",
  "details",
  "summary",
  // enlaces e imágenes
  "a",
  "img",
  "figure",
  "figcaption",
  "picture",
  "source",
  // tablas
  "table",
  "caption",
  "colgroup",
  "col",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
] as const;

/** Las etiquetas especiales que la web sustituye por sus componentes (`especiales.ts`). */
export const ETIQUETAS_ESPECIALES = [
  "pt-formulario",
  "pt-youtube",
  "pt-boton-whatsapp",
  "pt-widget",
] as const;
export type EtiquetaEspecial = (typeof ETIQUETAS_ESPECIALES)[number];

/** Atributos que puede llevar cualquier etiqueta permitida (`aria-*` aparte). */
export const ATRIBUTOS_GLOBALES = ["class", "id", "title", "role", "style"] as const;

/** Atributos propios de algunas etiquetas. */
export const ATRIBUTOS_POR_ETIQUETA: Record<string, readonly string[]> = {
  a: ["href", "rel"],
  img: ["src", "srcset", "sizes", "alt", "width", "height", "loading"],
  source: ["srcset", "sizes", "media", "type", "width", "height"],
  ol: ["start", "reversed"],
  td: ["colspan", "rowspan", "headers"],
  th: ["colspan", "rowspan", "headers", "scope"],
  col: ["span"],
  colgroup: ["span"],
  details: ["open"],
  "pt-formulario": ["tipo", "id", "titulo", "boton"],
  "pt-youtube": ["id", "titulo"],
  "pt-boton-whatsapp": ["texto", "mensaje"],
  "pt-widget": ["nombre"],
};

/** Las etiquetas que se quitan CON todo lo que llevan dentro (su texto no es contenido). */
export const SIN_CONTENIDO = [
  "script",
  "style",
  "noscript",
  "template",
  "textarea",
  "option",
  "select",
  "svg",
  "math",
  "iframe",
  "object",
  "embed",
  "title",
  "head",
  "frameset",
  "frame",
  "applet",
  "audio",
  "video",
  "canvas",
] as const;

/** Por qué se quita una etiqueta: lo que lee el editor en el aviso. */
export function motivoEtiqueta(etiqueta: string): string {
  switch (etiqueta) {
    case "script":
    case "noscript":
      return "no se permite JavaScript en las páginas";
    case "iframe":
    case "object":
    case "embed":
    case "applet":
    case "frame":
    case "frameset":
      return 'no se pueden incrustar otras webs; para un vídeo usa <pt-youtube id="…">';
    case "form":
    case "input":
    case "button":
    case "select":
    case "textarea":
    case "option":
    case "label":
    case "fieldset":
      return 'los formularios propios no se permiten; usa <pt-formulario tipo="contacto">';
    case "style":
      return "el CSS va en el campo «CSS», no dentro del HTML";
    case "link":
    case "meta":
    case "base":
    case "head":
    case "title":
    case "html":
    case "body":
      return "la cabecera del documento la pone la web";
    case "svg":
    case "math":
      return "los dibujos SVG en línea no se permiten; sube la imagen a «Fotos y archivos»";
    case "h1":
      return "el título principal (h1) lo pone la plantilla; usa h2 a h6";
    case "audio":
    case "video":
    case "canvas":
      return "los vídeos van con <pt-youtube> o con los bloques de la página";
    default:
      return etiqueta.startsWith("pt-")
        ? "etiqueta especial desconocida: las válidas son <pt-formulario>, <pt-youtube>, <pt-boton-whatsapp> y <pt-widget>"
        : "etiqueta no permitida";
  }
}

/**
 * Hosts de los que se aceptan imágenes: los dos almacenes de Blob del proyecto (el de la web
 * publicada y el del preview, adonde suben «Fotos y archivos»). Nada de terceros.
 */
export const HOSTS_IMAGEN: readonly string[] = [ALMACEN_PRODUCCION, ALMACEN_PREVIEW].map(
  (id) => `${id}.public.blob.vercel-storage.com`,
);

/**
 * ¿Es una dirección de imagen nuestra? Solo https a un almacén propio (sin usuario ni puerto), o
 * la ruta de los ficheros de Payload (`/api/<colección>/file/…`).
 */
export function imagenPermitida(src: string, hosts: readonly string[] = HOSTS_IMAGEN): boolean {
  const s = src.trim();
  if (/^\/api\/[a-z-]+\/file\/[^\s"'<>\\]+$/i.test(s) && !s.includes("..")) return true;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return false;
  }
  return (
    u.protocol === "https:" && hosts.includes(u.hostname) && !u.username && !u.password && !u.port
  );
}

/**
 * ¿Es un enlace permitido? https, mailto, tel, una ruta de la web (`/…`, nunca `//…`) o un ancla
 * (`#…`). Se mira el PRINCIPIO exacto del texto ya descodificado: `java\tscript:`,
 * `&#106;avascript:` o `JaVaScRiPt:` no empiezan por ninguno de ellos.
 */
export function enlacePermitido(href: string): boolean {
  const h = href.trim();
  if (/[\u0000-\u001f\u007f\\]/.test(h)) return false;
  return (
    /^https:\/\/[^\s/?#]+/i.test(h) ||
    /^mailto:[^\s]+$/i.test(h) ||
    /^tel:\+?[\d\s().-]+$/i.test(h) ||
    /^\/(?!\/)/.test(h) ||
    /^#[\w-]*$/.test(h)
  );
}

/** ¿Un enlace sale de la web? (para ponerle `rel="noopener"`). */
export function enlaceExterno(href: string): boolean {
  return /^https:\/\//i.test(href.trim());
}

/** Un `id` válido: letra inicial, sin espacios, y nunca con el prefijo reservado `pt-`. */
export function idPermitido(id: string): boolean {
  return /^[A-Za-z][\w-]{0,63}$/.test(id) && !/^pt-/i.test(id);
}

/** Las clases válidas de un `class` (las demás se descartan). */
export function clasesPermitidas(valor: string): string[] {
  return valor
    .split(/\s+/)
    .filter((c) => c && /^-?[A-Za-z_][\w-]{0,63}$/.test(c) && !/^pt-/i.test(c));
}

/**
 * Propiedades que se aceptan en un `style` EN LÍNEA. El CSS completo, con sus reglas, va en el
 * campo «CSS»; aquí solo lo que sirve para un retoque puntual.
 */
export const PROPIEDADES_EN_LINEA: readonly string[] = [
  "color",
  "background-color",
  "text-align",
  "font-weight",
  "font-style",
  "font-size",
  "line-height",
  "letter-spacing",
  "text-transform",
  "text-decoration",
  "margin",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "margin-block",
  "margin-inline",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "padding-block",
  "padding-inline",
  "width",
  "max-width",
  "min-width",
  "height",
  "max-height",
  "min-height",
  "display",
  "gap",
  "row-gap",
  "column-gap",
  "grid-template-columns",
  "grid-column",
  "flex",
  "flex-direction",
  "flex-wrap",
  "align-items",
  "align-self",
  "justify-content",
  "border",
  "border-top",
  "border-bottom",
  "border-color",
  "border-width",
  "border-style",
  "border-radius",
  "list-style-type",
  "vertical-align",
  "aspect-ratio",
  "object-fit",
  "object-position",
  "opacity",
];

/** Z-index de la cabecera fija del sitio (`cabecera.module.css`): nada del editor puede taparla. */
export const Z_INDEX_CABECERA = 50;

/**
 * ¿Es seguro un VALOR de CSS? Sin funciones que carguen algo o ejecuten código (`url()` aparte,
 * que se mira con su host), sin `javascript:` ni los ganchos antiguos de IE y Firefox, y sin
 * caracteres que rompan la declaración.
 */
export function valorCssSeguro(valor: string): boolean {
  const v = valor.toLowerCase();
  if (/[<>{};]/.test(v)) return false;
  if (/\\/.test(v)) return false; // escapes CSS: la forma clásica de esconder «url(» o «expression(»
  if (/(?:expression|javascript|vbscript|behavior|-moz-binding|@import)/.test(v)) return false;
  if (/(?:image-set|-webkit-image-set|image|element|paint|cross-fade)\s*\(/.test(v)) return false;
  return true;
}

/** Las direcciones de los `url(…)` de un valor de CSS. */
export function urlsDeCss(valor: string): string[] {
  const salida: string[] = [];
  const re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(valor))) salida.push(m[1] ?? m[2] ?? m[3] ?? "");
  // Un «url(» que el patrón no reconoce (mal cerrado, con escapes…) cuenta como no permitido.
  const abiertos = (valor.match(/url\(/gi) ?? []).length;
  if (abiertos !== salida.length) salida.push("");
  return salida;
}

/** Un aviso de lo que se quitó, para el panel: «Se ha quitado: <qué> — <motivo>». */
export type Aviso = { quitado: string; motivo: string };

/** Avisos sin repetir, con «(×N)» si un mismo aviso sale varias veces. */
export function textoAvisos(avisos: readonly Aviso[]): string {
  const cuenta = new Map<string, number>();
  for (const a of avisos) {
    const linea = `Se ha quitado: ${a.quitado} — ${a.motivo}.`;
    cuenta.set(linea, (cuenta.get(linea) ?? 0) + 1);
  }
  return [...cuenta].map(([l, n]) => (n > 1 ? `${l} (×${n})` : l)).join("\n");
}
