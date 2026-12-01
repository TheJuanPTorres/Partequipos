import sanitizeHtml from "sanitize-html";

import { validarEspecial } from "./especiales";
import {
  ATRIBUTOS_GLOBALES,
  ATRIBUTOS_POR_ETIQUETA,
  ETIQUETAS_ESPECIALES,
  ETIQUETAS_PERMITIDAS,
  HOSTS_IMAGEN,
  PROPIEDADES_EN_LINEA,
  SIN_CONTENIDO,
  clasesPermitidas,
  enlaceExterno,
  enlacePermitido,
  idPermitido,
  imagenPermitida,
  motivoEtiqueta,
  urlsDeCss,
  valorCssSeguro,
  type Aviso,
  type EtiquetaEspecial,
} from "./reglas";

/**
 * LIMPIEZA DEL HTML PROPIO EN EL SERVIDOR (tanda 27, tarea 4, punto 4). Se ejecuta al GUARDAR (lo
 * que se guarda ya está limpio) y otra vez al PINTAR (por si algo entró sin pasar por el panel).
 * Nunca solo en el navegador.
 *
 * Motor: `sanitize-html` (lista blanca), con las reglas de `reglas.ts`. Las comprobaciones propias
 * (hosts de imagen, enlaces, `id`, clases, etiquetas especiales) van en su `transformTags`, que ve
 * cada etiqueta con sus atributos ANTES del filtro: así cada cosa que se quita deja su aviso.
 * Es idempotente: limpiar lo ya limpio no cambia nada.
 */

export type ResultadoHtml = { html: string; avisos: Aviso[] };

const PERMITIDAS = new Set<string>([...ETIQUETAS_PERMITIDAS, ...ETIQUETAS_ESPECIALES]);
const ESPECIALES = new Set<string>(ETIQUETAS_ESPECIALES);

/** Atributos que admite una etiqueta: los globales, los suyos y `aria-*`. */
function atributoPermitido(etiqueta: string, atributo: string): boolean {
  if (ESPECIALES.has(etiqueta)) return (ATRIBUTOS_POR_ETIQUETA[etiqueta] ?? []).includes(atributo);
  return (
    (ATRIBUTOS_GLOBALES as readonly string[]).includes(atributo) ||
    /^aria-[a-z]+$/.test(atributo) ||
    (ATRIBUTOS_POR_ETIQUETA[etiqueta] ?? []).includes(atributo)
  );
}

/** Las declaraciones `propiedad: valor` de un `style`, sin partir dentro de paréntesis o comillas. */
export function declaracionesEnLinea(style: string): [string, string][] {
  const salida: [string, string][] = [];
  let actual = "";
  let profundidad = 0;
  let comilla: string | null = null;
  const cerrar = () => {
    const i = actual.indexOf(":");
    if (i > 0) salida.push([actual.slice(0, i).trim().toLowerCase(), actual.slice(i + 1).trim()]);
    else if (actual.trim()) salida.push([actual.trim().toLowerCase(), ""]);
    actual = "";
  };
  for (const c of style) {
    if (comilla) {
      if (c === comilla) comilla = null;
    } else if (c === '"' || c === "'") comilla = c;
    else if (c === "(") profundidad++;
    else if (c === ")") profundidad = Math.max(0, profundidad - 1);
    else if (c === ";" && profundidad === 0) {
      cerrar();
      continue;
    }
    actual += c;
  }
  cerrar();
  return salida;
}

/**
 * Por qué NO vale una declaración en línea (`null` si vale). Mismas reglas que el CSS de la
 * página, más la lista de propiedades permitidas en línea.
 */
export function motivoDeclaracionEnLinea(
  prop: string,
  valor: string,
  hosts: readonly string[] = HOSTS_IMAGEN,
): string | null {
  if (!PROPIEDADES_EN_LINEA.includes(prop)) return "propiedad no permitida en un style en línea";
  const v = valor.replace(/\s*!important\s*$/i, "");
  if (!v) return "valor vacío";
  if (!valorCssSeguro(v)) return "valor no permitido";
  if (urlsDeCss(v).some((u) => !imagenPermitida(u, hosts)))
    return "url() externo: solo imágenes de «Fotos y archivos»";
  return null;
}

