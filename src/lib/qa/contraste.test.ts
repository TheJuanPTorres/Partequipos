import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { contraste, luminancia, sobre } from "./contraste.mjs";

describe("contraste", () => {
  it("blanco sobre negro da 21, en los dos sentidos", () => {
    expect(contraste([255, 255, 255, 255], [0, 0, 0, 255])).toBe(21);
    expect(contraste([0, 0, 0, 255], [255, 255, 255, 255])).toBe(21);
  });

  it("dos colores iguales dan 1", () => {
    expect(contraste([128, 128, 128, 255], [128, 128, 128, 255])).toBe(1);
    expect(contraste([0, 0, 0, 255], [0, 0, 0, 255])).toBe(1);
  });

  it("da los valores conocidos de WCAG", () => {
    // #767676 sobre blanco: el gris más claro que pasa AA (4,54).
    expect(contraste([118, 118, 118, 255], [255, 255, 255, 255])).toBe(4.54);
    // #777777 sobre blanco se queda en 4,47: no pasa, y no se redondea a 4,5.
    expect(contraste([119, 119, 119, 255], [255, 255, 255, 255])).toBe(4.47);
    // Rojo puro sobre blanco: 3,998, que truncado es 3,99.
    expect(contraste([255, 0, 0, 255], [255, 255, 255, 255])).toBe(3.99);
  });

  it("acepta el color sin canal de transparencia", () => {
    expect(contraste([255, 255, 255], [0, 0, 0])).toBe(21);
  });

  it("mezcla con el fondo un texto con transparencia", () => {
    // Negro al 50 % sobre blanco se ve como un gris medio, no como negro.
    expect(sobre([0, 0, 0, 128], [255, 255, 255, 255])).toEqual([127, 127, 127]);
    const medio = contraste([0, 0, 0, 128], [255, 255, 255, 255]);
    expect(medio).toBeGreaterThan(3.9);
    expect(medio).toBeLessThan(4.1);
    // Un texto del todo transparente no se ve: 1.
    expect(contraste([0, 0, 0, 0], [255, 255, 255, 255])).toBe(1);
  });

  it("devuelve 0 si no hay un fondo opaco contra el que medir", () => {
    expect(contraste([255, 255, 255, 255], [0, 0, 0, 0])).toBe(0);
    expect(contraste([255, 255, 255, 255], null)).toBe(0);
    expect(contraste(undefined, [0, 0, 0, 255])).toBe(0);
  });

  it("la luminancia va de 0 (negro) a 1 (blanco)", () => {
    expect(luminancia([0, 0, 0])).toBe(0);
    expect(luminancia([255, 255, 255])).toBeCloseTo(1, 5);
  });
});

describe("panel:revision usa esta función", () => {
  const script = fs.readFileSync(
    path.join(process.cwd(), "scripts", "qa", "revision-panel.mjs"),
    "utf8",
  );

  it("importa `contraste` y no calcula la luminancia por su cuenta", () => {
    expect(script).toContain('from "../../src/lib/qa/contraste.mjs"');
    // El cálculo escrito dentro del script fue lo que falló (daba 1 en todo).
    expect(script).not.toContain("0.2126");
  });
});
