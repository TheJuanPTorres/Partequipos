import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { LISTADOS } from "../listados";
import {
  COLECCIONES_CON_VISTA_RAPIDA,
  fotosDe,
  seVeEnLaWeb,
  VISTAS_RAPIDAS,
  vistaRapidaDe,
} from "./definicion";

const BLOB = "https://x.public.blob.vercel-storage.com";
const AHORA = new Date("2026-12-02T15:00:00Z");
const foto = (n: number) => ({
  id: n,
  url: `${BLOB}/foto-${n}.webp`,
  alt: `Foto ${n}`,
  width: 1600,
  height: 900,
});
const dato = (vista: ReturnType<typeof vistaRapidaDe>, etiqueta: string) =>
  vista?.datos.find((d) => d.etiqueta === etiqueta)?.valor;

describe("vista rápida: fotos", () => {
  it("de varias subidas o de una sola, y sin las que no tienen fichero", () => {
    assert.equal(fotosDe([foto(1), foto(2), 7, { id: 3, url: null }]).length, 2);
    assert.deepEqual(fotosDe(foto(1)), [
      { url: `${BLOB}/foto-1.webp`, alt: "Foto 1", ancho: 1600, alto: 900 },
    ]);
    assert.deepEqual(fotosDe(null), []);
    assert.deepEqual(fotosDe(12), []);
  });
});

describe("vista rápida: una unidad usada", () => {
  const usada = {
    id: 9,
    nombre: "Excavadora Hitachi ZX350H 2016",
    marcaUsada: { id: 2, nombre: "Hitachi" },
    categoria: { id: 1, nombre: "Excavadoras", slug: "excavadoras" },
    modelo: "ZX350H",
    anio: 2016,
    horometro: 8450,
    ubicacion: "Bogotá",
    imagenes: [foto(1), foto(2), foto(3)],
    fichaTecnicaPdf: null,
    mostrarEnWeb: true,
    disponible: true,
    updatedAt: "2026-11-30T15:00:00Z",
  };

  it("sus datos, en orden y con formato", () => {
    const v = vistaRapidaDe(usada, "equipos-usados", {
      rutaAdmin: "/admin",
      rutaPublica: "/maquinaria-pesada/maquinaria-pesada-usada/excavadoras/zx350h/",
      ahora: AHORA,
    });
    assert.equal(v?.titulo, "Excavadora Hitachi ZX350H 2016");
    assert.equal(v?.tipo, "Equipo usado");
    assert.equal(v?.fotos.length, 3);
    assert.deepEqual(v?.estado, { texto: "Publicada", tono: "bien" });
    assert.deepEqual(
      v?.datos.map((d) => d.etiqueta),
      [
        "Marca",
        "Categoría",
        "Modelo",
        "Año",
        "Horas",
        "Ubicación",
        "Fotos",
        "Ficha técnica en PDF",
        "Última modificación",
      ],
    );
    assert.equal(dato(v, "Horas"), "8.450 h");
    assert.equal(dato(v, "Año"), "2016");
    assert.equal(dato(v, "Ficha técnica en PDF"), "No");
    // Relativa y, entre paréntesis, la exacta (hora de Colombia).
    assert.equal(dato(v, "Última modificación"), "anteayer (30 nov 2026, 10:00)");
    assert.equal(v?.editar, "/admin/collections/equipos-usados/9");
    assert.equal(v?.verEnSitio, "/maquinaria-pesada/maquinaria-pesada-usada/excavadoras/zx350h/");
  });

  it("solo salen los datos que tienen valor; la marca escrita a mano sirve si no hay relación", () => {
    const v = vistaRapidaDe(
      { id: 9, nombre: "Unidad", marca: "Komatsu", imagenes: [] },
      "equipos-usados",
      { rutaAdmin: "/admin" },
    );
    assert.deepEqual(
      v?.datos.map((d) => d.etiqueta),
      ["Marca", "Fotos", "Ficha técnica en PDF"],
    );
    assert.equal(dato(v, "Marca"), "Komatsu");
    assert.equal(dato(v, "Fotos"), "0");
    assert.deepEqual(v?.fotos, []);
  });

  it("oculta o vendida lo dice, y oculta no ofrece «Ver en el sitio»", () => {
    const contexto = { rutaAdmin: "/admin", rutaPublica: "/x/" };
    const oculta = vistaRapidaDe({ ...usada, mostrarEnWeb: false }, "equipos-usados", contexto);
    assert.deepEqual(oculta?.estado, { texto: "Oculta", tono: "aviso" });
    assert.equal(oculta?.verEnSitio, null);
    const vendida = vistaRapidaDe({ ...usada, disponible: false }, "equipos-usados", contexto);
    assert.deepEqual(vendida?.estado, { texto: "Vendida", tono: "neutro" });
    assert.equal(vendida?.verEnSitio, null);
  });
});