/** El `style` con solo lo permitido, y los avisos de lo que se quitó. */
function limpiarStyle(etiqueta: string, style: string, avisos: Aviso[], hosts: readonly string[]) {
  const quedan: string[] = [];
  for (const [prop, valor] of declaracionesEnLinea(style)) {
    const motivo = motivoDeclaracionEnLinea(prop, valor, hosts);
    if (motivo) avisos.push({ quitado: `style «${prop}» en <${etiqueta}>`, motivo });
    else quedan.push(`${prop}:${valor}`);
  }
  return quedan.join(";");
}

/** Un `srcset` solo con candidatos nuestros (vacío si ninguno lo es). */
function limpiarSrcset(
  srcset: string,
  hosts: readonly string[],
): { valor: string; quitados: number } {
  const candidatos = srcset
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  const buenos = candidatos.filter((c) => imagenPermitida(c.split(/\s+/)[0] ?? "", hosts));
  return { valor: buenos.join(", "), quitados: candidatos.length - buenos.length };
}

export type OpcionesHtml = {
  /** Hosts de imagen permitidos (por defecto, los dos almacenes de Blob del proyecto). */
  hostsImagen?: readonly string[];
};

export function limpiarHtml(entrada: string, opciones: OpcionesHtml = {}): ResultadoHtml {
  const hosts = opciones.hostsImagen ?? HOSTS_IMAGEN;
  const avisos: Aviso[] = [];
  /*
   * Etiquetas PERMITIDAS que hay que quitar enteras (una imagen de fuera, una etiqueta especial mal
   * escrita): se marca su objeto de atributos y `exclusiveFilter` la quita al cerrarla. No se
   * renombran: sanitize-html arrastraría el nombre nuevo al cierre de la etiqueta siguiente.
   */
  const aQuitar = new WeakSet<object>();
  const quitar = (tagName: string) => {
    const attribs: sanitizeHtml.Attributes = {};
    aQuitar.add(attribs);
    return { tagName, attribs };
  };

  const transformar = (etiqueta: string, attribs: sanitizeHtml.Attributes) => {
    const nombre = etiqueta.toLowerCase();
    if (!PERMITIDAS.has(nombre)) {
      avisos.push({ quitado: `<${nombre}>`, motivo: motivoEtiqueta(nombre) });
      // Sin renombrar: así sanitize-html la reconoce como de `nonTextTags` y quita su contenido.
      return { tagName: nombre, attribs: {} };
    }

    // Etiquetas especiales: sus atributos, validados; si no valen, fuera entera.
    if (ESPECIALES.has(nombre)) {
      const r = validarEspecial(nombre as EtiquetaEspecial, attribs);
      if (!r.ok) {
        avisos.push({ quitado: `<${nombre}>`, motivo: r.motivo });
        return quitar(nombre);
      }
      return { tagName: nombre, attribs };
    }

    const salida: sanitizeHtml.Attributes = {};
    for (const [atributo, valor] of Object.entries(attribs)) {
      const a = atributo.toLowerCase();
      if (!atributoPermitido(nombre, a)) {
        avisos.push({
          quitado: `atributo «${a}» en <${nombre}>`,
          motivo: a.startsWith("on")
            ? "los eventos (on…) ejecutan JavaScript"
            : a === "target"
              ? "los enlaces se abren en la misma pestaña"
              : "atributo no permitido",
        });
        continue;
      }
      if (a === "id") {
        if (idPermitido(valor)) salida.id = valor;
        else
          avisos.push({
            quitado: `id «${valor}» en <${nombre}>`,
            motivo: "un id empieza por letra, sin espacios, y no puede empezar por «pt-»",
          });
        continue;
      }
      if (a === "class") {
        const clases = clasesPermitidas(valor);
        if (clases.length) salida.class = clases.join(" ");
        continue;
      }
      if (a === "style") {
        const limpio = limpiarStyle(nombre, valor, avisos, hosts);
        if (limpio) salida.style = limpio;
        continue;
      }
      if (a === "href") {
        if (enlacePermitido(valor)) salida.href = valor.trim();
        else
          avisos.push({
            quitado: `enlace «${valor.slice(0, 60)}»`,
            motivo: "solo https, mailto, tel o rutas de la web",
          });
        continue;
      }
      if (a === "src") {
        if (imagenPermitida(valor, hosts)) salida.src = valor.trim();
        continue; // la imagen sin src se quita abajo, con su aviso
      }
      if (a === "srcset") {
        const { valor: limpio, quitados } = limpiarSrcset(valor, hosts);
        if (quitados)
          avisos.push({
            quitado: `${quitados} imagen(es) del srcset de <${nombre}>`,
            motivo: "solo imágenes de «Fotos y archivos»",
          });
        if (limpio) salida.srcset = limpio;
        continue;
      }
      if (a === "rel") continue; // lo pone la web
      if (["width", "height", "start", "colspan", "rowspan", "span"].includes(a)) {
        if (/^\d{1,5}$/.test(valor.trim())) salida[a] = valor.trim();
        continue;
      }
      if (a === "loading") {
        if (valor === "lazy" || valor === "eager") salida.loading = valor;
        continue;
      }
      if (a === "scope") {
        if (["row", "col", "rowgroup", "colgroup"].includes(valor)) salida.scope = valor;
        continue;
      }
      salida[a] = valor;
    }

    if (nombre === "img") {
      if (!salida.src) {
        const original = attribs.src ?? attribs.SRC ?? "";
        avisos.push({
          quitado: `imagen «${original.slice(0, 80) || "sin dirección"}»`,
          motivo: "solo imágenes de «Fotos y archivos» (usa su botón «Copiar dirección»)",
        });
        return quitar(nombre);
      }
      if (!("alt" in attribs)) {
        avisos.push({
          quitado: `nada; la imagen «${salida.src.split("/").pop()}» no tiene alt`,
          motivo:
            'se pinta como decorativa (alt=""); si informa de algo, escribe su texto alternativo',
        });
        salida.alt = "";
      }
      if (!salida.loading) salida.loading = "lazy";
    }
    if (nombre === "source" && !salida.srcset) return quitar(nombre);
    if (nombre === "a" && salida.href && enlaceExterno(salida.href)) salida.rel = "noopener";

    return { tagName: nombre, attribs: salida };
  };

  const html = sanitizeHtml(entrada, {
    allowedTags: [...PERMITIDAS],
    allowedAttributes: Object.fromEntries(
      [...PERMITIDAS].map((t) => [
        t,
        ESPECIALES.has(t)
          ? [...(ATRIBUTOS_POR_ETIQUETA[t] ?? [])]
          : [...ATRIBUTOS_GLOBALES, "aria-*", ...(ATRIBUTOS_POR_ETIQUETA[t] ?? [])],
      ]),
    ),
    // Doble red: aunque `transformar` ya lo mira, sanitize-html vuelve a comprobar los esquemas.
    allowedSchemes: ["https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"], source: ["https"] },
    allowedSchemesAppliedToAttributes: ["href", "src", "cite"],
    allowProtocolRelative: false,
    // El `style` ya llega filtrado por `limpiarStyle`; esto es la red de sanitize-html.
    allowedStyles: {
      "*": Object.fromEntries(PROPIEDADES_EN_LINEA.map((p) => [p, [/^[^<>{};\\]*$/]])),
    },
    nonTextTags: [...SIN_CONTENIDO],
    exclusiveFilter: (frame) => aQuitar.has(frame.attribs),
    disallowedTagsMode: "discard",
    transformTags: { "*": transformar },
    // Los comentarios se quitan siempre (sanitize-html no los conserva).
  });

  return { html: html.trim(), avisos };
}
