import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { filasUnicas, moverFoto, vecinasDe } from "./vecinas";

const fila = (id: string, coleccion = "equipos-usados") => ({
  coleccion,
  id,
  nombre: `Fila ${id}`,
});

describe("vista rápida: anterior y siguiente en la lista", () => {
  const filas = [fila("7"), fila("3"), fila("12")];

  it("sigue el orden en que salen las filas, no el de los id", () => {
    const v = vecinasDe(filas, "3");
    assert.equal(v.anterior?.id, "7");
    assert.equal(v.siguiente?.id, "12");
    assert.equal(v.posicion, 2);
    assert.equal(v.total, 3);
  });

  it("en los extremos no hay más allá", () => {
    assert.equal(vecinasDe(filas, "7").anterior, null);
    assert.equal(vecinasDe(filas, "7").siguiente?.id, "3");
    assert.equal(vecinasDe(filas, "12").siguiente, null);
  });

  it("una fila que no está en la lista no tiene vecinas", () => {
    assert.deepEqual(vecinasDe(filas, "99"), {
      anterior: null,
      siguiente: null,
      posicion: 0,
      total: 3,
    });
  });

  it("quita las filas repetidas, las de otra colección y las sin id", () => {
    const unicas = filasUnicas(
      [fila("7"), fila("7"), fila("3", "marcas"), fila(""), fila("12")],
      "equipos-usados",
    );
    assert.deepEqual(
      unicas.map((f) => f.id),
      ["7", "12"],
    );
  });
});

describe("vista rápida: pasar de foto", () => {
  it("avanza y retrocede sin salirse", () => {
    assert.equal(moverFoto(0, 1, 3), 1);
    assert.equal(moverFoto(2, 1, 3), 2);
    assert.equal(moverFoto(0, -1, 3), 0);
    assert.equal(moverFoto(2, -1, 3), 1);
    assert.equal(moverFoto(0, 1, 0), 0);
  });
});
