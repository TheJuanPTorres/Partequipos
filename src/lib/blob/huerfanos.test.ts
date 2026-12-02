import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  huerfanos,
  nombreDeUrl,
  nombresDeRegistro,
  rutaNormal,
  type FicheroBlob,
} from "./huerfanos";

const f = (pathname: string, dia: number): FicheroBlob => ({
  pathname,
  size: 100,
  uploadedAt: new Date(Date.UTC(2026, 9, dia)),
});

describe("huérfanos del Blob", () => {
  it("un registro usa su filename, su url y los de sus tamaños", () => {
    assert.deepEqual(
      nombresDeRegistro({
        filename: "ficha-AbC.pdf",
        url: "https://abc.public.blob.vercel-storage.com/ficha-AbC.pdf",
        sizes: { tarjeta: { filename: "ficha-AbC-400x300.webp" }, vacio: { filename: null } },
      }),
      ["ficha-AbC.pdf", "ficha-AbC.pdf", "ficha-AbC-400x300.webp"],
    );
  });

  it("de una URL ajena o rota no sale ningún nombre", () => {
    assert.equal(nombreDeUrl("https://ejemplo.com/foto.png"), null);
    assert.equal(nombreDeUrl("/api/media/file/foto.png"), null);
    assert.equal(
      nombreDeUrl("https://abc.public.blob.vercel-storage.com/foto%20uno.png"),
      "foto uno.png",
    );
  });

  it("huérfano = en el almacén y sin registro que lo use, del más viejo al más nuevo", () => {
    const lista = huerfanos(
      [f("nuevo-sin-uso.pdf", 5), f("en-uso.png", 1), f("viejo-sin-uso.png", 2)],
      ["en-uso.png"],
    );
    assert.deepEqual(
      lista.map((x) => x.pathname),
      ["viejo-sin-uso.png", "nuevo-sin-uso.pdf"],
    );
  });
});

/*
 * PAYLOAD 3.90 (#647): las subidas directas nuevas quedan en `<identificador>/<nombre>`, con el
 * identificador en `_objectKey`; las anteriores siguen en la raíz. El listado tiene que entender
 * las dos formas a la vez.
 */
describe("huérfanos del Blob: rutas con carpeta (`<identificador>/<nombre>`)", () => {
  const CARPETA = "a3d7c474-1111-4222-8333-444455556666";
  const OTRA = "b3a2f115-1111-4222-8333-444455556666";
  const BLOB = "https://abc.public.blob.vercel-storage.com";

  it("un registro con carpeta usa la ruta con carpeta, también en sus tamaños, y no el nombre suelto", () => {
    assert.deepEqual(
      nombresDeRegistro({
        filename: "foto.webp",
        _objectKey: CARPETA,
        url: `${BLOB}/${CARPETA}/foto.webp`,
        sizes: { tarjeta: { filename: "foto-400x300.webp" } },
      }),
      [`${CARPETA}/foto.webp`, `${CARPETA}/foto.webp`, `${CARPETA}/foto-400x300.webp`],
    );
  });

  it("un registro antiguo (sin carpeta) sigue usando su nombre en la raíz", () => {
    assert.deepEqual(
      nombresDeRegistro({ filename: "logo.png", _objectKey: null, url: `${BLOB}/logo.png` }),
      ["logo.png", "logo.png"],
    );
    assert.deepEqual(nombresDeRegistro({ filename: "logo.png", _objectKey: "" }), ["logo.png"]);
  });

  it("el fichero nuevo con registro NO es huérfano; el de una carpeta sin registro, SÍ", () => {
    const usados = nombresDeRegistro({
      filename: "foto.webp",
      _objectKey: CARPETA,
      url: `${BLOB}/${CARPETA}/foto.webp`,
    });
    const lista = huerfanos(
      [f(`${CARPETA}/foto.webp`, 1), f(`${OTRA}/foto.webp`, 2), f("antiguo-en-uso.png", 3)],
      [...usados, "antiguo-en-uso.png"],
    );
    assert.deepEqual(
      lista.map((x) => x.pathname),
      [`${OTRA}/foto.webp`],
    );
  });

  it("un fichero suelto en la raíz no se salva por llamarse igual que uno con carpeta", () => {
    // Antes del arreglo, el `filename` a secas del registro lo daba por usado (falla cuando debe).
    const usados = nombresDeRegistro({ filename: "foto.webp", _objectKey: CARPETA });
    assert.deepEqual(
      huerfanos([f("foto.webp", 1), f(`${CARPETA}/foto.webp`, 2)], usados).map((x) => x.pathname),
      ["foto.webp"],
    );
  });

  it("los nombres con espacios o tildes casan vengan codificados o no", () => {
    const usados = nombresDeRegistro({
      filename: "ficha técnica 1.pdf",
      _objectKey: CARPETA,
      url: `${BLOB}/${CARPETA}/ficha%20t%C3%A9cnica%201.pdf`,
    });
    assert.deepEqual(huerfanos([f(`${CARPETA}/ficha técnica 1.pdf`, 1)], usados), []);
    assert.deepEqual(huerfanos([f(`${CARPETA}/ficha%20t%C3%A9cnica%201.pdf`, 1)], usados), []);
    assert.equal(rutaNormal("/a%2"), "a%2");
  });
});
