"use client";

import { createClientUploadHandler } from "@payloadcms/plugin-cloud-storage/client";
import { toast } from "@payloadcms/ui";
import { upload } from "@vercel/blob/client";
import { formatAdminURL } from "payload/shared";

import { avisoAntesDeSubir } from "@/lib/blob/subidaDirecta";
import { avisoDeOriginalPesado, avisoDeTope } from "@/lib/media/reducirImagen";

import { reducirEnNavegador } from "./reducirEnNavegador";

/**
 * MANEJADOR DE LA SUBIDA DIRECTA EN EL NAVEGADOR (CLAUDE.md §10.39).
 *
 * Es el `VercelBlobClientUploadHandler` del adaptador con UNA cosa más:
 * ANTES de pedir el permiso comprueba tipo y tamaño con las reglas de la
 * colección y, si no valen, lanza nuestro aviso en español. El formulario del
 * panel lo enseña en un aviso (`errorToast`) y no se sube nada. Sin esto, el
 * aviso lo daba Vercel, en inglés y después de empezar a subir.
 *
 * IMÁGENES (dirección, 2026-11-20): antes de subir, una imagen se reduce sola a 3840 px de ancho
 * como mucho (sin ampliar nunca) y pasa a WebP (`reducirEnNavegador`). El tope de 15 MB se mira
 * DESPUÉS de reducir, así que una foto de cámara de 25 MB ya se puede subir; si el original pesaba
 * demasiado, además se avisa (sin impedir la subida). El servidor comprueba después el contenido
 * y el tamaño reales, como siempre.
 *
 * DESDE PAYLOAD 3.90 LA SUBIDA VA EN DOS PASOS (ver `rutaSubidaDirecta.ts`): primero se pide al
 * servidor el RECIBO, que trae el nombre final y la ruta donde subir, y después se sube a esa
 * ruta exacta. El recibo vuelve al formulario: sin él, Payload rechaza el documento al guardar.
 *
 * Lo pone en su sitio `endurecerSubidaDirecta` (sustituye al del adaptador).
 */
export const ManejadorSubidaDirecta = createClientUploadHandler({
  handler: async ({
    apiRoute,
    collectionSlug,
    file: elegido,
    serverHandlerPath,
    serverURL,
    updateFilename,
  }) => {
    let file = elegido;
    if (collectionSlug === "media") {
      // Tipo y nombre, antes de abrirla; el peso se mira con lo que se vaya a subir.
      const previo = avisoAntesDeSubir(collectionSlug, {
        name: file.name,
        type: file.type,
        size: 0,
      });
      const tope = previo ?? avisoDeTope(file);
      if (tope) throw new Error(tope);
      const reducida = await reducirEnNavegador(file);
      file = reducida.file;
      const pesado = avisoDeOriginalPesado(
        { name: elegido.name, size: elegido.size, medidas: reducida.original },
        { size: file.size, medidas: reducida.subida, type: file.type, cambiada: reducida.cambiada },
      );
      const aviso = avisoAntesDeSubir(collectionSlug, file);
      if (aviso) throw new Error(aviso);
      if (pesado) toast.warning(pesado, { duration: 12000 });
    } else {
      const aviso = avisoAntesDeSubir(collectionSlug, file);
      if (aviso) throw new Error(aviso);
    }

    const ruta = formatAdminURL({ apiRoute, path: serverHandlerPath, serverURL });
    // Paso 1: el recibo, con el nombre del fichero que de verdad se sube (ya reducido).
    const emitido = await fetch(`${ruta}?issue-client-upload=1`, {
      body: JSON.stringify({ collectionSlug, filename: file.name, mimeType: file.type }),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
    if (!emitido.ok) {
      throw new Error("No se pudo preparar la subida. Recarga la página e inténtalo de nuevo.");
    }
    const { clientUploadContext, filename, pathname } = (await emitido.json()) as {
      clientUploadContext: { prefix?: string; signedReceipt: string };
      filename: string;
      pathname: string;
    };
    // El nombre que se guarda es el que decidió el servidor: el del recibo.
    updateFilename(filename);
    // Paso 2: la subida, a la ruta exacta del recibo.
    await upload(pathname, file, {
      access: "public",
      clientPayload: JSON.stringify({
        collectionSlug,
        mimeType: file.type,
        signedReceipt: clientUploadContext.signedReceipt,
      }),
      contentType: file.type,
      handleUploadUrl: ruta,
    });
    return { prefix: clientUploadContext.prefix, signedReceipt: clientUploadContext.signedReceipt };
  },
});
