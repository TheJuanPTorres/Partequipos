import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { horaEnBogota, leerPreferenciaTema, temaParaPayload, temaSegunHora } from "./tema";

// Bogotá es UTC−5 todo el año.
const bogota = (hhmm: string) => new Date(`2026-12-03T${hhmm}:00-05:00`);

describe("tema del panel (tanda 29 t5)", () => {
  it("«Según la hora»: claro de 6:00 a 17:59 en Bogotá, oscuro el resto", () => {
    assert.equal(temaSegunHora(bogota("05:59")), "dark");
    assert.equal(temaSegunHora(bogota("06:00")), "light");
    assert.equal(temaSegunHora(bogota("12:00")), "light");
    assert.equal(temaSegunHora(bogota("17:59")), "light");
    assert.equal(temaSegunHora(bogota("18:00")), "dark");
    assert.equal(temaSegunHora(bogota("00:00")), "dark");
  });

  it("la hora es la de Bogotá, no la del equipo ni la UTC", () => {
    // 12:00 UTC = 7:00 en Bogotá.
    assert.equal(horaEnBogota(new Date("2026-12-03T12:00:00Z")), 7);
    // 22:30 UTC = 17:30 en Bogotá: claro, aunque en UTC sea de noche.
    assert.equal(temaSegunHora(new Date("2026-12-03T22:30:00Z")), "light");
  });

  it("cada opción a lo que entiende Payload", () => {
    const mediodia = bogota("12:00");
    const noche = bogota("22:00");
    assert.equal(temaParaPayload("claro", noche), "light");
    assert.equal(temaParaPayload("oscuro", mediodia), "dark");
    assert.equal(temaParaPayload("auto", mediodia), "auto");
    assert.equal(temaParaPayload("hora", mediodia), "light");
    assert.equal(temaParaPayload("hora", noche), "dark");
  });

  it("por defecto «Según la hora»; lo desconocido, también", () => {
    assert.equal(leerPreferenciaTema(undefined), "hora");
    assert.equal(leerPreferenciaTema("morado"), "hora");
    assert.equal(leerPreferenciaTema({ valor: "oscuro" }), "oscuro");
    assert.equal(leerPreferenciaTema("claro"), "claro");
  });
});
