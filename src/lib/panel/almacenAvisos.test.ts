import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { crearAlmacen, instalarEnToast } from "./almacenAvisos";

const esperar = () => new Promise((r) => setTimeout(r, 0));

describe("almacén de avisos", () => {
  it("guarda en orden de llegada y avisa a los suscritos", () => {
    const a = crearAlmacen();
    let veces = 0;
    a.suscribir(() => veces++);
    a.poner("error", "uno");
    a.poner("success", "dos");
    assert.deepEqual(
      a.lista().map((x) => [x.tipo, x.titulo, x.llegada]),
      [
        ["error", "uno", 1],
        ["success", "dos", 2],
      ],
    );
    assert.equal(veces, 2);
  });

  it("la lista no cambia de identidad si no cambia nada (useSyncExternalStore)", () => {
    const a = crearAlmacen();
    a.poner("info", "x");
    assert.equal(a.lista(), a.lista());
    a.quitar("no-existe");
    const antes = a.lista();
    a.quitar("tampoco");
    assert.equal(a.lista(), antes);
  });

  it("el mismo id actualiza sin perder el sitio y sube la versión", () => {
    const a = crearAlmacen();
    a.poner("loading", "Enviando…", { id: "f" });
    a.poner("info", "otro");
    a.poner("success", "Guardado", { id: "f" });
    const f = a.lista()[0]!;
    assert.equal(f.titulo, "Guardado");
    assert.equal(f.tipo, "success");
    assert.equal(f.llegada, 1);
    assert.equal(f.version, 2);
  });

  it("traduce título y descripción", () => {
    const a = crearAlmacen((x) => (x === "Saved" ? "Guardado" : x));
    a.poner("success", "Saved", { description: "Saved" });
    assert.equal(a.lista()[0]!.titulo, "Guardado");
    assert.equal(a.lista()[0]!.descripcion, "Guardado");
  });

  it("quitar uno, o todos sin id", () => {
    const a = crearAlmacen();
    const id = a.poner("info", "a");
    a.poner("info", "b");
    a.quitar(id);
    assert.deepEqual(
      a.lista().map((x) => x.titulo),
      ["b"],
    );
    a.quitar();
    assert.equal(a.lista().length, 0);
  });

  it("guarda duración, cerrable y los avisos de cierre", () => {
    const a = crearAlmacen();
    const alCerrar = () => {};
    a.poner("warning", "w", { duration: 9000, dismissible: false, onDismiss: alCerrar });
    const w = a.lista()[0]!;
    assert.equal(w.duracion, 9000);
    assert.equal(w.cerrable, false);
    assert.equal(w.alCerrar, alCerrar);
  });

  it("promesa: «cargando» que pasa a error en el mismo aviso (lo que hace el formulario de Payload)", async () => {
    const a = crearAlmacen();
    let fallar!: (e: unknown) => void;
    const p = new Promise((_, r) => (fallar = r));
    a.promesa(p, { loading: "Enviando…", error: (e: unknown) => e, success: (d: unknown) => d });
    assert.equal(a.lista()[0]!.tipo, "loading");
    assert.equal(a.lista()[0]!.duracion, Infinity);
    fallar("El campo es obligatorio");
    await esperar();
    await esperar();
    const x = a.lista()[0]!;
    assert.equal(a.lista().length, 1);
    assert.equal(x.tipo, "error");
    assert.equal(x.titulo, "El campo es obligatorio");
    assert.equal(x.duracion, undefined);
  });

  it("promesa: éxito; y sin texto de éxito, el aviso se quita", async () => {
    const a = crearAlmacen();
    a.promesa(Promise.resolve("ok"), {
      loading: "…",
      success: (d: unknown) => `hecho ${String(d)}`,
    });
    a.promesa(Promise.resolve("ok"), { loading: "…" });
    await esperar();
    await esperar();
    assert.deepEqual(
      a.lista().map((x) => [x.tipo, x.titulo]),
      [["success", "hecho ok"]],
    );
  });
});

describe("instalarEnToast", () => {
  it("sustituye los métodos del toast de Payload, una sola vez", () => {
    const a = crearAlmacen();
    const toast = { error: () => "sonner", success: () => "sonner" } as Record<string, unknown>;
    const hechos = instalarEnToast(toast, a);
    assert.ok(hechos.includes("error") && hechos.includes("promise") && hechos.includes("dismiss"));
    (toast.error as (t: string) => unknown)("falló");
    (toast.message as (t: string) => unknown)("hola");
    assert.deepEqual(
      a.lista().map((x) => [x.tipo, x.titulo]),
      [
        ["error", "falló"],
        ["default", "hola"],
      ],
    );
    (toast.dismiss as () => unknown)();
    assert.equal(a.lista().length, 0);
    assert.deepEqual(instalarEnToast(toast, crearAlmacen()), []);
  });
});
