import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { coincideProducto } from "./buscarProducto";

describe("coincideProducto", () => {
  it("no distingue tildes ni mayúsculas", () => {
    assert.equal(coincideProducto("Filtro de Aceite Hidráulico", "HIDRAULICO"), true);
    assert.equal(coincideProducto("Filtro de aceite", "ACEITÉ"), true);
  });
  it("busca por palabras, en cualquier orden", () => {
    assert.equal(coincideProducto("Filtro de aceite", "aceite filtro"), true);
    assert.equal(coincideProducto("Filtro de aceite", "filtro aire"), false);
  });
  it("vacío, todos", () => {
    assert.equal(coincideProducto("Filtro", "   "), true);
  });
  it("no encuentra lo que no está", () => {
    assert.equal(coincideProducto("Filtro de aceite", "bomba"), false);
  });
});
