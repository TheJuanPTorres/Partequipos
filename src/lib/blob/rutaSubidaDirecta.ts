import {
  resolveSignedURLKey,
  verifyClientUploadReceiptForFileKey,
} from "@payloadcms/plugin-cloud-storage/utilities";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import {
  APIError,
  Forbidden,
  type CollectionSlug,
  type Config,
  type PayloadHandler,
  type PayloadRequest,
  type Plugin,
} from "payload";
import { assertClientUploadAccess, assertClientUploadAllowed } from "payload/internal";

import { permisoDeSubida } from "./subidaDirecta";

/**
 * RUTA DE LA SUBIDA DIRECTA, ENDURECIDA (§10.39).
 *
 * El adaptador `@payloadcms/storage-vercel-blob` registra
 * `POST /api/vercel-blob-client-upload-route`, que firma el permiso con el que
 * el navegador sube al Blob. Este plugin, que va DESPUÉS del adaptador en
 * `plugins`, cambia el manejador de esa ruta por este.
 *
 * DESDE PAYLOAD 3.90 LA SUBIDA DIRECTA VA EN DOS PASOS, y Payload rechaza el
 * documento («A verified client upload reference is required.») si no llega
 * con un RECIBO firmado por el servidor:
 *
 * 1. `?issue-client-upload=1`: el navegador pide el recibo. El servidor decide
 *    el nombre final y la carpeta (un identificador nuevo, `_objectKey`) y los
 *    firma. Aquí se usa la utilidad del propio Payload (`resolveSignedURLKey`).
 * 2. El permiso de Vercel (`handleUpload`): solo se firma para la ruta EXACTA
 *    que dice el recibo (`verifyClientUploadReceiptForFileKey`).
 *
 * Lo que este manejador añade o cambia respecto al del adaptador 3.90:
 *
 * - Solo colecciones de `REGLAS_SUBIDA_DIRECTA`, con su tipo y su TOPE de
 *   tamaño, que comprueba Vercel al subir (`allowedContentTypes`,
 *   `maximumSizeInBytes`). El adaptador no pone tope.
 * - NUNCA se sobrescribe. El adaptador 3.90 autoriza sobrescribir el fichero
 *   de un documento existente con el mismo nombre; aquí cada fichero es
 *   inmutable (§10.32: sobrescribir deja el CDN sirviendo el anterior). Por eso
 *   el paso 1 no se delega en el adaptador.
 * - Un nombre simple, sin carpetas, y sin prefijo elegido por el cliente.
 * - Sesión y permiso de CREAR en la colección (sin crear, no se sube).
 *
 * Lo que el permiso NO garantiza —que el contenido sea de verdad un PDF— lo
 * comprueban después los ganchos de formato, que leen el fichero subido.
 */
export const RUTA_SUBIDA_DIRECTA = "/vercel-blob-client-upload-route";

const UN_ANO = 60 * 60 * 24 * 365;

/** Lo que se toma de Payload; las pruebas lo sustituyen para no necesitar base ni secreto. */
export type UtilidadesDeRecibo = {
  comprobarAcceso: typeof assertClientUploadAccess;
  comprobarTipo: typeof assertClientUploadAllowed;
  emitir: typeof resolveSignedURLKey;
  verificar: typeof verifyClientUploadReceiptForFileKey;
};

const DE_PAYLOAD: UtilidadesDeRecibo = {
  comprobarAcceso: assertClientUploadAccess,
  comprobarTipo: assertClientUploadAllowed,
  emitir: resolveSignedURLKey,
  verificar: verifyClientUploadReceiptForFileKey,
};

/** Último segmento de una ruta del almacén (`<carpeta>/<nombre>`). */
const nombreBase = (ruta: string) => ruta.slice(ruta.lastIndexOf("/") + 1);

async function puedeCrear(req: PayloadRequest, coleccion: string): Promise<boolean> {
  const crear = req.payload.collections[coleccion as CollectionSlug]?.config.access?.create;
  return typeof crear === "function" ? Boolean(await crear({ req, data: {} })) : false;
}

