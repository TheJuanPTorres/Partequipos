import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nombreCortoTienda } from "./nombreCorto";

describe("nombreCortoTienda", () => {
  it("quita «para maquinaria pesada»", () => {
    assert.equal(nombreCortoTienda("Filtración para maquinaria pesada"), "Filtración");
    assert.equal(nombreCortoTienda("Filtro de aceite"), "Filtro de aceite");
  });
  it("sin nombre, «el producto»", () => {
    assert.equal(nombreCortoTienda(undefined), "el producto");
    assert.equal(nombreCortoTienda("  "), "el producto");
  });
});
