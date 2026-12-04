import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  borradoDe,
  camposQueApuntan,
  juntarUsos,
  quitarReferencias,
  textoUsos,
  type CampoCliente,
  type Objetivo,
} from "./referencias";

const media = (...ids: number[]): Objetivo => ({ slug: "media", ids: new Set(ids) });

describe("quitarReferencias", () => {
  const texto = (t: string) => ({ type: "text", text: t });
  const lexical = {
    root: {
      type: "root",
      children: [
        { type: "paragraph", children: [texto("Hola")] },
        { type: "upload", relationTo: "media", value: 7 },
        { type: "upload", relationTo: "media", value: { id: 8, url: "/x.png" } },
        { type: "upload", relationTo: "videos", value: 7 },
        {
          type: "paragraph",
          children: [
            {
              type: "link",
              fields: { linkType: "internal", doc: { relationTo: "media", value: 7 } },
              children: [texto("ver foto")],
            },
          ],
        },
      ],
    },
  };

  it("quita las imágenes del archivo (por id o poblado) y deja el texto de un enlace a él", () => {
    const { valor, quitadas } = quitarReferencias(lexical, media(7, 8));
    assert.equal(quitadas, 3);
    const hijos = valor.root.children;
    assert.equal(hijos.length, 3);
    assert.deepEqual(hijos[1], { type: "upload", relationTo: "videos", value: 7 });
    assert.deepEqual(hijos[2], { type: "paragraph", children: [texto("ver foto")] });
  });

  it("sin referencias devuelve el MISMO valor (no hace falta escribir)", () => {
    const r = quitarReferencias(lexical, media(99));
    assert.equal(r.quitadas, 0);
    assert.equal(r.valor, lexical);
  });

  it("quita el bloque del texto que apunta al archivo (Documento en visor)", () => {
    const doc = {
      root: {
        children: [
          { type: "block", fields: { blockType: "documentoVisor", documento: 4, titulo: "PDF" } },
          { type: "block", fields: { blockType: "documentoVisor", documento: 5 } },
        ],
      },
    };
    const { valor, quitadas } = quitarReferencias(doc, {
      slug: "documentos",
      ids: new Set([4]),
      bloques: [{ bloque: "documentoVisor", campo: "documento" }],
    });
    assert.equal(quitadas, 1);
    assert.equal(valor.root.children.length, 1);
    assert.equal(valor.root.children[0]!.fields.documento, 5);
  });
});

describe("camposQueApuntan", () => {
  const campos: CampoCliente[] = [
    { type: "upload", name: "imagen", relationTo: "media" },
    { type: "upload", name: "galeria", relationTo: "media", hasMany: true },
    { type: "upload", name: "video", relationTo: "videos" },
    { type: "relationship", name: "poli", relationTo: ["media", "videos"] },
    {
      type: "tabs",
      tabs: [
        { fields: [{ type: "upload", name: "fondo", relationTo: "media" }] },
        { name: "seo", fields: [{ type: "upload", name: "ogImage", relationTo: "media" }] },
      ],
    },
    {
      type: "group",
      name: "seccion",
      fields: [{ type: "upload", name: "foto", relationTo: "media" }],
    },
    {
      type: "array",
      name: "filas",
      fields: [{ type: "row", fields: [{ type: "upload", name: "foto", relationTo: "media" }] }],
    },
    {
      type: "blocks",
      name: "bloques",
      blocks: [{ slug: "imagen", fields: [{ type: "upload", name: "foto", relationTo: "media" }] }],
      blockReferences: ["global"],
    },
  ];
  const estado = {
    imagen: { value: 7 },
    galeria: { value: [3, 7, 9] },
    video: { value: 7 },
    poli: { value: { relationTo: "media", value: 7 } },
    fondo: { value: 7 },
    "seo.ogImage": { value: 1 },
    "seccion.foto": { value: "7" },
    filas: { value: 2, rows: [{}, {}] },
    "filas.0.foto": { value: 1 },
    "filas.1.foto": { value: 7 },
    bloques: { value: 2, rows: [{}, {}] },
    "bloques.0.blockType": { value: "imagen" },
    "bloques.0.foto": { value: 7 },
    "bloques.1.blockType": { value: "global" },
    "bloques.1.foto": { value: 7 },
  };
  const globales = [
    { slug: "global", fields: [{ type: "upload", name: "foto", relationTo: "media" }] },
  ];

  it("encuentra el archivo en campos, listas, pestañas, grupos, listas y bloques (no en otra colección)", () => {
    const cambios = camposQueApuntan(campos, estado, media(7), globales);
    assert.deepEqual(cambios, [
      { ruta: "imagen", valor: null },
      { ruta: "galeria", valor: [3, 9] },
      { ruta: "poli", valor: null },
      { ruta: "fondo", valor: null },
      { ruta: "seccion.foto", valor: null },
      { ruta: "filas.1.foto", valor: null },
      { ruta: "bloques.0.foto", valor: null },
      { ruta: "bloques.1.foto", valor: null },
    ]);
  });

  it("nada que cambiar si el archivo no está", () => {
    assert.deepEqual(camposQueApuntan(campos, estado, media(42), globales), []);
  });
});

describe("borradoDe", () => {
  const archivos = new Set(["media", "videos"]);
  it("un archivo: DELETE /api/<slug>/<id>", () => {
    assert.deepEqual(borradoDe("DELETE", "/api/media/12?depth=0", archivos), {
      slug: "media",
      ids: [12],
    });
    assert.deepEqual(borradoDe("delete", "https://h.vercel.app/api/videos/3", archivos), {
      slug: "videos",
      ids: [3],
    });
  });
  it("varios desde la lista: where[id][in][n]", () => {
    const url = "/api/media?limit=0&where%5Bid%5D%5Bin%5D%5B0%5D=4&where%5Bid%5D%5Bin%5D%5B1%5D=5";
    assert.deepEqual(borradoDe("DELETE", url, archivos), { slug: "media", ids: [4, 5] });
    assert.deepEqual(borradoDe("DELETE", "/api/media?where[and][0][id][in][0]=6", archivos), {
      slug: "media",
      ids: [6],
    });
  });
  it("no es un borrado de archivos: otro método, otra colección u otra ruta", () => {
    assert.equal(borradoDe("PATCH", "/api/media/12", archivos), null);
    assert.equal(borradoDe("DELETE", "/api/paginas/12", archivos), null);
    assert.equal(borradoDe("DELETE", "/api/media/12/vista-previa", archivos), null);
    assert.equal(borradoDe("DELETE", "/api/media", archivos), null);
    assert.equal(borradoDe(undefined, "/api/media/12", archivos), null);
  });
});

describe("aviso antes de eliminar", () => {
  it("junta los usos de varios archivos sin repetir ficha y escribe el número", () => {
    const u = (h: string) => ({ coleccion: "Páginas", titulo: h, href: h });
    const r = juntarUsos({
      1: { usos: [u("/a"), u("/b")], hayMas: false },
      2: { usos: [u("/a")], hayMas: true },
      3: null,
    });
    assert.deepEqual(
      r.usos.map((x) => x.href),
      ["/a", "/b"],
    );
    assert.equal(r.hayMas, true);
    assert.equal(textoUsos(1, false, 1), "Se usa en 1 sitio");
    assert.equal(textoUsos(3, false, 1), "Se usa en 3 sitios");
    assert.equal(textoUsos(100, true, 2), "Se usan en más de 100 sitios");
  });
});
