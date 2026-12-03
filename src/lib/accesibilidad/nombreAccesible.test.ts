import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nombreConTextoVisible } from "./nombreAccesible";

const contiene = (nombre: string, visible: string) =>
  nombre.toLowerCase().includes(visible.toLowerCase());

describe("nombreConTextoVisible", () => {
  it("si el nombre completo ya contiene el texto visible, no lo repite", () => {
    assert.equal(
      nombreConTextoVisible("Excavadora ZX200", "Repuestos para Excavadora ZX200"),
      "Repuestos para Excavadora ZX200",
    );
  });

  it("no distingue mayúsculas ni espacios de más al comparar", () => {
    assert.equal(
      nombreConTextoVisible("  ver   VIDEO ", "Ver video de EMT SAS"),
      "Ver video de EMT SAS",
    );
  });

  it("si no lo contiene, lo añade: el resultado contiene siempre el texto visible", () => {
    const nombre = nombreConTextoVisible("Ver video", "Ver el vídeo de EMT SAS");
    assert.equal(nombre, "Ver el vídeo de EMT SAS: Ver video");
    assert.ok(contiene(nombre, "Ver video"));
  });

  it("una tarjeta de tipo: el número de modelos que se ve entra en el nombre", () => {
    const visible = "Excavadora 37 modelos";
    const nombre = nombreConTextoVisible(visible, "Repuestos para Excavadora Hitachi");
    assert.ok(contiene(nombre, visible));
    assert.ok(contiene(nombre, "Repuestos para Excavadora Hitachi"));
  });

  it("conserva el guion que no se corta del modelo", () => {
    const visible = "Excavadora ZX270LC‑3";
    assert.ok(nombreConTextoVisible(visible, "Excavadora Hitachi ZX270LC-3").includes(visible));
  });

  it("sin texto visible, el nombre completo; sin nombre completo, el visible", () => {
    assert.equal(
      nombreConTextoVisible("", "Ver el vídeo de Partequipos"),
      "Ver el vídeo de Partequipos",
    );
    assert.equal(nombreConTextoVisible(null, "Ver el vídeo"), "Ver el vídeo");
    assert.equal(nombreConTextoVisible("Ver video", ""), "Ver video");
  });
});
