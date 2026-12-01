import postcss, { type AtRule, type ChildNode, type Container, type Rule } from "postcss";

import { escalarValor } from "../estilos/escalaPostcss.mjs";
import {
  HOSTS_IMAGEN,
  Z_INDEX_CABECERA,
  imagenPermitida,
  urlsDeCss,
  valorCssSeguro,
  type Aviso,
} from "./reglas";

/**
 * EL CSS PROPIO, ENCERRADO EN SU CONTENEDOR (tanda 27, tarea 4, punto 5). Con PostCSS:
 *
 * - Cada regla se PREFIJA con el selector del contenedor (`#pt-…`): `.tarjeta` pasa a
 *   `#pt-pagina-12 .tarjeta`. Nada del CSS del editor alcanza la cabecera, el pie ni otra parte.
 * - Selectores que intentan salir del contenedor (`html`, `body`, `:root`, `:host`, o que empiezan
 *   por un combinador): se quitan.
 * - At-rules: solo `@media`, `@supports` y `@keyframes` (con el nombre encerrado también). Fuera
 *   `@import`, `@font-face`, `@layer`, `@container`, `@page`, `@property`, `@charset`…
 * - Declaraciones: fuera `position: fixed`, un `z-index` igual o mayor que el de la cabecera, los
 *   `url()` que no son de «Fotos y archivos» y los valores peligrosos (`expression`, `behavior`…).
 * - Los `px` pasan por la ESCALA del sitio (#499): desde 1600 px de ventana crecen en proporción,
 *   como el resto de la web.
 *
 * Sin `ambito` solo limpia (al guardar); con `ambito`, además encierra y escala (al pintar).
 * Las variables del sitio (`var(--rojo)`, `var(--espacio-seccion)`…) funcionan dentro.
 */

/** `error`: el CSS no se pudo leer (sintaxis). Al guardar, no se guarda: se pide corregirlo. */
export type ResultadoCss = { css: string; avisos: Aviso[]; error?: string };

export type OpcionesCss = {
  /** Selector del contenedor, p. ej. `#pt-pagina-12`. Sin él no se prefija ni se escala. */
  ambito?: string;
  hostsImagen?: readonly string[];
};

const AT_RULES_PERMITIDAS = new Set(["media", "supports", "keyframes"]);

/** Un selector que sale del contenedor o lo intenta (comillas y corchetes fuera). */
export function selectorFuera(selector: string): string | null {
  const s = selector
    .replace(/"[^"]*"|'[^']*'/g, '""')
    .replace(/\[[^\]]*\]/g, "[]")
    .trim();
  if (!s) return "selector vacío";
  if (/^[>+~]/.test(s)) return "empieza por un combinador: saldría del contenedor";
  if (/(^|[\s>+~(,])(?:html|body|head)(?![\w-])/i.test(s)) return "html y body son de la web";
  if (/:(?:root|host|host-context)\b/i.test(s)) return ":root y :host son de la web";
  if (/::?(?:backdrop|view-transition)/i.test(s)) return "pseudoelemento fuera del contenedor";
  if (/[{};<\\]/.test(s)) return "carácter no permitido en un selector";
  return null;
}

/** El nombre de un `@keyframes` dentro del ámbito: `#pt-pagina-12` + `aparecer` → `pt-pagina-12-aparecer`. */
const nombreAnimacion = (ambito: string, nombre: string) =>
  `${ambito.replace(/[^\w-]/g, "")}-${nombre}`;

/** ¿Está la regla dentro de unos `@keyframes`? (sus «selectores» son 0%, from, to…). */
function enKeyframes(nodo: ChildNode): boolean {
  let p: Container | undefined = nodo.parent as Container | undefined;
  while (p && p.type !== "root") {
    if (p.type === "atrule" && /keyframes$/i.test((p as AtRule).name)) return true;
    p = p.parent as Container | undefined;
  }
  return false;
}

/** ¿Es una regla de primer nivel (o dentro solo de @media/@supports)? Las anidadas son relativas. */
function dePrimerNivel(regla: Rule): boolean {
  let p: Container | undefined = regla.parent as Container | undefined;
  while (p && p.type !== "root") {
    if (p.type === "rule") return false;
    p = p.parent as Container | undefined;
  }
  return true;
}

