import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
  Field,
  GlobalAfterChangeHook,
  GlobalConfig,
  Payload,
} from "payload";

import {
  entradaDe,
  limiteRetencion,
  SIN_REGISTRO,
  SLUG_REGISTRO,
  tocaLimpiar,
  type Entrada,
} from "./actividad";

/**
 * LOS GANCHOS DEL REGISTRO DE ACTIVIDAD (2026-11-28). Se añaden a todas las colecciones y globales
 * desde `payload.config.ts` (`conRegistro`, `conRegistroGlobal`); lo que se registra lo decide
 * `actividad.ts`.
 *
 * FUERA DE LA TRANSACCIÓN DEL GUARDADO (decisión de dirección): la entrada se escribe SIN el `req`
 * de la operación, así que un fallo del registro nunca impide guardar (solo `console.error
 * [registro]`). Contra: si el guardado se deshiciera después, quedaría una entrada de más.
 */

/** Etiqueta de un campo como texto («Peso operativo (t)»), o null. */
function textoDeEtiqueta(etiqueta: unknown): string | null {
  if (typeof etiqueta === "string") return etiqueta;
  if (etiqueta && typeof etiqueta === "object" && "es" in etiqueta) {
    const es = (etiqueta as { es: unknown }).es;
    return typeof es === "string" ? es : null;
  }
  return null;
}

/**
 * Nombre de cada campo de PRIMER NIVEL de los datos → su etiqueta en el panel. Las filas, los
 * desplegables y las pestañas sin nombre no anidan los datos: se recorren.
 */
export function etiquetasDeCampos(campos: readonly Field[]): Map<string, string> {
  const mapa = new Map<string, string>();
  const recorrer = (lista: readonly Field[]) => {
    for (const campo of lista) {
      if ("name" in campo && campo.name) {
        const etiqueta = "label" in campo ? textoDeEtiqueta(campo.label) : null;
        if (etiqueta) mapa.set(campo.name, etiqueta);
        continue;
      }
      if (campo.type === "tabs") {
        for (const pestana of campo.tabs) {
          if ("name" in pestana && pestana.name) {
            const etiqueta = textoDeEtiqueta(pestana.label);
            if (etiqueta) mapa.set(pestana.name, etiqueta);
          } else recorrer(pestana.fields);
        }
      } else if ("fields" in campo && Array.isArray(campo.fields)) {
        recorrer(campo.fields);
      }
    }
  };
  recorrer(campos);
  return mapa;
}

// Última limpieza de lo antiguo en ESTA instancia (cada lambda limpia como mucho una vez al día).
let ultimaLimpieza: number | null = null;

async function escribir(payload: Payload, entrada: Entrada) {
  try {
    await payload.create({
      collection: SLUG_REGISTRO,
      // Los ids de «users» son números en esta base.
      data: { ...entrada, usuario: Number(entrada.usuario) },
      overrideAccess: true,
      depth: 0,
    });
  } catch (error) {
    console.error(
      `[registro] No se pudo apuntar «${entrada.accion}» en «${entrada.coleccion}»:`,
      error,
    );
    return;
  }
  const ahora = Date.now();
  if (!tocaLimpiar(ultimaLimpieza, ahora)) return;
  ultimaLimpieza = ahora;
  try {
    await payload.delete({
      collection: SLUG_REGISTRO,
      where: { createdAt: { less_than: limiteRetencion(ahora) } },
      overrideAccess: true,
      depth: 0,
    });
  } catch (error) {
    console.error("[registro] No se pudo borrar lo anterior a la retención:", error);
  }
}

/** Añade el registro a las colecciones (menos las de `SIN_REGISTRO`). */
export function conRegistro(colecciones: CollectionConfig[]): CollectionConfig[] {
  return colecciones.map((c) => {
    if (SIN_REGISTRO.has(c.slug)) return c;
    const etiquetas = etiquetasDeCampos(c.fields);
    const campoTitulo = c.admin?.useAsTitle;
    const trasGuardar: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
      const entrada = entradaDe({
        tipo: "coleccion",
        slug: c.slug,
        operacion: operation,
        antes: operation === "create" ? null : previousDoc,
        despues: doc,
        user: req.user,
        etiquetas,
        campoTitulo,
      });
      if (entrada) await escribir(req.payload, entrada);
      return doc;
    };
    const trasBorrar: CollectionAfterDeleteHook = async ({ doc, req }) => {
      const entrada = entradaDe({
        tipo: "coleccion",
        slug: c.slug,
        operacion: "delete",
        antes: doc,
        despues: null,
        user: req.user,
        etiquetas,
        campoTitulo,
      });
      if (entrada) await escribir(req.payload, entrada);
      return doc;
    };
    return {
      ...c,
      hooks: {
        ...c.hooks,
        afterChange: [...(c.hooks?.afterChange ?? []), trasGuardar],
        afterDelete: [...(c.hooks?.afterDelete ?? []), trasBorrar],
      },
    };
  });
}

/** Añade el registro a los globales: cada guardado con algún cambio. */
export function conRegistroGlobal(globales: GlobalConfig[]): GlobalConfig[] {
  return globales.map((g) => {
    const etiquetas = etiquetasDeCampos(g.fields);
    const trasGuardar: GlobalAfterChangeHook = async ({ doc, previousDoc, req }) => {
      const entrada = entradaDe({
        tipo: "global",
        slug: g.slug,
        operacion: "update",
        antes: previousDoc,
        despues: doc,
        user: req.user,
        etiquetas,
      });
      if (entrada) await escribir(req.payload, entrada);
      return doc;
    };
    return {
      ...g,
      hooks: { ...g.hooks, afterChange: [...(g.hooks?.afterChange ?? []), trasGuardar] },
    };
  });
}
