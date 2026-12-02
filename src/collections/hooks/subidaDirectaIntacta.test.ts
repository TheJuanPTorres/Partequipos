import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { anotar, conservar, conservarSubidaDirecta } from "./subidaDirectaIntacta";

/*
 * Reproduce, sin red, lo que le pasa a una imagen WebP subida por subida directa en Payload 3.90:
 * el fichero está en un temporal, `req.file.data` va vacío y Payload borra la marca al recodificar.
 */
const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "subida-directa-"));
after(() => fs.rmSync(carpeta, { recursive: true, force: true }));

const MARCA = { _objectKey: "0b6f6f0e-1111-4222-8333-444455556666", prefix: "" };

function subida(bytes: number) {
  const tempFilePath = path.join(carpeta, `foto-${bytes}.webp`);
  fs.writeFileSync(tempFilePath, Buffer.alloc(bytes, 7));
  const file = {
    name: "foto.webp",
    data: Buffer.alloc(0),
    mimetype: "image/webp",
    size: bytes,
    clientUploadContext: MARCA as unknown,
    tempFilePath,
  };
  return { req: { file, context: undefined as Record<string, unknown> | undefined }, file };
}

/** Lo que hace `generateFileData` de Payload 3.90 con una imagen «animable». */
function comoPayload(file: { clientUploadContext?: unknown; tempFilePath: string }) {
  fs.writeFileSync(file.tempFilePath, Buffer.alloc(123, 9)); // su recodificación, de otro tamaño
  delete file.clientUploadContext;
}

/**
 * ¿Volvería el almacenamiento a subir el fichero, y con qué? La misma regla que
 * `plugin-cloud-storage` 3.90 (`utilities/getIncomingFiles.js` y `hooks/afterChange.js`, que el
 * paquete no exporta): sube `req.file.data` de todo fichero SIN marca de subida directa.
 */
function resubidas(req: { file: { data: Buffer; clientUploadContext?: unknown } }) {
  const files = [{ buffer: req.file.data, clientUploadContext: req.file.clientUploadContext }];
  return files.filter((f) => !f.clientUploadContext);
}

describe("subida directa: el fichero del navegador queda intacto", () => {
  it("EL FALLO, sin el arreglo: el almacenamiento resubiría un búfer vacío", () => {
    const { req, file } = subida(4000);
    comoPayload(file);
    const otra = resubidas(req);
    assert.equal(otra.length, 1);
    assert.equal(otra[0]!.buffer.length, 0, "se subirían 0 bytes encima del fichero");
  });

  it("con el arreglo no hay resubida, y el tamaño guardado es el del fichero subido", () => {
    const { req, file } = subida(4000);
    anotar(req);
    comoPayload(file);
    const bytes = conservar(req);
    assert.equal(bytes, 4000);
    assert.deepEqual(file.clientUploadContext, MARCA);
    assert.equal(resubidas(req).length, 0);
  });

  it("el gancho deja en el registro el tamaño real, no el de la recodificación", async () => {
    const { req, file } = subida(180_842);
    anotar(req);
    comoPayload(file);
    const data = await conservarSubidaDirecta({
      data: { filesize: 123, alt: "x" },
      req,
    } as unknown as Parameters<typeof conservarSubidaDirecta>[0]);
    assert.deepEqual(data, { filesize: 180_842, alt: "x" });
  });

  it("si Payload no tocó la marca, no cambia nada (PNG, PDF, vídeo)", async () => {
    const { req, file } = subida(70);
    anotar(req);
    assert.equal(conservar(req), null);
    assert.deepEqual(file.clientUploadContext, MARCA);
    const data = await conservarSubidaDirecta({
      data: { filesize: 70 },
      req,
    } as unknown as Parameters<typeof conservarSubidaDirecta>[0]);
    assert.deepEqual(data, { filesize: 70 });
  });

  it("una subida por función (con su contenido en memoria) no se anota ni se toca", () => {
    const req = {
      file: { name: "a.png", data: Buffer.from([1, 2, 3]) } as {
        clientUploadContext?: unknown;
        tempFilePath?: string;
      },
      context: undefined as Record<string, unknown> | undefined,
    };
    anotar(req);
    assert.equal(req.context, undefined);
    assert.equal(conservar(req), null);
    assert.equal(req.file.clientUploadContext, undefined);
  });
});
