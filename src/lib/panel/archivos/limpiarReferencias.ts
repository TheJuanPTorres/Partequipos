import { sql } from "@payloadcms/db-postgres";
import type {
  CollectionAfterDeleteHook,
  CollectionConfig,
  Endpoint,
  GlobalConfig,
  PayloadRequest,
} from "payload";

import { esPersonal } from "../../seguridad/acceso";
import { BLOQUES_DE_TEXTO, camposDeBloques, catalogo, usosDeArchivo } from "./consultaUsos";
import { quitarReferencias } from "./referencias";

/**
 * INTEGRIDAD AL ELIMINAR UN ARCHIVO (tanda 30, T1). Para TODA colección de subidas (imágenes,
 * vídeos, PDF, animaciones, fuentes y las que vengan):
 *
 * - Gancho `afterDelete`: quita del texto enriquecido (columnas `jsonb`, también las de los
 *   borradores) los nodos que apuntaban al archivo. Los campos con clave foránea ya los vacía
 *   Postgres (`ON DELETE SET NULL` / `CASCADE`). Va en la MISMA transacción que el borrado: si el
 *   borrado falla, el texto no se toca. Cubre el panel, la API y los scripts.
 * - `GET /api/<colección>/usos?ids=1,2`: dónde se usa cada archivo, para avisar ANTES de
 *   eliminarlo (`AvisoEliminarArchivo`). Solo el personal del panel, con su acceso.
 */

const NOMBRE_SEGURO = /^[a-z_][a-z0-9_]*$/;
const SLUG_SEGURO = /^[a-zA-Z0-9_-]+$/;
const MAX_IDS = 100;

type Db = {
  execute: (
    q: unknown,
  ) => Promise<{ rows?: Record<string, unknown>[] } | Record<string, unknown>[]>;
};

/** La conexión de la transacción de la petición (como `getTransaction` de `@payloadcms/drizzle`). */
async function conexion(req: PayloadRequest): Promise<Db> {
  const adaptador = req.payload.db as unknown as {
    drizzle: Db;
    sessions?: Record<string, { db?: Db } | undefined>;
  };
  const id = req.transactionID ? String(await req.transactionID) : null;
  return (id && adaptador.sessions?.[id]?.db) || adaptador.drizzle;
}

const filasDe = (r: Awaited<ReturnType<Db["execute"]>>) => (Array.isArray(r) ? r : (r.rows ?? []));

/**
 * Quita del texto enriquecido las referencias a los archivos. Devuelve cuántos nodos quitó.
 * `req`: la petición del borrado (su transacción).
 */
export async function limpiarReferenciasDeTexto(
  req: PayloadRequest,
  slug: string,
  ids: number[],
): Promise<number> {
  const validos = ids.filter((n) => Number.isInteger(n) && n > 0);
  if (!validos.length || !SLUG_SEGURO.test(slug)) return 0;
  const bloques = camposDeBloques(BLOQUES_DE_TEXTO, slug);
  const objetivo = { slug, ids: new Set(validos), bloques };
  const lista = `[${validos.join(",")}]`;
  const rutas = [
    `$.** ? (@.relationTo == "${slug}")`,
    ...bloques
      .filter((b) => SLUG_SEGURO.test(b.bloque))
      .map((b) => `$.** ? (@.blockType == "${b.bloque}")`),
  ];
  const db = await conexion(req);
  const { json } = await catalogo(req.payload);
  let total = 0;
  for (const col of json) {
    if (!NOMBRE_SEGURO.test(col.tabla) || !NOMBRE_SEGURO.test(col.columna)) continue;
    // Candidatas con el índice de texto del propio JSON; el filtro exacto lo hace `quitarReferencias`.
    const donde = rutas
      .map((r) => `jsonb_path_exists("${col.columna}", '${r}'::jsonpath)`)
      .join(" OR ");
    const candidatas = filasDe(
      await db.execute(
        sql.raw(
          `SELECT "id"::text AS id, "${col.columna}" AS valor FROM "${col.tabla}" WHERE (${donde}) AND "${col.columna}"::text ~ '${validos.map((n) => `\\m${n}\\M`).join("|")}'`,
        ),
      ),
    );
    for (const f of candidatas) {
      const { valor, quitadas } = quitarReferencias(f.valor, objetivo);
      if (!quitadas) continue;
      await db.execute(
        sql`UPDATE ${sql.identifier(col.tabla)} SET ${sql.identifier(col.columna)} = ${JSON.stringify(valor)}::jsonb WHERE "id"::text = ${String(f.id)}`,
      );
      total += quitadas;
      console.error(
        `[archivos] ${slug} ${lista} eliminado: ${quitadas} referencia(s) quitada(s) del texto en ${col.tabla}.${col.columna} (fila ${String(f.id)}).`,
      );
    }
  }
  return total;
}

