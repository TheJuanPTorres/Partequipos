import type {
  CollectionAfterChangeHook,
  CollectionBeforeValidateHook,
  PayloadRequest,
} from "payload";

import { componerEtiqueta } from "../../lib/repuestos/etiquetaTipo";
import { idDeRelacion } from "./marcaDelTipo";

/** Contexto que marca la actualización hecha por `etiquetasDeLosTipos` (evita bucles). */
export const CONTEXTO_ETIQUETA = "etiquetaDeTipoSincronizada";

async function nombreDeMarca(req: PayloadRequest, id: string | null): Promise<string | null> {
  if (!id) return null;
  const marca = await req.payload.findByID({
    collection: "marcas",
    id,
    depth: 0,
    disableErrors: true,
    select: { nombre: true },
    req,
  });
  return (marca as { nombre?: string } | null)?.nombre ?? null;
}

/**
 * Tipo de equipo: pone `etiqueta` («Nombre · Marca») SIEMPRE desde el servidor, con
 * el nombre y la marca de la petición o, si no vienen, los guardados.
 */
export const etiquetaDelTipo: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data) return data;
  const nombre = "nombre" in data ? data.nombre : (originalDoc as { nombre?: unknown })?.nombre;
  const idMarca = idDeRelacion(
    "marca" in data ? data.marca : (originalDoc as { marca?: unknown })?.marca,
  );
  const etiqueta = componerEtiqueta(nombre, await nombreDeMarca(req, idMarca));
  return etiqueta === null ? data : { ...data, etiqueta };
};

/**
 * Marca: si cambia su nombre, se rehace la `etiqueta` de todos sus tipos. Va con el
 * contexto `CONTEXTO_ETIQUETA` para que ese guardado no vuelva a lanzar el gancho.
 */
export const etiquetasDeLosTipos: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
  context,
}) => {
  if (context?.[CONTEXTO_ETIQUETA]) return doc;
  if (!previousDoc || previousDoc.nombre === doc.nombre) return doc;

  const tipos = await req.payload.find({
    collection: "tipos-equipo",
    where: { marca: { equals: doc.id } },
    depth: 0,
    limit: 0,
    select: { nombre: true },
    req,
  });
  for (const tipo of tipos.docs) {
    const etiqueta = componerEtiqueta((tipo as { nombre?: string }).nombre, doc.nombre);
    if (etiqueta === null) continue;
    await req.payload.update({
      collection: "tipos-equipo",
      id: tipo.id,
      data: { etiqueta },
      depth: 0,
      context: { [CONTEXTO_ETIQUETA]: true },
      req,
    });
  }
  return doc;
};
