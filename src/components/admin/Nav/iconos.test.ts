import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ENTRADAS_DIRECTAS, ORDEN_DE_ENTRADAS } from "@/lib/panel/menu";

import { ICONOS_DE_ENTRADA, iconoDeEntrada } from "./iconos";

describe("iconos de las entradas del menú (tanda 30, T3)", () => {
  it("cada colección y global del menú tiene su icono", () => {
    const faltan = ORDEN_DE_ENTRADAS.filter((slug) => !ICONOS_DE_ENTRADA[slug]);
    assert.deepEqual(faltan, []);
  });
  it("cada entrada directa tiene su icono", () => {
    const faltan = ENTRADAS_DIRECTAS.map((d) => d.clave).filter((c) => !ICONOS_DE_ENTRADA[c]);
    assert.deepEqual(faltan, []);
  });
  it("se encuentra por la clave del menú", () => {
    assert.equal(iconoDeEntrada("coleccion-solicitudes"), ICONOS_DE_ENTRADA.solicitudes);
    assert.equal(iconoDeEntrada("global-pie"), ICONOS_DE_ENTRADA.pie);
    assert.equal(iconoDeEntrada("global-seo-empresa"), ICONOS_DE_ENTRADA["global-seo-empresa"]);
  });
});