const trasEliminar =
  (slug: string): CollectionAfterDeleteHook =>
  async ({ id, req }) => {
    const n = Number(id);
    if (Number.isInteger(n)) await limpiarReferenciasDeTexto(req, slug, [n]);
  };

const sinCache = { "cache-control": "no-store" };

function endpointUsos(slug: string): Endpoint {
  return {
    path: "/usos",
    method: "get",
    handler: async (req) => {
      if (!esPersonal(req.user)) {
        return Response.json({ error: "Sin permiso." }, { status: 403, headers: sinCache });
      }
      const texto = new URL(req.url ?? "http://x").searchParams.get("ids") ?? "";
      const ids = [...new Set(texto.split(",").map(Number))]
        .filter((n) => Number.isInteger(n) && n > 0)
        .slice(0, MAX_IDS);
      if (!ids.length) {
        return Response.json({ error: "Sin archivos." }, { status: 400, headers: sinCache });
      }
      const resultado: Record<string, Awaited<ReturnType<typeof usosDeArchivo>> | null> = {};
      await Promise.all(
        ids.map(async (id) => {
          try {
            resultado[id] = await usosDeArchivo(req, slug, id);
          } catch (error) {
            console.error(`[archivos] no se pudo consultar dónde se usa ${slug} ${id}:`, error);
            resultado[id] = null;
          }
        }),
      );
      return Response.json({ usos: resultado }, { headers: sinCache });
    },
  };
}

/** Las colecciones de subidas reciben el gancho y el endpoint; las demás no cambian. */
export function conIntegridadDeArchivos(colecciones: CollectionConfig[]): CollectionConfig[] {
  return colecciones.map((c) =>
    c.upload
      ? {
          ...c,
          hooks: {
            ...c.hooks,
            afterDelete: [...(c.hooks?.afterDelete ?? []), trasEliminar(c.slug)],
          },
          endpoints: [...(c.endpoints || []), endpointUsos(c.slug)],
        }
      : c,
  );
}

/** El componente que vacía, en el formulario abierto, el campo de un archivo recién eliminado. */
export const LIMPIAR_FORMULARIO = "/components/admin/archivos/LimpiarArchivoEliminado";

/** En cada ficha (y en sus cajones), antes de los botones del documento. */
export function conLimpiezaDeFormularios(colecciones: CollectionConfig[]): CollectionConfig[] {
  return colecciones.map((c) => ({
    ...c,
    admin: {
      ...c.admin,
      components: {
        ...c.admin?.components,
        edit: {
          ...c.admin?.components?.edit,
          beforeDocumentControls: [
            ...(c.admin?.components?.edit?.beforeDocumentControls ?? []),
            LIMPIAR_FORMULARIO,
          ],
        },
      },
    },
  }));
}

/** Lo mismo en cada parte del sitio (globales). */
export function conLimpiezaDeFormulariosGlobal(globales: GlobalConfig[]): GlobalConfig[] {
  return globales.map((g) => ({
    ...g,
    admin: {
      ...g.admin,
      components: {
        ...g.admin?.components,
        elements: {
          ...g.admin?.components?.elements,
          beforeDocumentControls: [
            ...(g.admin?.components?.elements?.beforeDocumentControls ?? []),
            LIMPIAR_FORMULARIO,
          ],
        },
      },
    },
  }));
}