/** Por qué no vale una declaración del CSS de la página (`null` si vale). */
export function motivoDeclaracion(
  prop: string,
  valor: string,
  hosts: readonly string[] = HOSTS_IMAGEN,
): string | null {
  const p = prop.toLowerCase();
  const v = valor.replace(/\s*!important\s*$/i, "").trim();
  if (p.startsWith("--")) {
    if (/[<>{}\\]/.test(v) || /url\s*\(|expression|javascript/i.test(v))
      return "valor no permitido en una variable";
    return null;
  }
  if (!/^-?[a-z][a-z-]*$/.test(p)) return "propiedad no válida";
  if (p === "behavior" || p === "-moz-binding") return "propiedad que ejecuta código";
  if (p === "position" && /\bfixed\b/i.test(v)) return "position: fixed taparía la web";
  if (p === "z-index") {
    const n = Number(v);
    if (!Number.isFinite(n) || n >= Z_INDEX_CABECERA)
      return `z-index desde ${Z_INDEX_CABECERA} taparía la cabecera`;
  }
  if (!valorCssSeguro(v)) return "valor no permitido";
  if (urlsDeCss(v).some((u) => !imagenPermitida(u, hosts)))
    return "url() externo: solo imágenes de «Fotos y archivos»";
  return null;
}

export function limpiarCss(entrada: string, opciones: OpcionesCss = {}): ResultadoCss {
  const hosts = opciones.hostsImagen ?? HOSTS_IMAGEN;
  const ambito = opciones.ambito;
  const avisos: Aviso[] = [];

  let raiz: ReturnType<typeof postcss.parse>;
  try {
    raiz = postcss.parse(entrada);
  } catch (error) {
    const e = error as { line?: number; reason?: string };
    const motivo = `tiene un error de sintaxis${e.line ? ` en la línea ${e.line}` : ""}${e.reason ? ` (${e.reason})` : ""}; corrígelo y vuelve a guardar`;
    avisos.push({ quitado: "todo el CSS", motivo });
    return { css: "", avisos, error: `El CSS ${motivo}.` };
  }

  raiz.walkComments((c) => {
    c.remove();
  });

  // 1. At-rules: solo las permitidas.
  const animaciones = new Set<string>();
  raiz.walkAtRules((at) => {
    const nombre = at.name.toLowerCase();
    if (!AT_RULES_PERMITIDAS.has(nombre)) {
      avisos.push({
        quitado: `@${nombre}`,
        motivo:
          nombre === "import"
            ? "no se cargan hojas de estilo de fuera"
            : nombre === "font-face"
              ? "no se cargan fuentes de fuera; la web usa Inter"
              : "solo se permiten @media, @supports y @keyframes",
      });
      at.remove();
      return;
    }
    if (/[{};<>\\]|url\s*\(|expression/i.test(at.params)) {
      avisos.push({
        quitado: `@${nombre} ${at.params.slice(0, 60)}`,
        motivo: "condición no válida",
      });
      at.remove();
      return;
    }
    if (nombre === "keyframes") {
      const n = at.params.trim();
      if (!/^-?[A-Za-z_][\w-]{0,63}$/.test(n)) {
        avisos.push({ quitado: `@keyframes ${n}`, motivo: "nombre no válido" });
        at.remove();
        return;
      }
      animaciones.add(n);
      if (ambito) at.params = nombreAnimacion(ambito, n);
    }
  });

  // 2. Reglas: selectores dentro del contenedor.
  raiz.walkRules((regla) => {
    if (enKeyframes(regla)) {
      if (
        !/^\s*(?:from|to|\d{1,3}(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d{1,3}(?:\.\d+)?%))*\s*$/i.test(
          regla.selector,
        )
      ) {
        avisos.push({ quitado: `paso «${regla.selector}» de una animación`, motivo: "no válido" });
        regla.remove();
      }
      return;
    }
    const quedan: string[] = [];
    for (const sel of regla.selectors) {
      const motivo = selectorFuera(sel);
      if (motivo) avisos.push({ quitado: `selector «${sel.trim().slice(0, 60)}»`, motivo });
      else quedan.push(sel.trim());
    }
    if (!quedan.length) {
      regla.remove();
      return;
    }
    regla.selectors =
      ambito && dePrimerNivel(regla)
        ? quedan.map((s) => (s.startsWith("&") ? s.replace(/^&/, ambito) : `${ambito} ${s}`))
        : quedan;
  });

  // 3. Declaraciones.
  raiz.walkDecls((d) => {
    const motivo = motivoDeclaracion(d.prop, d.value, hosts);
    if (motivo) {
      avisos.push({ quitado: `«${d.prop}: ${d.value.slice(0, 50)}»`, motivo });
      d.remove();
      return;
    }
    // Una declaración suelta, fuera de cualquier regla, no tiene a qué aplicarse.
    if (d.parent?.type === "root") {
      avisos.push({
        quitado: `«${d.prop}: ${d.value.slice(0, 50)}»`,
        motivo: "va fuera de una regla",
      });
      d.remove();
      return;
    }
    if (ambito) {
      if (/^(?:-webkit-)?animation(?:-name)?$/i.test(d.prop) && animaciones.size) {
        d.value = d.value.replace(/-?[A-Za-z_][\w-]*/g, (palabra) =>
          animaciones.has(palabra) ? nombreAnimacion(ambito, palabra) : palabra,
        );
      }
      const escalado = escalarValor(d.value);
      if (escalado !== d.value) d.value = escalado;
    }
  });

  // Las reglas y at-rules que se quedaron vacías, fuera.
  raiz.walk((n) => {
    if ((n.type === "rule" || n.type === "atrule") && "nodes" in n && n.nodes?.length === 0)
      n.remove();
  });

  // Se pinta dentro de <style>: un «</» no puede cerrar la etiqueta.
  const css = raiz.toString().replace(/<\//g, "<\\/").trim();
  return { css, avisos };
}
