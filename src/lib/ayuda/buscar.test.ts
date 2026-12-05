import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buscarEnManual } from "./buscar";
import type { Apartado } from "./manual";

const A = (titulo: string, texto: string): Apartado => ({
  capitulo: "c",
  capituloTitulo: "Capítulo",
  ancla: titulo.toLowerCase(),
  titulo,
  texto,
});

describe("buscador de la Ayuda", () => {
  const apartados = [
    A("Subir fotos", "Las imágenes van en JPEG, PNG o WebP."),
    A("Publicar", "Cuando publicas una página, la foto de portada sale en redes."),
  ];

  it("sin tildes ni mayúsculas, todas las palabras, título primero", () => {
    const r = buscarEnManual(apartados, "IMAGENES");
    assert.deepEqual(
      r.map((x) => x.titulo),
      ["Subir fotos"],
    );
    assert.deepEqual(
      buscarEnManual(apartados, "foto").map((x) => x.titulo),
      ["Subir fotos", "Publicar"],
    );
    assert.equal(buscarEnManual(apartados, "foto video").length, 0);
  });

  it("consultas vacías o de una letra no buscan", () => {
    assert.equal(buscarEnManual(apartados, " a ").length, 0);
  });
});
