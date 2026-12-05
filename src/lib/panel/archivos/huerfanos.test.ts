import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  aCsv,
  documentosEnUso,
  nombresEnTexto,
  rutasEscritas,
  veredictoDocumento,
  veredictoFichero,
  type DocumentoArchivo,
  type Uso,
} from "./huerfanos";

const ahora = new Date("2026-12-04T12:00:00Z");
const viejo = new Date("2026-01-01T00:00:00Z");
const doc = (tabla: string, id: number): DocumentoArchivo => ({
  tabla,
  id,
  rutas: [],
  creado: viejo,
});

describe("documentosEnUso", () => {
  it("cuenta el uso actual y sigue las cadenas solo desde un documento en uso", () => {
    const docs = [doc("documentos", 1), doc("media", 10), doc("documentos", 2), doc("media", 20)];
    const usos = new Map<string, Uso[]>([
      ["documentos:1", [{ tipo: "actual", donde: "paginas" }]],
      ["media:10", [{ tipo: "archivo", tabla: "documentos", id: 1 }]],
      ["media:20", [{ tipo: "archivo", tabla: "documentos", id: 2 }]],
    ]);
    assert.deepEqual([...documentosEnUso(docs, usos)].sort(), ["documentos:1", "media:10"]);
  });

  it("una versión antigua no es un uso", () => {
    const usos = new Map<string, Uso[]>([["media:5", [{ tipo: "version", donde: "paginas" }]]]);
    assert.equal(documentosEnUso([doc("media", 5)], usos).size, 0);
  });
});

describe("veredictoDocumento", () => {
  const base = {
    usos: [] as Uso[],
    escritoEn: [] as string[],
    enCodigo: false,
    creado: viejo,
    ahora,
  };

  it("sin ningún uso ni rastro, y viejo: seguro", () => {
    assert.equal(veredictoDocumento(base).clase, "seguro");
  });

  it("cada rastro lo vuelve dudoso, con su motivo", () => {
    const casos: [Partial<typeof base>, RegExp][] = [
      [{ usos: [{ tipo: "version", donde: "paginas" }] }, /versiones antiguas de paginas/],
      [{ usos: [{ tipo: "archivo", tabla: "documentos", id: 3 }] }, /documentos 3/],
      [{ escritoEn: ["pie.enlace"] }, /en uso: su URL está escrita a mano en pie\.enlace/],
      [{ enCodigo: true }, /código/],
      [{ creado: new Date("2026-11-30T00:00:00Z") }, /menos de 30/],
    ];
    for (const [extra, motivo] of casos) {
      const v = veredictoDocumento({ ...base, ...extra });
      assert.equal(v.clase, "dudoso");
      assert.match(v.motivos.join(" "), motivo);
    }
  });
});

describe("veredictoFichero", () => {
  const base = {
    escritoEn: [] as string[],
    enCodigo: false,
    subido: viejo,
    ahora,
    almacenCompartido: false,
  };

  it("suelto, viejo y sin rastro: seguro", () => {
    assert.equal(veredictoFichero(base).clase, "seguro");
  });

  it("reciente, en el código, escrito o en el almacén compartido: dudoso", () => {
    for (const extra of [
      { subido: new Date("2026-12-04T00:00:00Z") },
      { enCodigo: true },
      { escritoEn: ["paginas.html"] },
      { almacenCompartido: true },
    ]) {
      assert.equal(veredictoFichero({ ...base, ...extra }).clase, "dudoso");
    }
  });
});

describe("rutas y nombres en un texto", () => {
  it("saca las rutas del Blob y de /api/<colección>/file/, decodificadas", () => {
    const t =
      '{"u":"https://abc.public.blob.vercel-storage.com/carpeta/Foto%20a.png?x=1","v":"/api/media/file/b.webp"}';
    assert.deepEqual(rutasEscritas(t), ["carpeta/Foto a.png", "b.webp"]);
  });

  it("saca nombres de fichero con extensión de archivo, en minúsculas", () => {
    assert.deepEqual(nombresEnTexto('const a = "Logo-Partequipos.PNG"; // x.ts'), [
      "logo-partequipos.png",
    ]);
  });
});

describe("aCsv", () => {
  it("separa con «;», escapa comillas y saltos, y lleva BOM", () => {
    const csv = aCsv(["a", "b"], [["x;y", 'di "hola"']]);
    assert.equal(csv, '﻿a;b\r\n"x;y";"di ""hola"""\r\n');
  });
});
