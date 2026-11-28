import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bearerDelCronValido } from "./publicacionProgramada";

const SECRETO = "s3creto-de-prueba-largo-123";

describe("bearerDelCronValido", () => {
  it("acepta exactamente «Bearer <CRON_SECRET>»", () => {
    assert.equal(bearerDelCronValido(`Bearer ${SECRETO}`, SECRETO), true);
  });
  it("rechaza otro secreto, sin «Bearer» o con espacios de más", () => {
    assert.equal(bearerDelCronValido("Bearer otro-secreto-largo-1234", SECRETO), false);
    assert.equal(bearerDelCronValido(SECRETO, SECRETO), false);
    assert.equal(bearerDelCronValido(`Bearer  ${SECRETO}`, SECRETO), false);
    assert.equal(bearerDelCronValido(`bearer ${SECRETO}`, SECRETO), false);
  });
  it("sin cabecera, nada", () => {
    assert.equal(bearerDelCronValido(null, SECRETO), false);
    assert.equal(bearerDelCronValido(undefined, SECRETO), false);
  });
  it("sin CRON_SECRET (o vacío o corto) nadie ejecuta la cola, ni con «Bearer » a secas", () => {
    assert.equal(bearerDelCronValido("Bearer ", undefined), false);
    assert.equal(bearerDelCronValido("Bearer ", ""), false);
    assert.equal(bearerDelCronValido("Bearer corto", "corto"), false);
  });
});
