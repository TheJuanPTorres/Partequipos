import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { leerPlantillaIncidencia, textoIncidencia } from "./plantillaIncidencia";

const MUESTRA = `# Plantilla de incidencia

<!-- Registro interno: no se pinta. -->
Rellena lo que sepas; lo demás, déjalo vacío.

## Qué pasa
Describe el problema en una frase.

## Prioridad
Elige una.
- **Bloqueante**: el sitio o el panel no funcionan.
- **Baja**: un detalle.
`;

describe("plantilla de incidencia", () => {
  it("lee título, introducción, campos, ayudas y opciones; sin comentarios", () => {
    const p = leerPlantillaIncidencia(MUESTRA);
    assert.equal(p.titulo, "Plantilla de incidencia");
    assert.equal(p.intro, "Rellena lo que sepas; lo demás, déjalo vacío.");
    assert.deepEqual(
      p.campos.map((c) => c.titulo),
      ["Qué pasa", "Prioridad"],
    );
    assert.equal(p.campos[0]?.ayuda, "Describe el problema en una frase.");
    assert.deepEqual(p.campos[1]?.opciones, [
      { nombre: "Bloqueante", definicion: "el sitio o el panel no funcionan." },
      { nombre: "Baja", definicion: "un detalle." },
    ]);
    assert.doesNotMatch(JSON.stringify(p), /Registro interno/);
  });

  it("el texto lleva cada campo, también los vacíos", () => {
    const p = leerPlantillaIncidencia(MUESTRA);
    assert.equal(
      textoIncidencia(p, { "Qué pasa": " No carga la ficha " }),
      "Qué pasa:\nNo carga la ficha\n\nPrioridad:\n(sin rellenar)",
    );
  });
});
