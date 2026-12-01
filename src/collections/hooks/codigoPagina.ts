import { ValidationError, type CollectionBeforeChangeHook } from "payload";

import { limpiarCss } from "../../lib/html/limpiarCss";
import { limpiarHtml } from "../../lib/html/limpiarHtml";
import { textoAvisos } from "../../lib/html/reglas";
import { puedeUsarCodigo } from "../../lib/seguridad/acceso";

/**
 * EL CÓDIGO DE UNA PÁGINA, AL GUARDAR (tanda 27, tarea 4, puntos 4 y 8). Gancho `beforeChange` de
 * `paginas`, para el modo «Código» y para cada bloque «HTML»:
 *
 * 1. PERMISO. Si quien guarda no puede usar código, nada de lo que es código puede cambiar: ni el
 *    modo, ni el HTML o el CSS, ni añadir, quitar o reordenar bloques «HTML». El acceso de campo ya
 *    los deja de solo lectura en el panel; esto cierra la API y el «añadir bloque».
 * 2. LIMPIEZA EN EL SERVIDOR. Se guarda el HTML y el CSS YA LIMPIOS, y en «Lo que se quitó al
 *    guardar» qué se quitó y por qué. Un CSS con un error de sintaxis no se guarda: se pide
 *    corregirlo (si no, se perdería entero).
 *
 * Los scripts (sin usuario) no pasan el punto 1, pero sí el 2: nada se guarda sin limpiar.
 */

type Codigo = { html?: string | null; css?: string | null; avisos?: string | null };
type Bloque = Codigo & { blockType?: string; id?: string | null };
type DatosPagina = {
  construccion?: string | null;
  codigo?: (Codigo & { mostrarTitulo?: boolean | null }) | null;
  bloques?: Bloque[] | null;
};

export const BLOQUE_HTML = "codigoHtml";

const txt = (v: unknown) => (typeof v === "string" ? v : "");

/** Todo lo que es código en una página, en una cadena comparable. */
export function huellaDeCodigo(datos: DatosPagina | null | undefined): string {
  const d = datos ?? {};
  return JSON.stringify({
    construccion: d.construccion || "bloques",
    html: txt(d.codigo?.html),
    css: txt(d.codigo?.css),
    mostrarTitulo: d.codigo?.mostrarTitulo !== false,
    bloques: (d.bloques ?? [])
      .filter((b) => b?.blockType === BLOQUE_HTML)
      .map((b) => [txt(b.html), txt(b.css)]),
  });
}

/** Limpia un HTML y un CSS; `avisos` es el texto para el panel. Lanza si el CSS no se puede leer. */
export function limpiarCodigo(
  codigo: Codigo,
  campo: string,
  anterior?: Codigo | null,
): { html: string; css: string; avisos: string } {
  const html = txt(codigo.html);
  const css = txt(codigo.css);
  // Sin cambios respecto a lo guardado (que ya está limpio): se conserva el informe anterior.
  if (anterior && txt(anterior.html) === html && txt(anterior.css) === css)
    return { html, css, avisos: txt(anterior.avisos) };
  const h = limpiarHtml(html);
  const c = limpiarCss(css);
  if (c.error) throw new ValidationError({ errors: [{ path: `${campo}.css`, message: c.error }] });
  return { html: h.html, css: c.css, avisos: textoAvisos([...h.avisos, ...c.avisos]) };
}

export const codigoDePagina: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const datos = data as DatosPagina;
  const original = (originalDoc ?? null) as DatosPagina | null;

  if (
    req.user &&
    !puedeUsarCodigo(req.user) &&
    huellaDeCodigo(datos) !== huellaDeCodigo(original)
  ) {
    throw new ValidationError({
      errors: [
        {
          path: "construccion",
          message:
            "Solo un administrador, o quien tenga el permiso «Puede usar código», puede cambiar el modo «Código», su HTML y su CSS, o añadir, quitar o mover bloques «HTML».",
        },
      ],
    });
  }

  if (datos.codigo && (datos.codigo.html || datos.codigo.css || original?.codigo)) {
    datos.codigo = { ...datos.codigo, ...limpiarCodigo(datos.codigo, "codigo", original?.codigo) };
  }

  if (Array.isArray(datos.bloques)) {
    const anteriores = new Map(
      (original?.bloques ?? [])
        .filter((b) => b?.blockType === BLOQUE_HTML && b.id)
        .map((b) => [b.id as string, b]),
    );
    datos.bloques = datos.bloques.map((b, i) =>
      b?.blockType === BLOQUE_HTML
        ? { ...b, ...limpiarCodigo(b, `bloques.${i}`, b.id ? anteriores.get(b.id) : null) }
        : b,
    );
  }
  return data;
};
