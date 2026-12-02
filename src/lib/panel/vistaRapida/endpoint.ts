import type { CollectionConfig, CollectionSlug, Endpoint, PayloadRequest } from "payload";

import { segmentoDeTipo } from "../../repuestos/anidado";
import { esPersonal } from "../../seguridad/acceso";
import { rutaEnElSitio } from "../verEnElSitio";
import { VISTAS_RAPIDAS, vistaRapidaDe } from "./definicion";

/**
 * EL SERVIDOR DE LA VISTA RÁPIDA (tanda 28 t1): `GET /api/<colección>/<id>/vista-rapida/`.
 *
 * - Solo para el personal del panel, y CON su acceso (`overrideAccess: false`): lo que no puede
 *   leer, no sale; tampoco en los recuentos de «cuántos cuelgan».
 * - Se pide al abrir la ventana: la lista no precarga nada por fila.
 * - Solo lee. La respuesta no se guarda en caché.
 */
export const RUTA_VISTA_RAPIDA = "/:id/vista-rapida";

const sinCache = { "cache-control": "no-store" };

async function contar(
  req: PayloadRequest,
  coleccion: string,
  campo: string,
  id: number,
): Promise<number | null> {
  try {
    const { totalDocs } = await req.payload.count({
      collection: coleccion as CollectionSlug,
      where: { [campo]: { equals: id } },
      overrideAccess: false,
      req,
    });
    return totalDocs;
  } catch {
    // Sin permiso sobre la colección hija, o la colección ya no existe: el dato no sale.
    return null;
  }
}

/** La dirección pública, con las relaciones que falten buscadas por la API local. */
async function rutaPublica(req: PayloadRequest, coleccion: string, doc: Record<string, unknown>) {
  try {
    return await rutaEnElSitio(coleccion as CollectionSlug, doc, async (c, id) => {
      const d = (await req.payload.findByID({
        collection: c,
        id,
        depth: 0,
        disableErrors: true,
        // También con el acceso de quien pregunta.
        overrideAccess: false,
        req,
      })) as { slug?: unknown; slugPadre?: unknown } | null;
      if (!d || typeof d.slug !== "string" || !d.slug) return null;
      return segmentoDeTipo({
        slug: d.slug,
        slugPadre: typeof d.slugPadre === "string" ? d.slugPadre : null,
      });
    });
  } catch {
    return null;
  }
}

function endpointVistaRapida(coleccion: string): Endpoint {
  return {
    path: RUTA_VISTA_RAPIDA,
    method: "get",
    handler: async (req) => {
      if (!esPersonal(req.user)) {
        return Response.json({ error: "Sin permiso." }, { status: 403, headers: sinCache });
      }
      const id = Number(req.routeParams?.id);
      if (!Number.isInteger(id) || id <= 0) {
        return Response.json({ error: "Elemento no válido." }, { status: 400, headers: sinCache });
      }
      let doc: Record<string, unknown> | null = null;
      try {
        doc = (await req.payload.findByID({
          collection: coleccion as CollectionSlug,
          id,
          depth: 1,
          // Como en la lista del panel: el último guardado, también si es un borrador.
          draft: true,
          overrideAccess: false,
          req,
        })) as unknown as Record<string, unknown>;
      } catch {
        doc = null;
      }
      if (!doc) {
        return Response.json(
          { error: "No se encontró el elemento." },
          { status: 404, headers: sinCache },
        );
      }
      const cuelgan = VISTAS_RAPIDAS[coleccion]?.cuelgan ?? [];
      const [recuentos, publica] = await Promise.all([
        Promise.all(cuelgan.map((c) => contar(req, c.coleccion, c.campo, id))),
        rutaPublica(req, coleccion, doc),
      ]);
      const cuentas: Record<string, number> = {};
      cuelgan.forEach((c, i) => {
        const n = recuentos[i];
        if (typeof n === "number") cuentas[c.etiqueta] = n;
      });
      const vista = vistaRapidaDe(doc, coleccion, {
        rutaAdmin: req.payload.config.routes.admin,
        cuentas,
        rutaPublica: publica,
      });
      if (!vista) {
        return Response.json(
          { error: "No se encontró el elemento." },
          { status: 404, headers: sinCache },
        );
      }
      return Response.json({ vista }, { headers: sinCache });
    },
  };
}

/** Añade el endpoint a las colecciones que tienen vista rápida (`definicion.ts`). */
export function conVistaRapida(colecciones: CollectionConfig[]): CollectionConfig[] {
  return colecciones.map((c) =>
    VISTAS_RAPIDAS[c.slug]
      ? { ...c, endpoints: [...(c.endpoints || []), endpointVistaRapida(c.slug)] }
      : c,
  );
}
