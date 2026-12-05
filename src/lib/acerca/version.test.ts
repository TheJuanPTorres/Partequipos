import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { stackDeclarado, versionPublicada } from "./version";

describe("versión publicada", () => {
  it("commit corto, fecha y entorno", () => {
    const v = versionPublicada({
      PQ_COMMIT: "516B984280CA924961A59CE5D664344DB2E753B0",
      PQ_FECHA_DESPLIEGUE: "2026-12-04T19:10:00.000Z",
      VERCEL_ENV: "production",
    });
    assert.deepEqual(v, {
      commit: "516b984",
      fecha: "2026-12-04T19:10:00.000Z",
      entorno: "Sitio publicado",
    });
  });

  it("sin datos o con basura, null (nunca otro texto del entorno)", () => {
    const v = versionPublicada({ PQ_COMMIT: "no es un sha", PQ_FECHA_DESPLIEGUE: "ayer" });
    assert.deepEqual(v, { commit: null, fecha: null, entorno: "Local" });
  });
});

describe("stack", () => {
  it("lleva Next, React, Payload y Node con versión", () => {
    const s = stackDeclarado("v24.12.0");
    for (const n of ["Next.js", "React", "Payload", "Node.js"]) {
      const p = s.find((x) => x.nombre === n);
      assert.ok(p && /^\d+\.\d+/.test(p.version), n);
    }
    assert.equal(s.at(-1)?.version, "24.12.0");
  });
});
