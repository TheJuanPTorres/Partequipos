import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";

import type { CollectionConfig } from "payload";

import { BloqueDocumentoVisor } from "../../../collections/bloques/documentoVisor";
import {
  CAMPO_ACCIONES,
  CELDA_ACCIONES,
  COLECCIONES_DE_ARCHIVOS,
  COLUMNA_SIEMPRE,
  RUTA_VISTA_PREVIA,
  conAccionesDeArchivo,
} from "./acciones";
import { BLOQUES_DE_TEXTO, camposDeBloques } from "./consultaUsos";

const coleccion = (slug: string, columnas?: string[]): CollectionConfig => ({
  slug,
  admin: columnas ? { defaultColumns: columnas } : {},
  upload: true,
  fields: [{ name: "alt", type: "text" }],
});

describe("conAccionesDeArchivo", () => {
  const [media, documentos, otra] = conAccionesDeArchivo([
    coleccion("media", ["filename", "alt"]),
    coleccion("documentos"),
    coleccion("articulos", ["titulo"]),
  ]);

  it("añade la columna «Acciones», al final, a las colecciones de archivos", () => {
    assert.deepEqual(media?.admin?.defaultColumns, ["filename", "alt", CAMPO_ACCIONES]);
    const campo = media?.fields.at(-1);
    assert.equal(campo?.type, "ui");
    assert.equal(campo && "name" in campo ? campo.name : null, CAMPO_ACCIONES);
    assert.equal(
      (campo as { admin?: { components?: { Cell?: string } } }).admin?.components?.Cell,
      CELDA_ACCIONES,
    );
  });

  it("sin columnas por defecto no impone otras, pero el campo y el botón están", () => {
    assert.equal(documentos?.admin?.defaultColumns, undefined);
    assert.ok(documentos?.fields.some((f) => "name" in f && f.name === CAMPO_ACCIONES));
  });

  it("enciende la columna a quien ya tenía sus columnas guardadas", () => {
    assert.deepEqual(media?.admin?.components?.beforeListTable, [COLUMNA_SIEMPRE]);
  });

  it("añade el endpoint de la vista previa, solo de lectura", () => {
    const endpoints = media?.endpoints || [];
    assert.equal(endpoints.length, 1);
    assert.equal(endpoints[0]?.path, RUTA_VISTA_PREVIA);
    assert.equal(endpoints[0]?.method, "get");
  });

  it("no toca las demás colecciones", () => {
    assert.deepEqual(otra, coleccion("articulos", ["titulo"]));
  });

  it("aplicarla dos veces no duplica la columna por defecto", () => {
    const [dos] = conAccionesDeArchivo([media!]);
    assert.deepEqual(dos?.admin?.defaultColumns, ["filename", "alt", CAMPO_ACCIONES]);
  });

  it("los componentes que nombra existen", () => {
    for (const ruta of [CELDA_ACCIONES, COLUMNA_SIEMPRE, "/components/admin/Nada"]) {
      assert.ok(existsSync(`src${ruta}.tsx`), ruta);
    }
  });

  it("cubre Imágenes, Documentos, Vídeos y Fuentes", () => {
    assert.deepEqual([...COLECCIONES_DE_ARCHIVOS], ["media", "documentos", "videos", "fuentes"]);
  });
});

describe("el endpoint de la vista previa", () => {
  const [media] = conAccionesDeArchivo([coleccion("media")]);
  const handler = (media?.endpoints || [])[0]?.handler;

  it("sin sesión del panel, 403 y sin consultar nada", async () => {
    assert.ok(handler);
    const sinSesion = { user: null, routeParams: { id: "3" } } as never;
    const respuesta = await handler(sinSesion);
    assert.equal(respuesta.status, 403);
    assert.equal(respuesta.headers.get("cache-control"), "no-store");
  });

  it("un id que no es un número entero, 400", async () => {
    assert.ok(handler);
    const conSesion = { user: { id: 1, rol: "editor" }, routeParams: { id: "3; DROP" } } as never;
    assert.equal((await handler(conSesion)).status, 400);
  });
});

describe("camposDeBloques", () => {
  it("el «Documento en visor» del texto apunta a Documentos, no a Imágenes", () => {
    assert.ok(BLOQUES_DE_TEXTO.includes(BloqueDocumentoVisor));
    assert.deepEqual(camposDeBloques(BLOQUES_DE_TEXTO, "documentos"), [
      { bloque: "documentoVisor", campo: "documento" },
    ]);
    assert.deepEqual(camposDeBloques(BLOQUES_DE_TEXTO, "media"), []);
  });
});
