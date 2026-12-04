import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { etiquetaRol, iniciales, leerPlegado, nombreVisible, posicionGlobo } from "./barraLateral";

describe("leerPlegado", () => {
  it("lee la forma guardada y la de un booleano suelto", () => {
    assert.equal(leerPlegado({ plegado: true }), true);
    assert.equal(leerPlegado({ plegado: false }), false);
    assert.equal(leerPlegado(true), true);
  });
  it("sin preferencia o con basura: desplegado", () => {
    for (const v of [null, undefined, {}, "si", { plegado: "true" }, 1]) {
      assert.equal(leerPlegado(v), false, JSON.stringify(v));
    }
  });
});

describe("iniciales", () => {
  it("dos palabras: primera letra de cada una", () => {
    assert.equal(iniciales("Ana María", null), "AM");
    assert.equal(iniciales(null, "ana.perez@ejemplo.com"), "AP");
    assert.equal(iniciales(null, "editor_preview@ejemplo.com"), "EP");
  });
  it("una palabra: sus dos primeras letras; nada: «?»", () => {
    assert.equal(iniciales(null, "admin@ejemplo.com"), "AD");
    assert.equal(iniciales("", ""), "?");
    assert.equal(iniciales(undefined, undefined), "?");
  });
  it("tildes y eñes se conservan", () => {
    assert.equal(iniciales("Íñigo Ñúñez", null), "ÍÑ");
  });
});

describe("nombreVisible y etiquetaRol", () => {
  it("nombre o la parte del correo antes de la arroba", () => {
    assert.equal(nombreVisible("Ana", "x@y.com"), "Ana");
    assert.equal(nombreVisible(null, "ana.perez@ejemplo.com"), "ana.perez");
    assert.equal(nombreVisible(null, null), "Mi cuenta");
  });
  it("rol", () => {
    assert.equal(etiquetaRol("administrador"), "Administrador");
    assert.equal(etiquetaRol("editor"), "Editor");
    assert.equal(etiquetaRol(undefined), "Usuario");
  });
});

describe("posicionGlobo", () => {
  it("a la derecha del icono y centrado", () => {
    assert.deepEqual(posicionGlobo({ top: 100, bottom: 140, right: 52 }, 30, 900), {
      top: 105,
      left: 60,
    });
  });
  it("no se sale por arriba ni por abajo", () => {
    assert.equal(posicionGlobo({ top: 0, bottom: 10, right: 52 }, 30, 900).top, 4);
    assert.equal(posicionGlobo({ top: 880, bottom: 900, right: 52 }, 30, 900).top, 866);
  });
});
