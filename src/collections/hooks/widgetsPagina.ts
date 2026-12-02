import { ValidationError, type CollectionBeforeChangeHook } from "payload";

import { puedeUsarJavascript } from "../../lib/seguridad/acceso";

/**
 * LOS WIDGETS DE UNA PÁGINA, AL GUARDAR (tanda 28, tarea 2). Gancho `beforeChange` de `paginas`:
 * si quien guarda no puede usar JavaScript, nada de los widgets puede cambiar: ni la lista
 * «Widgets interactivos» (nombre, título, HTML, CSS, JS, alto), ni añadir, quitar, mover o
 * cambiar bloques «Widget». El acceso de campo ya los deja de solo lectura en el panel; esto
 * cierra la API y el «añadir bloque». Los scripts (sin usuario) no pasan por aquí.
 *
 * Colocar `<pt-widget>` en el HTML de la página es del permiso «Puede usar código»: solo pinta un
 * widget que ya existe.
 */

type Widget = {
  nombre?: string | null;
  titulo?: string | null;
  html?: string | null;
  css?: string | null;
  js?: string | null;
  altoInicial?: number | null;
};
type DatosPagina = {
  widgets?: Widget[] | null;
  bloques?: ({ blockType?: string; nombre?: string | null; ancla?: string | null } | null)[] | null;
};

export const BLOQUE_WIDGET = "widget";

const txt = (v: unknown) => (typeof v === "string" ? v : "");

/** Todo lo que es de los widgets en una página, en una cadena comparable. */
export function huellaDeWidgets(datos: DatosPagina | null | undefined): string {
  const d = datos ?? {};
  return JSON.stringify({
    widgets: (d.widgets ?? []).map((w) => [
      txt(w?.nombre),
      txt(w?.titulo),
      txt(w?.html),
      txt(w?.css),
      txt(w?.js),
      typeof w?.altoInicial === "number" ? w.altoInicial : null,
    ]),
    bloques: (d.bloques ?? [])
      .filter((b) => b?.blockType === BLOQUE_WIDGET)
      .map((b) => [txt(b?.nombre), txt(b?.ancla)]),
  });
}

export const widgetsDePagina: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (
    req.user &&
    !puedeUsarJavascript(req.user) &&
    huellaDeWidgets(data as DatosPagina) !== huellaDeWidgets((originalDoc ?? null) as DatosPagina)
  ) {
    throw new ValidationError({
      errors: [
        {
          path: "widgets",
          message:
            "Solo un administrador, o quien tenga el permiso «Puede usar JavaScript», puede cambiar los «Widgets interactivos» o añadir, quitar o mover bloques «Widget».",
        },
      ],
    });
  }
  return data;
};
