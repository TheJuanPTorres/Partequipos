import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  conTiempoLimite,
  motivoCorto,
  saludoSmtpValido,
  textoAlmacen,
  versionPostgres,
} from "./servicios";

const TOKEN_FALSO = "vercel_blob_rw_abcdefghijklmnop_ZZZZZZZZZZZZZZZZZZZZZZ";

describe("estado de los servicios", () => {
  it("tiempo límite", async () => {
    await assert.rejects(conTiempoLimite(new Promise(() => {}), 20), /sin respuesta/);
    assert.equal(await conTiempoLimite(Promise.resolve(1), 50), 1);
  });

  it("el motivo de un error no lleva cadenas de conexión ni valores", () => {
    assert.equal(motivoCorto({ code: "ECONNREFUSED", message: "x" }), "error ECONNREFUSED");
    const m = motivoCorto(new Error("fallo al conectar a postgres://usuario:clave@host/db"));
    assert.doesNotMatch(m, /usuario|clave|host/);
    assert.doesNotMatch(motivoCorto(new Error("token=secreto")), /secreto/);
  });

  it("versión de Postgres", () => {
    assert.equal(versionPostgres("PostgreSQL 17.5 on x86_64-pc-linux-gnu"), "PostgreSQL 17.5");
  });

  it("saludo SMTP", () => {
    assert.ok(saludoSmtpValido("220 smtp.ejemplo.test ESMTP listo\r\n"));
    assert.ok(!saludoSmtpValido("554 no\r\n"));
  });

  it("el texto del almacén nunca enseña el token ni el id del almacén", () => {
    for (const env of [
      { BLOB_READ_WRITE_TOKEN: TOKEN_FALSO, VERCEL_ENV: "preview" },
      { BLOB_READ_WRITE_TOKEN: "", VERCEL_ENV: "production" },
    ]) {
      const t = textoAlmacen(env);
      assert.notEqual(t.nivel, "ok");
      assert.doesNotMatch(t.detalle, /abcdefghijklmnop|vercel_blob_rw|ZZZZ/);
    }
  });
});
