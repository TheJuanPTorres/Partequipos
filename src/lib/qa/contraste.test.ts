import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { contraste, luminancia, sobre } from "./contraste.mjs";

describe("contraste", () => {
  it("blanco sobre negro da 21, en los dos sentidos", () => {
    assert.equal(contraste([255, 255, 255, 255], [0, 0, 0, 255]), 21);
    assert.equal(contraste([0, 0, 0, 255], [255, 255, 255, 255]), 21);
  });

  it("dos colores iguales dan 1", () => {
    assert.equal(contraste([128, 128, 128, 255], [128, 128, 128, 255]), 1);
    assert.equal(contraste([0, 0, 0, 255], [0, 0, 0, 255]), 1);
  });

  it("da los valores conocidos de WCAG", () => {
    // #767676 sobre blanco: el gris más claro que pasa AA (4,54).
    assert.equal(contraste([118, 118, 118, 255], [255, 255, 255, 255]), 4.54);
    // #777777 sobre blanco se queda en 4,47: no pasa, y no se redondea a 4,5.
    assert.equal(contraste([119, 119, 119, 255], [255, 255, 255, 255]), 4.47);
    // Rojo puro sobre blanco: 3,998, que truncado es 3,99.
    assert.equal(contraste([255, 0, 0, 255], [255, 255, 255, 255]), 3.99);
  });

  it("acepta el color sin canal de transparencia", () => {
    assert.equal(contraste([255, 255, 255], [0, 0, 0]), 21);
  });

  it("mezcla con el fondo un texto con transparencia", () => {
    // Negro al 50 % sobre blanco se ve como un gris medio, no como negro.
    assert.deepEqual(sobre([0, 0, 0, 128], [255, 255, 255, 255]), [127, 127, 127]);
    const medio = contraste([0, 0, 0, 128], [255, 255, 255, 255]);
    assert.ok(medio > 3.9 && medio < 4.1, `gris medio: ${medio}`);
    // Un texto del todo transparente no se ve: 1.
    assert.equal(contraste([0, 0, 0, 0], [255, 255, 255, 255]), 1);
  });

  it("devuelve 0 si no hay un fondo opaco contra el que medir", () => {
    assert.equal(contraste([255, 255, 255, 255], [0, 0, 0, 0]), 0);
    assert.equal(contraste([255, 255, 255, 255], null), 0);
    assert.equal(contraste(undefined, [0, 0, 0, 255]), 0);
  });

  it("la luminancia va de 0 (negro) a 1 (blanco)", () => {
    assert.equal(luminancia([0, 0, 0]), 0);
    assert.ok(Math.abs(luminancia([255, 255, 255]) - 1) < 1e-5);
  });
});

describe("panel:revision usa esta función", () => {
  const script = fs.readFileSync(
    path.join(process.cwd(), "scripts", "qa", "revision-panel.mjs"),
    "utf8",
  );

  it("importa `contraste` y no calcula la luminancia por su cuenta", () => {
    assert.ok(script.includes('from "../../src/lib/qa/contraste.mjs"'));
    // El cálculo escrito dentro del script fue lo que falló (daba 1 en todo).
    assert.ok(!script.includes("0.2126"));
  });
});
