import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { caminoARaiz, consultaDeUsos, tablaDeSlug, type Catalogo, type Raiz } from "./dondeSeUsa";

const raices = new Map<string, Raiz>([
  ["media", { tipo: "coleccion", slug: "media" }],
  ["documentos", { tipo: "coleccion", slug: "documentos" }],
  ["articulos", { tipo: "coleccion", slug: "articulos" }],
  ["paginas", { tipo: "coleccion", slug: "paginas" }],
  ["marcas_usada", { tipo: "coleccion", slug: "marcas-usada" }],
  ["seo", { tipo: "global", slug: "seo" }],
]);

const catalogo: Catalogo = {
  claves: [
    // Campo suelto de una colección y de un global.
    { tabla: "marcas_usada", columna: "logo_id", destino: "media" },
    { tabla: "seo", columna: "logo_id", destino: "media" },
    // Bloque de una página dentro de otro bloque: dos saltos hasta la ficha.
    { tabla: "paginas_blocks_galeria_fotos", columna: "foto_id", destino: "media" },
    {
      tabla: "paginas_blocks_galeria_fotos",
      columna: "_parent_id",
      destino: "paginas_blocks_galeria",
    },
    { tabla: "paginas_blocks_galeria", columna: "_parent_id", destino: "paginas" },
    // Relación múltiple.
    { tabla: "documentos_rels", columna: "media_id", destino: "media" },
    { tabla: "documentos_rels", columna: "parent_id", destino: "documentos" },
    // Borradores.
    { tabla: "_articulos_v", columna: "version_imagen_destacada_id", destino: "media" },
    { tabla: "_articulos_v", columna: "parent_id", destino: "articulos" },
    { tabla: "_seo_v", columna: "version_logo_id", destino: "media" },
    // Tablas internas: no cuelgan de ninguna ficha.
    { tabla: "payload_locked_documents_rels", columna: "media_id", destino: "media" },
    {
      tabla: "payload_locked_documents_rels",
      columna: "parent_id",
      destino: "payload_locked_documents",
    },
    // Otra colección: no es un uso de una imagen.
    { tabla: "articulos", columna: "categoria_id", destino: "categorias_blog" },
  ],
  json: [
    { tabla: "articulos", columna: "contenido" },
    { tabla: "_articulos_v", columna: "version_contenido" },
    { tabla: "payload_preferences", columna: "value" },
  ],
  conUltima: ["_articulos_v", "_seo_v"],
};

describe("tablaDeSlug", () => {
  it("pasa el slug al nombre de tabla de Payload", () => {
    assert.equal(tablaDeSlug("marcas-usada"), "marcas_usada");
    assert.equal(tablaDeSlug("fichaProducto"), "ficha_producto");
    assert.equal(tablaDeSlug("media"), "media");
  });
});

describe("caminoARaiz", () => {
  it("sube de un bloque anidado a su página", () => {
    const camino = caminoARaiz("paginas_blocks_galeria_fotos", catalogo, raices);
    assert.equal(camino?.raiz, "paginas");
    assert.deepEqual(
      camino?.pasos.map((p) => p.tabla),
      ["paginas_blocks_galeria_fotos", "paginas_blocks_galeria", "paginas"],
    );
  });

  it("las versiones de un global son del global", () => {
    assert.equal(caminoARaiz("_seo_v", catalogo, raices)?.raiz, "seo");
  });

  it("una tabla interna no tiene ficha", () => {
    assert.equal(caminoARaiz("payload_locked_documents_rels", catalogo, raices), null);
    assert.equal(caminoARaiz("payload_preferences", catalogo, raices), null);
  });
});

