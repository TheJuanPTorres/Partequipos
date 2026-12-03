import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { componerEtiqueta } from "../../lib/repuestos/etiquetaTipo";
import { TipoEquipo } from "../TipoEquipo";
import { Marca } from "../Marca";
import { CONTEXTO_ETIQUETA, etiquetaDelTipo, etiquetasDeLosTipos } from "./etiquetaTipo";

describe("componerEtiqueta", () => {
  it("une el nombre y la marca", () => {
    assert.equal(componerEtiqueta("Miniexcavadora", "Bobcat"), "Miniexcavadora · Bobcat");
  });
  it("distingue los tipos con el mismo nombre de marcas distintas", () => {
    assert.notEqual(
      componerEtiqueta("Miniexcavadora", "Bobcat"),
      componerEtiqueta("Miniexcavadora", "Yanmar"),
    );
  });
  it("sin marca deja el nombre solo, y sin nombre no inventa nada", () => {
    assert.equal(componerEtiqueta("Excavadora", null), "Excavadora");
    assert.equal(componerEtiqueta("  ", "Bobcat"), null);
    assert.equal(componerEtiqueta(undefined, "Bobcat"), null);
  });
});

/** `req` mínimo: una marca por id y los tipos de una marca. */
function reqFalso(marcas: Record<string, string>, tipos: { id: number; nombre: string }[] = []) {
  const actualizados: { id: unknown; etiqueta: unknown; context: unknown }[] = [];
  return {
    actualizados,
    req: {
      payload: {
        findByID: async ({ id }: { id: string }) => (marcas[id] ? { nombre: marcas[id] } : null),
        find: async () => ({ docs: tipos }),
        update: async (a: { id: unknown; data: { etiqueta: unknown }; context: unknown }) => {
          actualizados.push({ id: a.id, etiqueta: a.data.etiqueta, context: a.context });
          return {};
        },
      },
    } as never,
  };
}

describe("etiquetaDelTipo (gancho del tipo)", () => {
  it("pone «Nombre · Marca» al crear", async () => {
    const { req } = reqFalso({ "9": "Bobcat" });
    const r = (await etiquetaDelTipo({
      data: { nombre: "Miniexcavadora", marca: 9 },
      originalDoc: undefined,
      req,
    } as never)) as { etiqueta?: string };
    assert.equal(r.etiqueta, "Miniexcavadora · Bobcat");
  });

  it("al cambiar solo la marca, usa el nombre guardado", async () => {
    const { req } = reqFalso({ "106": "Yanmar" });
    const r = (await etiquetaDelTipo({
      data: { marca: 106 },
      originalDoc: { nombre: "Miniexcavadora", marca: 9 },
      req,
    } as never)) as { etiqueta?: string };
    assert.equal(r.etiqueta, "Miniexcavadora · Yanmar");
  });

  it("acepta la marca como documento", async () => {
    const { req } = reqFalso({ "9": "Bobcat" });
    const r = (await etiquetaDelTipo({
      data: { nombre: "Cargador", marca: { id: 9 } },
      originalDoc: undefined,
      req,
    } as never)) as { etiqueta?: string };
    assert.equal(r.etiqueta, "Cargador · Bobcat");
  });
});

describe("etiquetasDeLosTipos (gancho de la marca)", () => {
  const tipos = [
    { id: 8, nombre: "Miniexcavadora" },
    { id: 11, nombre: "Cargador" },
  ];

  it("rehace la etiqueta de todos sus tipos si cambia el nombre de la marca", async () => {
    const { req, actualizados } = reqFalso({}, tipos);
    await etiquetasDeLosTipos({
      doc: { id: 9, nombre: "Bobcat Co" },
      previousDoc: { id: 9, nombre: "Bobcat" },
      req,
      context: {},
    } as never);
    assert.deepEqual(
      actualizados.map((a) => [a.id, a.etiqueta]),
      [
        [8, "Miniexcavadora · Bobcat Co"],
        [11, "Cargador · Bobcat Co"],
      ],
    );
    assert.ok(actualizados.every((a) => (a.context as Record<string, boolean>)[CONTEXTO_ETIQUETA]));
  });

  it("no toca nada si el nombre no cambia, al crear, ni dentro de su propia actualización", async () => {
    for (const caso of [
      { previousDoc: { id: 9, nombre: "Bobcat" }, context: {} },
      { previousDoc: undefined, context: {} },
      { previousDoc: { id: 9, nombre: "Otro" }, context: { [CONTEXTO_ETIQUETA]: true } },
    ]) {
      const { req, actualizados } = reqFalso({}, tipos);
      await etiquetasDeLosTipos({ doc: { id: 9, nombre: "Bobcat" }, req, ...caso } as never);
      assert.equal(actualizados.length, 0);
    }
  });
});

describe("configuración", () => {
  it("el tipo usa la etiqueta como título, con sus ganchos, y la marca vigila su nombre", () => {
    assert.equal(TipoEquipo.admin?.useAsTitle, "etiqueta");
    assert.ok(TipoEquipo.hooks?.beforeValidate?.includes(etiquetaDelTipo));
    assert.ok(Marca.hooks?.afterChange?.includes(etiquetasDeLosTipos));
    const campos = JSON.stringify(TipoEquipo.fields);
    assert.match(campos, /"name":"etiqueta"/);
  });
});
