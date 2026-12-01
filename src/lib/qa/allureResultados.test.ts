import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  estadoDe,
  FalloDeComprobacion,
  FlujoOmitido,
  propiedadesDeEntorno,
  resultadoAllure,
  resumenDe,
  sinSecretos,
} from "./allureResultados.mjs";

describe("estado de un flujo", () => {
  it("distingue lo que pasa, lo que falla, lo que se rompe y lo omitido", () => {
    assert.equal(estadoDe(undefined), "passed");
    assert.equal(estadoDe(new FalloDeComprobacion("no era 200")), "failed");
    assert.equal(estadoDe(new Error("no encuentro el botón")), "broken");
    assert.equal(estadoDe(new FlujoOmitido("sin cuenta del panel")), "skipped");
  });
});

describe("resultado de Allure", () => {
  const base = {
    uuid: "u-1",
    id: "W21",
    nombre: "404 propio",
    grupo: "Web",
    inicio: 1000,
    fin: 2500,
    pasos: [],
    adjuntos: [],
  };

  it("lleva lo que Allure necesita para pintar el flujo", () => {
    const r = resultadoAllure({
      ...base,
      pasos: [{ nombre: "pedir una ruta que no existe", inicio: 1000, fin: 1400 }],
      adjuntos: [{ nombre: "captura", fichero: "u-1-attachment.png", tipo: "image/png" }],
      parametros: { preview: "partequipos-abc.vercel.app" },
    });
    assert.equal(r.status, "passed");
    assert.equal(r.stage, "finished");
    assert.equal(r.name, "W21 · 404 propio");
    assert.equal(r.start, 1000);
    assert.equal(r.stop, 2500);
    assert.equal(r.statusDetails, undefined);
    assert.deepEqual(r.steps[0]?.status, "passed");
    assert.deepEqual(r.attachments, [
      { name: "captura", source: "u-1-attachment.png", type: "image/png" },
    ]);
    assert.deepEqual(r.parameters, [{ name: "preview", value: "partequipos-abc.vercel.app" }]);
    assert.ok(r.labels.some((l) => l.name === "suite" && l.value === "Web"));
  });

  it("el mismo flujo tiene la misma historia en dos corridas, y otro flujo, otra", () => {
    const a = resultadoAllure({ ...base, uuid: "u-1" });
    const b = resultadoAllure({ ...base, uuid: "u-2" });
    const c = resultadoAllure({ ...base, id: "W22" });
    assert.equal(a.historyId, b.historyId);
    assert.notEqual(a.historyId, c.historyId);
  });

  it("un fallo lleva su mensaje, en el flujo y en el paso que falló", () => {
    const error = new FalloDeComprobacion("esperaba 404 y llegó 200");
    const r = resultadoAllure({
      ...base,
      error,
      pasos: [{ nombre: "pedir", inicio: 1, fin: 2, error }],
    });
    assert.equal(r.status, "failed");
    assert.equal(r.statusDetails?.message, "esperaba 404 y llegó 200");
    assert.equal(r.steps[0]?.status, "failed");
  });

  it("el secreto de derivación no llega al informe aunque salga en un error", () => {
    const r = resultadoAllure({
      ...base,
      error: new Error("falló la petición con la cabecera s3cr3t0-de-prueba"),
      secretos: ["s3cr3t0-de-prueba"],
    });
    assert.equal(r.status, "broken");
    assert.ok(!JSON.stringify(r).includes("s3cr3t0-de-prueba"));
    assert.equal(sinSecretos("a s3 b", ["s3", ""]), "a [oculto] b");
  });
});

describe("entorno y resumen", () => {
  it("las propiedades del entorno van una por línea y sin saltos dentro", () => {
    assert.equal(
      propiedadesDeEntorno({ Preview: "partequipos-abc.vercel.app", "Commit de main": "a91d\nx" }),
      "Preview=partequipos-abc.vercel.app\nCommit_de_main=a91d x\n",
    );
  });

  it("el resumen cuenta por estado y da código 1 si algo falla o se rompe", () => {
    const todo = resumenDe([{ status: "passed" }, { status: "skipped" }]);
    assert.deepEqual(todo, { total: 2, passed: 1, failed: 0, broken: 0, skipped: 1, codigo: 0 });
    assert.equal(resumenDe([{ status: "passed" }, { status: "broken" }]).codigo, 1);
    assert.equal(resumenDe([{ status: "failed" }]).codigo, 1);
  });
});
