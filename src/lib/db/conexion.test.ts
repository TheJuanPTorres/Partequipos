import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hostParaMostrar, partesDeConexion } from "./conexion";

describe("partesDeConexion", () => {
  it("saca host y base de una cadena válida", () => {
    assert.deepEqual(
      partesDeConexion("postgresql://u:secreta@ep-x.neon.tech/neondb?sslmode=require"),
      {
        host: "ep-x.neon.tech",
        base: "neondb",
      },
    );
  });

  it("con una cadena malformada no lanza ni devuelve nada de ella", () => {
    assert.equal(partesDeConexion("postgres://u:se[creta@[mal"), null);
    assert.equal(partesDeConexion(undefined), null);
  });
});

describe("hostParaMostrar", () => {
  it("nunca contiene la contraseña", () => {
    for (const c of ["postgres://u:se[creta@[mal", "postgres://u:secreta@host/db", "", undefined]) {
      assert.doesNotMatch(hostParaMostrar(c), /secreta|se\[creta/);
    }
  });
});
