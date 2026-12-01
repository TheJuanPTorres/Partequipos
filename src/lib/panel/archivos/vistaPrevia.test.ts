import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { duracionLegible, formatoLegible, tipoDeArchivo, vistaPreviaDe } from "./vistaPrevia";

const BLOB = "https://x.public.blob.vercel-storage.com";

describe("tipoDeArchivo", () => {
  it("por el tipo MIME y, en las fuentes, también por la extensión", () => {
    assert.equal(tipoDeArchivo("image/webp", "a.webp"), "imagen");
    assert.equal(tipoDeArchivo("application/pdf", "a.pdf"), "pdf");
    assert.equal(tipoDeArchivo("video/mp4", "a.mp4"), "video");
    assert.equal(tipoDeArchivo("font/woff2", "a.woff2"), "fuente");
    assert.equal(tipoDeArchivo("application/octet-stream", "letra.ttf"), "fuente");
    assert.equal(tipoDeArchivo("application/json", "mapa.json"), "otro");
    assert.equal(tipoDeArchivo(null, "sin-tipo"), "otro");
  });
});

describe("formatoLegible", () => {
  it("el nombre corto del formato, o la extensión", () => {
    assert.equal(formatoLegible("image/webp", "a.webp"), "WebP");
    assert.equal(formatoLegible("application/json", "mapa.json"), "JSON");
    assert.equal(formatoLegible("application/x-raro", "sin-extension"), "application/x-raro");
  });
});

describe("vistaPreviaDe", () => {
  it("una imagen, con sus medidas, su peso y el aviso del texto alternativo", () => {
    const vista = vistaPreviaDe(
      {
        id: 7,
        url: `${BLOB}/excavadora.webp`,
        filename: "excavadora.webp",
        mimeType: "image/webp",
        filesize: 215 * 1024,
        width: 1600,
        height: 900,
        alt: "foto",
      },
      "media",
      "/admin",
    );
    assert.equal(vista?.tipo, "imagen");
    assert.equal(vista?.formato, "WebP");
    assert.equal(vista?.peso, "215 KB");
    assert.equal(vista?.editar, "/admin/collections/media/7");
    assert.deepEqual(vista?.imagen, {
      alt: "foto",
      avisoAlt: "Es demasiado corto (4 letras).",
      ancho: 1600,
      alto: 900,
    });
  });

  it("avisa si falta el texto alternativo, y no si está bien", () => {
    const base = {
      id: 1,
      url: `${BLOB}/a.webp`,
      filename: "a.webp",
      mimeType: "image/webp",
    };
    assert.equal(
      vistaPreviaDe({ ...base, alt: "" }, "media", "/admin")?.imagen?.avisoAlt,
      "Está vacío.",
    );
    assert.equal(
      vistaPreviaDe({ ...base, alt: "Excavadora trabajando en una obra" }, "media", "/admin")
        ?.imagen?.avisoAlt,
      null,
    );
  });

  it("un PDF con sus páginas como imágenes (las incompletas se omiten)", () => {
    const vista = vistaPreviaDe(
      {
        id: 3,
        url: `${BLOB}/ficha.pdf`,
        filename: "ficha.pdf",
        mimeType: "application/pdf",
        filesize: 2 * 1024 * 1024,
        titulo: "Ficha técnica",
        paginas: [
          { id: 10, url: `${BLOB}/p1.webp`, width: 800, height: 1100, alt: "Página 1" },
          { id: 11, url: null, width: 800, height: 1100 },
          12,
        ],
      },
      "documentos",
      "/admin",
    );
    assert.equal(vista?.tipo, "pdf");
    assert.equal(vista?.titulo, "Ficha técnica");
    assert.equal(vista?.pdf?.paginas.length, 1);
    assert.equal(vista?.pdf?.paginas[0]?.url, `${BLOB}/p1.webp`);
  });

  it("un PDF sin páginas: la ventana ofrece abrirlo en otra pestaña", () => {
    const vista = vistaPreviaDe(
      { id: 3, url: `${BLOB}/f.pdf`, filename: "f.pdf", mimeType: "application/pdf" },
      "documentos",
      "/admin",
    );
    assert.deepEqual(vista?.pdf, { paginas: [] });
    assert.equal(vista?.peso, null);
  });

  it("un vídeo con su póster y una fuente con su nombre", () => {
    const video = vistaPreviaDe(
      {
        id: 2,
        url: `${BLOB}/v.mp4`,
        filename: "v.mp4",
        mimeType: "video/mp4",
        descripcion: "Excavadora cargando un camión",
        poster: { id: 9, url: `${BLOB}/poster.webp` },
      },
      "videos",
      "/admin",
    );
    assert.deepEqual(video?.video, {
      poster: `${BLOB}/poster.webp`,
      descripcion: "Excavadora cargando un camión",
    });

    const fuente = vistaPreviaDe(
      {
        id: 4,
        url: `${BLOB}/letra.woff2`,
        filename: "letra.woff2",
        mimeType: "font/woff2",
        nombre: "Letra del cliente",
        formato: "woff2",
      },
      "fuentes",
      "/admin",
    );
    assert.equal(fuente?.tipo, "fuente");
    assert.deepEqual(fuente?.fuente, { nombre: "Letra del cliente", formato: "woff2" });
  });

  it("sin fichero no hay vista previa", () => {
    assert.equal(vistaPreviaDe({ id: 1, filename: "a.webp" }, "media", "/admin"), null);
  });
});

describe("duracionLegible", () => {
  it("minutos y segundos, y horas si las hay", () => {
    assert.equal(duracionLegible(7.4), "0:07");
    assert.equal(duracionLegible(65), "1:05");
    assert.equal(duracionLegible(3723), "1:02:03");
    assert.equal(duracionLegible(Number.NaN), null);
    assert.equal(duracionLegible(Infinity), null);
    assert.equal(duracionLegible(null), null);
  });
});