describe("consultaDeUsos", () => {
  const consulta = consultaDeUsos({
    slug: "media",
    id: 12,
    catalogo,
    raices,
    bloquesDeTexto: [],
    limite: 101,
  });

  it("una rama por cada sitio que puede referenciar el archivo", () => {
    assert.ok(consulta);
    assert.match(
      consulta,
      /SELECT 'marcas_usada' AS raiz, t0\."id"::text AS id FROM "marcas_usada" t0 WHERE t0\."logo_id" = 12/,
    );
    // El global no tiene id.
    assert.match(consulta, /SELECT 'seo' AS raiz, NULL::text AS id FROM "seo" t0 WHERE/);
    // Bloque anidado: dos uniones hasta la página.
    assert.match(
      consulta,
      /FROM "paginas_blocks_galeria_fotos" t0 JOIN "paginas_blocks_galeria" t1 ON t1\."id" = t0\."_parent_id" JOIN "paginas" t2 ON t2\."id" = t1\."_parent_id" WHERE t0\."foto_id" = 12/,
    );
    assert.match(consulta, /SELECT 'paginas' AS raiz, t2\."id"::text AS id/);
    // Relación múltiple.
    assert.match(
      consulta,
      /FROM "documentos_rels" t0 JOIN "documentos" t1 ON t1\."id" = t0\."parent_id" WHERE t0\."media_id" = 12/,
    );
    assert.match(consulta, /LIMIT 101$/);
  });

  it("de un borrador, solo la última versión", () => {
    assert.ok(consulta);
    assert.match(
      consulta,
      /FROM "_articulos_v" t0 JOIN "articulos" t1 ON t1\."id" = t0\."parent_id" WHERE t0\."version_imagen_destacada_id" = 12 AND t0\."latest" = true/,
    );
    assert.match(
      consulta,
      /SELECT 'seo' AS raiz, NULL::text AS id FROM "_seo_v" t0 WHERE t0\."version_logo_id" = 12 AND t0\."latest" = true/,
    );
  });

  it("busca también dentro del texto enriquecido", () => {
    assert.ok(consulta);
    assert.ok(
      consulta.includes(
        `FROM "articulos" t0 WHERE (jsonb_path_exists(t0."contenido", '$.** ? (@.relationTo == "media" && @.value == 12)'::jsonpath))`,
      ),
    );
  });

  it("no mira las tablas internas ni las claves hacia otra colección", () => {
    assert.ok(consulta);
    assert.doesNotMatch(consulta, /payload_/);
    assert.doesNotMatch(consulta, /categoria_id/);
    // La clave hacia el padre no es una referencia al archivo.
    assert.doesNotMatch(consulta, /WHERE t0\."_?parent_id" =/);
  });

  it("los bloques del texto con un campo que apunta a la colección", () => {
    const deDocumento = consultaDeUsos({
      slug: "documentos",
      id: 5,
      catalogo,
      raices,
      bloquesDeTexto: [{ bloque: "documentoVisor", campo: "documento" }],
    });
    assert.ok(deDocumento);
    assert.ok(
      deDocumento.includes(
        `jsonb_path_exists(t0."contenido", '$.** ? (@.blockType == "documentoVisor" && @.documento == 5)'::jsonpath)`,
      ),
    );
  });

  it("no construye nada con un id o un slug que no son seguros", () => {
    const base = { catalogo, raices };
    assert.equal(consultaDeUsos({ ...base, slug: "media", id: 0 }), null);
    assert.equal(consultaDeUsos({ ...base, slug: "media", id: 1.5 }), null);
    assert.equal(consultaDeUsos({ ...base, slug: "media", id: Number.NaN }), null);
    assert.equal(consultaDeUsos({ ...base, slug: `media" OR 1=1 --`, id: 3 }), null);
  });

  it("descarta del catálogo los nombres que no son identificadores simples", () => {
    const raro: Catalogo = {
      claves: [{ tabla: "articulos", columna: `x" = 1 OR "y`, destino: "media" }],
      json: [{ tabla: "articulos", columna: `c"; DROP TABLE x; --` }],
      conUltima: [],
    };
    assert.equal(consultaDeUsos({ slug: "media", id: 3, catalogo: raro, raices }), null);
  });

  it("sin nada que lo referencie, no hay consulta", () => {
    const vacio: Catalogo = { claves: [], json: [], conUltima: [] };
    assert.equal(consultaDeUsos({ slug: "media", id: 3, catalogo: vacio, raices }), null);
  });
});
