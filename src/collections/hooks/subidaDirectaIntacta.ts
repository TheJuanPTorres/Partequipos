import { statSync } from "node:fs";

import type { CollectionBeforeChangeHook, CollectionBeforeOperationHook } from "payload";

/**
 * EL FICHERO QUE SUBIÓ EL NAVEGADOR NO SE VUELVE A SUBIR DESDE EL SERVIDOR.
 *
 * EL FALLO, leído en Payload 3.90.2 (y sigue igual en 3.94.2): al guardar una imagen WebP (o GIF
 * o AVIF), `uploads/generateFileData.js` la recodifica con sharp, porque las trata como «animables»,
 * y desde 3.90 borra en ese tramo la marca de subida directa (`delete file.clientUploadContext`).
 * Sin la marca, el almacenamiento (`plugin-cloud-storage`, `hooks/afterChange.js`) vuelve a subir
 * el fichero; pero en una subida directa el contenido está en un temporal y lo que sube es el
 * búfer de `req.file.data`, que está VACÍO. Resultado: el fichero del Blob queda en 0 bytes, con
 * el registro diciendo que mide y pesa lo normal. En el panel se reduce y se pasa a WebP casi toda
 * foto, así que era casi toda subida.
 *
 * EL ARREGLO, en dos ganchos de la colección:
 * - `anotarSubidaDirecta` (`beforeOperation`, antes de que Payload procese el fichero): guarda en
 *   `req.context` la marca y el tamaño REAL del fichero subido (el del temporal recién bajado).
 * - `conservarSubidaDirecta` (`beforeChange`, después de procesarlo y antes de que el
 *   almacenamiento decida): si la marca desapareció, la repone, y deja en el registro el tamaño
 *   real. Así no hay resubida y queda el fichero del navegador, intacto, como en 3.89.
 *
 * DEPENDE DE PAYLOAD: del orden `beforeOperation` → `generateFileData` → `beforeChange` →
 * `afterChange` del almacenamiento, y de que este mire `req.file.clientUploadContext`. Se revisa
 * en cada actualización; `panel:revision … imagenes` lo comprueba por efecto (bytes servidos).
 */
const CLAVE = "partequiposSubidaDirecta";

type Fichero = { clientUploadContext?: unknown; tempFilePath?: string } | undefined;
type Anotado = { marca: unknown; bytes: number | null };
type ConContexto = { context?: Record<string, unknown>; file?: Fichero };

/** Tamaño del temporal, o `null` si no se puede leer. */
function bytesDe(ruta: string | undefined): number | null {
  if (!ruta) return null;
  try {
    return statSync(ruta).size;
  } catch {
    return null;
  }
}

export function anotar(req: ConContexto): void {
  const file = req.file;
  if (!file?.clientUploadContext) return;
  req.context ??= {};
  req.context[CLAVE] = {
    marca: file.clientUploadContext,
    bytes: bytesDe(file.tempFilePath),
  } satisfies Anotado;
}

/** Repone la marca si falta. Devuelve el tamaño real anotado, o `null` si no había nada que hacer. */
export function conservar(req: ConContexto): number | null {
  const anotado = req.context?.[CLAVE] as Anotado | undefined;
  const file = req.file;
  if (!anotado || !file || file.clientUploadContext) return null;
  file.clientUploadContext = anotado.marca;
  return anotado.bytes;
}

export const anotarSubidaDirecta: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === "create" || operation === "update") anotar(req as unknown as ConContexto);
  return args;
};

export const conservarSubidaDirecta: CollectionBeforeChangeHook = ({ data, req }) => {
  const bytes = conservar(req as unknown as ConContexto);
  // El tamaño que calculó Payload es el de su recodificación, que ya no se sube.
  return typeof bytes === "number" && bytes > 0 ? { ...data, filesize: bytes } : data;
};
