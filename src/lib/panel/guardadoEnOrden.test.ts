import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { crearGuardadoEnOrden } from "./guardadoEnOrden";

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("crearGuardadoEnOrden", () => {
  it("con un envío en vuelo, espera y manda solo el último valor", async () => {
    const enviados: unknown[] = [];
    const resolver: Array<() => void> = [];
    const guardar = crearGuardadoEnOrden((_c, v) => {
      enviados.push(v);
      return new Promise<void>((r) => resolver.push(r));
    });
    guardar("plegado", true);
    guardar("plegado", false);
    guardar("plegado", true);
    assert.deepEqual(enviados, [true]);
    resolver.shift()!();
    await tick();
    assert.deepEqual(enviados, [true, true]);
    resolver.shift()!();
    await tick();
    assert.equal(enviados.length, 2);
  });

  it("claves distintas no se esperan entre sí", () => {
    const enviados: string[] = [];
    const guardar = crearGuardadoEnOrden((c) => {
      enviados.push(c);
      return new Promise(() => undefined);
    });
    guardar("a", 1);
    guardar("b", 2);
    assert.deepEqual(enviados, ["a", "b"]);
  });

  it("un envío fallido no bloquea los siguientes", async () => {
    const enviados: unknown[] = [];
    let primero = true;
    const guardar = crearGuardadoEnOrden((_c, v) => {
      enviados.push(v);
      if (primero) {
        primero = false;
        return Promise.reject(new Error("red"));
      }
      return Promise.resolve();
    });
    guardar("k", 1);
    guardar("k", 2);
    await tick();
    await tick();
    assert.deepEqual(enviados, [1, 2]);
  });
});
