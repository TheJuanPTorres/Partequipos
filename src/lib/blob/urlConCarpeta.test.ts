import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import type { Config } from "payload";

/**
 * GUARDARRAÍL (2026-12-03, fallo en el sitio publicado): desde Payload 3.90 una
 * subida directa se guarda en el Blob dentro de una carpeta propia, que el
 * documento lleva en `_objectKey`. La `url` del documento la calcula un gancho
 * del adaptador con el nombre del fichero Y esa carpeta. Si una consulta no
 * pide `_objectKey`, el gancho no la ve y devuelve la URL sin carpeta: un 404
 * solo en los ficheros nuevos, sin ningún error.
 *
 * Esta prueba usa el gancho REAL del adaptador, con la misma configuración que
 * `payload.config.ts`, y fija las tres cosas de las que depende el arreglo:
 * que la carpeta sale de `_objectKey`, que sin ese campo la URL pierde la
 * carpeta (por eso todo `select` lo pide: `selectConFilename.test.ts`) y que un
 * fichero antiguo, sin carpeta, sigue en la raíz.
 */
const ALMACEN = "abc123def456";
const TOKEN = `vercel_blob_rw_${ALMACEN}_xyz789`;
const BASE = `https://${ALMACEN}.public.blob.vercel-storage.com`;
const CARPETA = "11111111-2222-3333-4444-555555555555";

type Gancho = (args: {
  data: Record<string, unknown>;
  value: unknown;
}) => Promise<unknown> | unknown;

async function ganchoDeUrl(coleccion: string): Promise<Gancho> {
  const config = await vercelBlobStorage({
    enabled: true,
    clientUploads: true,
    addRandomSuffix: true,
    collections: { [coleccion]: { disablePayloadAccessControl: true } },
    token: TOKEN,
  })({ collections: [{ slug: coleccion, upload: true, fields: [] }] } as unknown as Config);
  const campos = (config.collections?.[0]?.fields ?? []) as {
    name?: string;
    hooks?: { afterRead?: Gancho[] };
  }[];
  assert.ok(
    campos.some((c) => c.name === "_objectKey"),
    "el adaptador ya no añade el campo `_objectKey`: revisar cómo guarda la carpeta",
  );
  const gancho = campos.find((c) => c.name === "url")?.hooks?.afterRead?.[0];
  assert.equal(typeof gancho, "function", "el adaptador ya no calcula `url` con un gancho");
  return gancho as Gancho;
}

describe("URL de un fichero del Blob: con carpeta (subida directa) y sin ella (antiguo)", () => {
  for (const coleccion of ["media", "documentos", "videos"]) {
    it(`${coleccion}: un fichero con carpeta lleva la carpeta en la URL`, async () => {
      const gancho = await ganchoDeUrl(coleccion);
      const url = await gancho({
        data: { filename: "foto nueva.webp", _objectKey: CARPETA },
        value: null,
      });
      assert.equal(url, `${BASE}/${CARPETA}/foto%20nueva.webp`);
    });

    it(`${coleccion}: un fichero antiguo, sin carpeta, sigue en la raíz`, async () => {
      const gancho = await ganchoDeUrl(coleccion);
      for (const sinCarpeta of [{}, { _objectKey: null }, { _objectKey: "" }]) {
        const url = await gancho({
          data: { filename: "foto-vieja.png", ...sinCarpeta },
          value: null,
        });
        assert.equal(url, `${BASE}/foto-vieja.png`);
      }
    });
  }

  it("el fallo: lo que devuelve un `select` sin `_objectKey` pierde la carpeta", async () => {
    const gancho = await ganchoDeUrl("media");
    // Un `select: { url: true, filename: true }` entrega al gancho solo esos campos.
    const url = await gancho({ data: { filename: "foto nueva.webp" }, value: null });
    assert.equal(url, `${BASE}/foto%20nueva.webp`, "sin `_objectKey`, la URL no lleva la carpeta");
    assert.notEqual(url, `${BASE}/${CARPETA}/foto%20nueva.webp`);
  });
});