export function rutaSubidaDirecta(
  token: string,
  utilidades: UtilidadesDeRecibo = DE_PAYLOAD,
): PayloadHandler {
  return async (req) => {
    if (!req.user) throw new Forbidden(req.t);
    const cuerpo = ((await req.json?.()) ?? {}) as Record<string, unknown>;
    try {
      // --- Paso 1: el recibo --------------------------------------------------
      if (req.searchParams?.get("issue-client-upload") === "1") {
        const { collectionSlug, docPrefix, filename, mimeType } = cuerpo;
        if (
          typeof collectionSlug !== "string" ||
          typeof filename !== "string" ||
          typeof mimeType !== "string" ||
          (docPrefix !== undefined && docPrefix !== null && docPrefix !== "")
        ) {
          throw new APIError("Petición de subida no válida.", 400);
        }
        const permiso = permisoDeSubida(collectionSlug, filename);
        if (!permiso.ok) throw new APIError(permiso.motivo, 400);
        if (!permiso.allowedContentTypes.includes(mimeType)) {
          throw new APIError("tipo de fichero no permitido", 400);
        }
        if (!(await puedeCrear(req, collectionSlug))) throw new Forbidden(req.t);
        await utilidades.comprobarAcceso({ collectionSlug, req });
        utilidades.comprobarTipo({
          collection: req.payload.collections[collectionSlug as CollectionSlug]?.config,
          filename,
          mimeType,
        });
        // Siempre carpeta nueva: nunca la ruta de un fichero que ya existe.
        const emitido = await utilidades.emitir({
          collectionPrefix: "",
          collectionSlug,
          filename,
          req,
          useCompositePrefixes: false,
        });
        return Response.json({
          clientUploadContext: emitido.clientUploadContext,
          filename: emitido.sanitizedFilename,
          pathname: emitido.fileKey,
        });
      }

      // --- Paso 2: el permiso de Vercel, solo para la ruta del recibo -----------
      const respuesta = await handleUpload({
        body: cuerpo as unknown as HandleUploadBody,
        request: req as unknown as Request,
        token,
        onBeforeGenerateToken: async (ruta, carga) => {
          let datos: { collectionSlug?: unknown; signedReceipt?: unknown };
          try {
            datos = JSON.parse(carga ?? "") as typeof datos;
          } catch {
            datos = {};
          }
          const { collectionSlug, signedReceipt } = datos ?? {};
          if (typeof collectionSlug !== "string" || typeof signedReceipt !== "string") {
            throw new APIError("Falta el recibo de la subida.", 400);
          }
          const permiso = permisoDeSubida(collectionSlug, nombreBase(ruta));
          if (!permiso.ok) throw new APIError(permiso.motivo, 400);
          if (!(await puedeCrear(req, collectionSlug))) throw new Forbidden(req.t);
          await utilidades.comprobarAcceso({ collectionSlug, req });
          // Lanza si el recibo no es nuestro, caducó o no es para ESTA ruta.
          utilidades.verificar({
            collectionPrefix: "",
            collectionSlug,
            expectedFileKey: ruta,
            req,
            signedReceipt,
            useCompositePrefixes: false,
          });
          return {
            allowedContentTypes: permiso.allowedContentTypes,
            maximumSizeInBytes: permiso.maximumSizeInBytes,
            // La carpeta del recibo ya hace única la ruta, y el nombre tiene que
            // ser el del recibo: con sufijo, Payload rechazaría el documento.
            addRandomSuffix: false,
            allowOverwrite: false,
            cacheControlMaxAge: UN_ANO,
          };
        },
        // Vercel avisa al terminar solo si la URL es pública; no hace falta:
        // el formulario del panel guarda el documento después.
        onUploadCompleted: async () => {},
      });
      return Response.json(respuesta);
    } catch (error) {
      console.error(
        "[subida-directa] permiso denegado:",
        error instanceof Error ? error.message : error,
      );
      if (error instanceof APIError) throw error;
      throw new APIError("No se pudo autorizar la subida.", 400);
    }
  };
}

/** El manejador del navegador del adaptador, y el nuestro (con el aviso previo). */
export const MANEJADOR_ADAPTADOR =
  "@payloadcms/storage-vercel-blob/client#VercelBlobClientUploadHandler";
export const MANEJADOR_PROPIO = "/components/admin/ManejadorSubidaDirecta#ManejadorSubidaDirecta";

/**
 * Plugin, DESPUÉS del adaptador en `plugins`: sustituye su ruta del permiso
 * por la endurecida y su manejador del navegador por el nuestro. Si una
 * actualización de Payload cambia cualquiera de los dos nombres, la prueba
 * `rutaSubidaDirecta.test.ts` falla (decisión de dirección).
 */
export const endurecerSubidaDirecta =
  (token: string): Plugin =>
  (config: Config): Config => ({
    ...config,
    endpoints: (config.endpoints ?? []).map((e) =>
      e.path?.startsWith(RUTA_SUBIDA_DIRECTA) ? { ...e, handler: rutaSubidaDirecta(token) } : e,
    ),
    admin: {
      ...config.admin,
      components: {
        ...config.admin?.components,
        providers: (config.admin?.components?.providers ?? []).map((p) =>
          typeof p === "object" && p !== null && "path" in p && p.path === MANEJADOR_ADAPTADOR
            ? { ...p, path: MANEJADOR_PROPIO }
            : p,
        ),
      },
      dependencies: {
        ...config.admin?.dependencies,
        [MANEJADOR_PROPIO]: { type: "function", path: MANEJADOR_PROPIO },
      },
    },
  });