describe("vista rápida: el resto de colecciones", () => {
  it("un equipo nuevo queda oculto si su marca no se muestra en la web", () => {
    const equipo = {
      id: 4,
      nombre: "Excavadora ZX130",
      marca: { id: 1, nombre: "Hitachi", mostrarEnWeb: false },
      tipo: { id: 3, nombre: "Excavadoras" },
      codigo: "ZX130-5B",
      imagenes: [foto(1)],
      fichaTecnicaPdf: { id: 8 },
      mostrarEnWeb: true,
    };
    const v = vistaRapidaDe(equipo, "equipos-nuevos", { rutaAdmin: "/admin", rutaPublica: "/x/" });
    assert.equal(v?.estado?.tono, "aviso");
    assert.equal(v?.verEnSitio, null);
    assert.equal(dato(v, "Ficha técnica en PDF"), "Sí");
    const visible = vistaRapidaDe(
      { ...equipo, marca: { id: 1, nombre: "Hitachi", mostrarEnWeb: true } },
      "equipos-nuevos",
      { rutaAdmin: "/admin", rutaPublica: "/x/" },
    );
    assert.equal(visible?.verEnSitio, "/x/");
  });

  it("un modelo de repuestos: marca, tipo, serie y código", () => {
    const v = vistaRapidaDe(
      {
        id: 5,
        nombre: "Bobcat E32",
        marca: { nombre: "Bobcat" },
        tipo: { nombre: "Miniexcavadora" },
        serie: "E",
        codigo: "E32",
        imagenes: [],
      },
      "modelos-repuesto",
      { rutaAdmin: "/admin" },
    );
    assert.deepEqual(
      v?.datos.map((d) => [d.etiqueta, d.valor]),
      [
        ["Marca", "Bobcat"],
        ["Tipo", "Miniexcavadora"],
        ["Serie", "E"],
        ["Código", "E32"],
        ["Fotos", "0"],
      ],
    );
    assert.deepEqual(v?.estado, { texto: "Visible en la web", tono: "bien" });
  });

  it("una marca dice cuántos elementos cuelgan de ella; lo que no se pudo contar no sale", () => {
    const marca = { id: 1, nombre: "Hitachi", logo: foto(1) };
    const v = vistaRapidaDe(marca, "marcas", {
      rutaAdmin: "/admin",
      cuentas: { Tipos: 6, Modelos: 1234 },
    });
    assert.equal(dato(v, "Tipos"), "6");
    assert.equal(dato(v, "Modelos"), "1.234");
    assert.equal(v?.estado, null);
    const sin = vistaRapidaDe(marca, "marcas", { rutaAdmin: "/admin", cuentas: { Tipos: 6 } });
    assert.equal(dato(sin, "Modelos"), undefined);
  });

  it("un artículo: publicado o borrador, con su fecha", () => {
    const articulo = {
      id: 3,
      titulo: "Cómo elegir una excavadora",
      imagenDestacada: foto(1),
      _status: "draft",
      fechaPublicacion: "2026-11-20T15:00:00Z",
    };
    const v = vistaRapidaDe(articulo, "articulos", { rutaAdmin: "/admin", rutaPublica: "/x/" });
    assert.equal(v?.titulo, "Cómo elegir una excavadora");
    assert.deepEqual(v?.estado, { texto: "Borrador", tono: "aviso" });
    assert.equal(v?.verEnSitio, null);
    assert.ok(dato(v, "Fecha de publicación"));
    const publicado = vistaRapidaDe({ ...articulo, _status: "published" }, "articulos", {
      rutaAdmin: "/admin",
      rutaPublica: "/x/",
    });
    assert.equal(publicado?.verEnSitio, "/x/");
  });

  it("una colección sin definición, o un documento sin id, no tiene vista rápida", () => {
    assert.equal(vistaRapidaDe({ id: 1 }, "solicitudes", { rutaAdmin: "/admin" }), null);
    assert.equal(vistaRapidaDe({ nombre: "x" }, "marcas", { rutaAdmin: "/admin" }), null);
    assert.equal(seVeEnLaWeb(null), true);
  });
});

describe("vista rápida: todas las listas con miniatura la tienen (falla si se añade una sin ella)", () => {
  it("cada definición usa como fotos un campo que es columna de su lista, o `imagenes`", () => {
    for (const slug of COLECCIONES_CON_VISTA_RAPIDA) {
      const listado = LISTADOS[slug];
      assert.ok(listado, `${slug} tiene vista rápida pero no está en LISTADOS`);
      const campo = VISTAS_RAPIDAS[slug]!.fotos;
      assert.ok(
        campo === "imagenes" || listado.columnas.includes(campo),
        `${slug}: «${campo}» no es una columna de su lista`,
      );
    }
  });

  it("y toda lista cuya primera columna es una imagen tiene su definición", () => {
    const conImagenDelante = Object.entries(LISTADOS)
      .filter(([, l]) => ["logo", "imagen", "imagenDestacada"].includes(l.columnas[0] ?? ""))
      .map(([slug]) => slug);
    assert.ok(conImagenDelante.length >= 10);
    for (const slug of conImagenDelante) {
      assert.ok(VISTAS_RAPIDAS[slug], `${slug} pinta una miniatura y no tiene vista rápida`);
    }
  });
});
