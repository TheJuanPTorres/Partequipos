import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import type { Payload, PayloadRequest } from "payload";

import { reqDelMenu } from "./reqDelMenu";

const payload = {} as Payload;

describe("petición del menú del panel (404 con sesión)", () => {
  it("usa la req que llega", async () => {
    const req = { user: { id: 1 } } as unknown as PayloadRequest;
    let creada = false;
    const r = await reqDelMenu({ payload, req, user: { id: 1 } }, async () => {
      creada = true;
      return {} as PayloadRequest;
    });
    assert.equal(r, req);
    assert.equal(creada, false);
  });

  it("sin req, crea una con el usuario (la 404 de Payload no la pasa)", async () => {
    const user = { id: 7, collection: "users" };
    const r = await reqDelMenu(
      { payload, user },
      async (o) => ({ user: o.user }) as PayloadRequest,
    );
    assert.deepEqual(r?.user, user);
  });

  it("sin req ni usuario, nada", async () => {
    assert.equal(await reqDelMenu({ payload }), undefined);
  });

  it("el menú la usa: ninguna consulta suya depende de la req que le pasan", () => {
    const fuente = readFileSync("src/components/admin/Nav/index.tsx", "utf8");
    assert.match(fuente, /reqDelMenu\(/);
    assert.doesNotMatch(fuente, /^\s+req,\n\s+searchParams,/m);
  });
});
