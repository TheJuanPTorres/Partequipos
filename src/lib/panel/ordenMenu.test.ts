import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { aplicarOrdenMenu, esOrdenPorDefecto, leerOrdenMenu, mover, ordenDe } from "./ordenMenu";

const g = (nombre: string, ...claves: string[]) => ({
  nombre,
  entradas: claves.map((clave) => ({ clave })),
});
const menu = [g("A", "a1", "a2", "a3"), g("B", "b1"), g("C", "c1", "c2")];
const nombres = (gs: { nombre: string; entradas: { clave: string }[] }[]) =>
  gs.map((x) => `${x.nombre}:${x.entradas.map((e) => e.clave).join(",")}`);

describe("orden del menú de cada usuario (tanda 29 t4)", () => {
  it("sin preferencia, el menú por defecto tal cual", () => {
    assert.deepEqual(aplicarOrdenMenu(menu, null), menu);
  });

  it("aplica el orden de grupos y de entradas guardado", () => {
    const r = aplicarOrdenMenu(menu, {
      grupos: ["C", "A", "B"],
      entradas: { A: ["a3", "a1", "a2"], C: ["c2", "c1"] },
    });
    assert.deepEqual(nombres(r), ["C:c2,c1", "A:a3,a1,a2", "B:b1"]);
  });

  it("lo nuevo no se pierde: va detrás, en su orden; lo que ya no existe se ignora", () => {
    const r = aplicarOrdenMenu([...menu, g("D", "d1")], {
      grupos: ["B", "X", "A"],
      entradas: { A: ["a2", "zz"] },
    });
    assert.deepEqual(nombres(r), ["B:b1", "A:a2,a1,a3", "C:c1,c2", "D:d1"]);
  });

  it("una preferencia con otra forma se ignora", () => {
    assert.equal(leerOrdenMenu(null), null);
    assert.equal(leerOrdenMenu("x"), null);
    assert.equal(leerOrdenMenu({}), null);
    assert.equal(leerOrdenMenu({ grupos: [1, 2] }), null);
    assert.deepEqual(leerOrdenMenu({ grupos: ["A"], entradas: { A: ["a1"], B: "x" } }), {
      grupos: ["A"],
      entradas: { A: ["a1"] },
    });
  });

  it("mover, ordenDe y orden por defecto", () => {
    assert.deepEqual(mover([1, 2, 3], 2, 0), [3, 1, 2]);
    assert.deepEqual(mover([1, 2, 3], 0, 5), [1, 2, 3]);
    const movido = aplicarOrdenMenu(menu, { grupos: ["B"] });
    assert.equal(esOrdenPorDefecto(menu, menu), true);
    assert.equal(esOrdenPorDefecto(menu, movido), false);
    assert.deepEqual(aplicarOrdenMenu(menu, ordenDe(movido)), movido);
  });
});
