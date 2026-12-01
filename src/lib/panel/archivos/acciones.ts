import type { CollectionConfig, CollectionSlug, Endpoint, Field } from "payload";

import { esPersonal } from "../../seguridad/acceso";
import { CAMPO_ACCIONES } from "./columna";
import { usosDeArchivo } from "./consultaUsos";
import { vistaPreviaDe } from "./vistaPrevia";

/**
 * ACCIONES DE CADA ARCHIVO en las listas de «Fotos y archivos» (tanda 27 t5): una columna
 * «Acciones» con el botón «Vista previa» (y los que vengan: «Copiar dirección»), también en el
 * selector «Elegir existente» de los campos de subida, que pinta la misma lista.
 *
 * Se aplica por fuera en `payload.config.ts` (`conAccionesDeArchivo`), como `conListados`: la
 * colección no se toca. Añade a cada una:
 * - el campo `ui` `acciones` (sin esquema), con su celda `CeldaAcciones`;
 * - la columna al final de las de por defecto, y el componente que la activa a quien ya tenía
 *   sus columnas guardadas (Payload deja apagada una columna nueva en ese caso);
 * - `GET /api/<colección>/:id/vista-previa`: los datos del archivo y dónde se usa, solo para el
 *   personal del panel.
 */

export const COLECCIONES_DE_ARCHIVOS = ["media", "documentos", "videos", "fuentes"] as const;

export { CAMPO_ACCIONES };
export const CELDA_ACCIONES = "/components/admin/archivos/CeldaAcciones";
export const COLUMNA_SIEMPRE = "/components/admin/archivos/ColumnaAccionesSiempre";
export const RUTA_VISTA_PREVIA = "/:id/vista-previa";

const campoAcciones: Field = {
  name: CAMPO_ACCIONES,
  type: "ui",
  label: "Acciones",
  admin: {
    components: { Field: "/components/admin/Nada", Cell: CELDA_ACCIONES },
  },
};

const sinCache = { "cache-control": "no-store" };

function endpointVistaPrevia(coleccion: string): Endpoint {
  return {
    path: RUTA_VISTA_PREVIA,
    method: "get",
    handler: async (req) => {
      if (!esPersonal(req.user)) {
        return Response.json({ error: "Sin permiso." }, { status: 403, headers: sinCache });
      }
      const id = Number(req.routeParams?.id);
      if (!Number.isInteger(id) || id <= 0) {
        return Response.json({ error: "Archivo no válido." }, { status: 400, headers: sinCache });
      }
      let doc: Record<string, unknown> | null = null;
      try {
        doc = (await req.payload.findByID({
          collection: coleccion as CollectionSlug,
          id,
          // 1: las «Páginas como imágenes» del PDF y el póster del vídeo.
          depth: 1,
          overrideAccess: false,
          req,
        })) as unknown as Record<string, unknown>;
      } catch {
        doc = null;
      }
      const vista = doc ? vistaPreviaDe(doc, coleccion, req.payload.config.routes.admin) : null;
      if (!vista) {
        return Response.json(
          { error: "No se encontró el archivo." },
          { status: 404, headers: sinCache },
        );
      }
      try {
        const usos = await usosDeArchivo(req, coleccion, id);
        return Response.json({ vista, ...usos }, { headers: sinCache });
      } catch (error) {
        console.error(
          `[vista previa] no se pudo consultar dónde se usa ${coleccion} ${id}:`,
          error,
        );
        // El archivo se ve igual; «Dónde se usa» dice que no se pudo consultar.
        return Response.json({ vista, usos: null, hayMas: false }, { headers: sinCache });
      }
    },
  };
}

export function conAccionesDeArchivo(colecciones: CollectionConfig[]): CollectionConfig[] {
  const slugs = new Set<string>(COLECCIONES_DE_ARCHIVOS);
  return colecciones.map((c) => {
    if (!slugs.has(c.slug)) return c;
    const columnas = c.admin?.defaultColumns;
    return {
      ...c,
      admin: {
        ...c.admin,
        // Sin columnas por defecto, Payload elige las cuatro primeras: no se le imponen otras.
        ...(columnas?.length
          ? { defaultColumns: [...columnas.filter((n) => n !== CAMPO_ACCIONES), CAMPO_ACCIONES] }
          : {}),
        components: {
          ...c.admin?.components,
          beforeListTable: [...(c.admin?.components?.beforeListTable ?? []), COLUMNA_SIEMPRE],
        },
      },
      endpoints: [...(c.endpoints || []), endpointVistaPrevia(c.slug)],
      fields: [...c.fields, campoAcciones],
    };
  });
}
