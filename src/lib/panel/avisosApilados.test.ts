import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DURACION_SONNER_MS,
  duracionDe,
  margenInferior,
  opcionesParaSonner,
  repartir,
  restante,
} from "./avisosApilados";

describe("duracionDe", () => {
  it("errores el doble (mínimo 8 s), advertencias 1,5×, el resto la base", () => {
    assert.equal(duracionDe("error"), 8000);
    assert.equal(duracionDe("error", undefined, 6000), 12000);
    assert.equal(duracionDe("warning"), 6000);
    assert.equal(duracionDe("success"), 4000);
    assert.equal(duracionDe(undefined), 4000);
  });
  it("la duración pedida manda; «cargando» e infinito no se cierran", () => {
    assert.equal(duracionDe("warning", 12000), 12000);
    assert.equal(duracionDe("error", 3000), 3000);
    assert.equal(duracionDe("success", Infinity), Infinity);
    assert.equal(duracionDe("loading", 3000), Infinity);
    assert.equal(duracionDe("success", 0), 4000);
    assert.equal(duracionDe("success", Number.NaN), 4000);
  });
});

describe("repartir", () => {
  it("se ven los 5 más viejos; el sexto espera (no echa a ninguno)", () => {
    const r = repartir([1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(r.visibles, [1, 2, 3, 4, 5]);
    assert.deepEqual(r.enEspera, [6, 7]);
  });
  it("al irse el primero, entra el siguiente de la cola", () => {
    assert.deepEqual(repartir([2, 3, 4, 5, 6, 7]).visibles, [2, 3, 4, 5, 6]);
  });
  it("un límite raro no deja la pila vacía", () => {
    assert.deepEqual(repartir([1, 2], 0).visibles, [1]);
    assert.deepEqual(repartir([1, 2, 3], 2.7).visibles, [1, 2]);
  });
});

describe("restante", () => {
  it("descuenta lo corrido desde que se reanudó, nunca por debajo de 0", () => {
    assert.equal(restante(4000, 1000, 2500), 2500);
    assert.equal(restante(4000, 1000, 9000), 0);
    assert.equal(restante(Infinity, 0, 99999), Infinity);
  });
});

describe("margenInferior", () => {
  it("sube la pila por encima de un botón de guardar en la mitad de abajo", () => {
    assert.equal(margenInferior([{ top: 780, bottom: 820, height: 40 }], 844, 12), 72);
  });
  it("no se mueve por botones arriba, ocultos o fuera de la ventana", () => {
    assert.equal(margenInferior([{ top: 60, bottom: 100, height: 40 }], 844, 12), 12);
    assert.equal(margenInferior([{ top: 0, bottom: 0, height: 0 }], 844, 12), 12);
    assert.equal(margenInferior([{ top: 900, bottom: 940, height: 40 }], 844, 12), 12);
  });
});

describe("opcionesParaSonner", () => {
  it("guarda la duración pedida y le da a Sonner la larga", () => {
    assert.deepEqual(opcionesParaSonner({ duration: 12000, id: "x" }), {
      id: "x",
      pqDuracion: 12000,
      duration: DURACION_SONNER_MS,
    });
    assert.deepEqual(opcionesParaSonner(undefined), { duration: DURACION_SONNER_MS });
  });
  it("infinito se queda infinito", () => {
    assert.equal(opcionesParaSonner({ duration: Infinity }).duration, Infinity);
  });
  it("no muta el objeto de quien llama", () => {
    const o = { duration: 5000 };
    opcionesParaSonner(o);
    assert.deepEqual(o, { duration: 5000 });
  });
  it("la duración larga cabe en setTimeout", () => {
    assert.ok(DURACION_SONNER_MS < 2 ** 31 - 1);
  });
});
