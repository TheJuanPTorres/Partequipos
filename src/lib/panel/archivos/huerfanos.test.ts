import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  aCsv,
  leerCsv,
  leerSeleccion,
  origenDe,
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

describe("origenDe", () => {
  const nuevo = new Date("2026-10-20T00:00:00Z");
  const antiguo = new Date("2026-10-01T00:00:00Z");
  const base = {
    creador: null,
    editor: null,
    creado: nuevo,
    nombre: "foto.png",
    agentes: new Set([7]),
  };

  it("subido a mano por una persona: se conserva, aunque el nombre sea de importación", () => {
    const o = origenDe({ ...base, editor: 3, nombre: "wp-logo.png" });
    assert.equal(o.accion, "conservar");
    assert.match(o.motivo, /cuenta 3 el 2026-10-20/);
  });

  it("el registro de actividad manda sobre el último editor", () => {
    assert.equal(origenDe({ ...base, creador: 7, editor: 3 }).accion, "borrar");
    assert.equal(origenDe({ ...base, creador: 3, editor: 7 }).accion, "conservar");
  });

  it("cuenta de agente: se borra", () => {
    assert.equal(origenDe({ ...base, editor: 7 }).accion, "borrar");
  });

  it("sin cuenta y sin marca de importación: se conserva aunque sea reciente (cuenta borrada)", () => {
    const o = origenDe(base);
    assert.equal(o.accion, "conservar");
    assert.equal(o.origen, "desconocido");
    assert.match(o.motivo, /cuenta borrada/);
    assert.equal(origenDe({ ...base, nombre: "wp-foto.jpg" }).accion, "borrar");
  });

  it("sin cuenta, de cualquier fecha: por el nombre, y si no, se conserva", () => {
    assert.equal(
      origenDe({ ...base, creado: antiguo, nombre: "carpeta/wp-real-x.jpg" }).accion,
      "borrar",
    );
    assert.equal(origenDe({ ...base, creado: antiguo, nombre: "QA-prueba.png" }).accion, "borrar");
    assert.equal(
      origenDe({ ...base, creado: antiguo, nombre: "hero-dynapac-movil.jpg" }).accion,
      "conservar",
    );
  });
});

describe("leerCsv", () => {
  it("lee lo que escribe aCsv", () => {
    const csv = aCsv(
      ["a", "b"],
      [
        ["x;y", 'di "hola"'],
        ["1", "2"],
      ],
    );
    assert.deepEqual(leerCsv(csv), [
      { a: "x;y", b: 'di "hola"' },
      { a: "1", b: "2" },
    ]);
  });
});

describe("leerSeleccion", () => {
  it("entiende una o varias colecciones y no repite", () => {
    assert.deepEqual(leerSeleccion("media:88, 1870,1870"), ["media:88", "media:1870"]);
    assert.deepEqual(leerSeleccion("media:1,videos:3,4"), ["media:1", "videos:3", "videos:4"]);
  });

  it("no adivina: sin colección o con basura, error", () => {
    for (const t of ["88", "media:", "media:1;2", "media:1,x", ""]) {
      assert.throws(() => leerSeleccion(t));
    }
  });
});
