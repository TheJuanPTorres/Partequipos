import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ACCIONES,
  accionDeGuardado,
  camposCambiados,
  entradaDe,
  limiteRetencion,
  RETENCION_DIAS,
  tocaLimpiar,
  usuarioDelPanel,
} from "./actividad";

const editor = { id: 2, rol: "editor", collection: "users" };
const sinEtiquetas = new Map<string, string>();

describe("camposCambiados", () => {
  it("solo los que cambian, sin fechas, último editor ni estado", () => {
    assert.deepEqual(
      camposCambiados(
        { id: 1, nombre: "A", anio: 2019, updatedAt: "x", actualizadoPor: 1, _status: "draft" },
        { id: 1, nombre: "B", anio: 2019, updatedAt: "y", actualizadoPor: 2, _status: "published" },
      ),
      ["nombre"],
    );
  });

  it("una relación poblada y su id son lo mismo; un campo nuevo o quitado cuenta", () => {
    assert.deepEqual(
      camposCambiados(
        { categoria: 3, fotos: [{ id: 7, createdAt: "a" }] },
        { categoria: { id: 3, nombre: "X", updatedAt: "b" }, fotos: [7], ubicacion: "Cali" },
      ),
      ["ubicacion"],
    );
    assert.deepEqual(camposCambiados({ ubicacion: "Cali" }, { ubicacion: null }), ["ubicacion"]);
  });

  it("los internos de la cuenta no cuentan (sesiones, intentos, claves)", () => {
    assert.deepEqual(
      camposCambiados(
        { rol: "editor", sessions: [], loginAttempts: 0, hash: "a" },
        { rol: "administrador", sessions: [{ id: "s" }], loginAttempts: 1, hash: "b" },
      ),
      ["rol"],
    );
  });
});

describe("accionDeGuardado", () => {
  it("crear, editar, publicar y despublicar", () => {
    assert.equal(accionDeGuardado("create", null, { _status: "published" }), "crear");
    assert.equal(accionDeGuardado("update", { _status: "draft" }, { _status: "draft" }), "editar");
    assert.equal(
      accionDeGuardado("update", { _status: "draft" }, { _status: "published" }),
      "publicar",
    );
    assert.equal(
      accionDeGuardado("update", { _status: "published" }, { _status: "draft" }),
      "despublicar",
    );
    assert.equal(accionDeGuardado("update", {}, {}), "editar");
  });
});

describe("usuarioDelPanel", () => {
  it("solo una cuenta de «users» con id", () => {
    assert.deepEqual(usuarioDelPanel(editor), { id: 2, rol: "editor" });
    assert.equal(usuarioDelPanel(null), null);
    assert.equal(usuarioDelPanel({ id: 1, collection: "clientes" }), null);
    assert.equal(usuarioDelPanel({ collection: "users" }), null);
  });
});

describe("entradaDe", () => {
  const base = { tipo: "coleccion" as const, etiquetas: sinEtiquetas, user: editor };

  it("una edición guarda las ETIQUETAS de los campos, nunca los valores", () => {
    const e = entradaDe({
      ...base,
      slug: "equipos-usados",
      operacion: "update",
      antes: { id: 27, nombre: "Excavadora", ubicacion: null, horometro: 100 },
      despues: { id: 27, nombre: "Excavadora", ubicacion: "Bogotá", horometro: 200 },
      etiquetas: new Map([["ubicacion", "Ubicación"]]),
      campoTitulo: "nombre",
    });
    assert.deepEqual(e, {
      accion: "editar",
      tipo: "coleccion",
      coleccion: "equipos-usados",
      documentoId: "27",
      titulo: "Excavadora",
      campos: ["horometro", "Ubicación"],
      usuario: 2,
      rol: "editor",
    });
    assert.ok(!JSON.stringify(e).includes("Bogotá"), "el valor no puede entrar en el registro");
  });

  it("sin sesión (script o visitante) no se registra", () => {
    const e = entradaDe({
      ...base,
      user: null,
      slug: "equipos-usados",
      operacion: "update",
      antes: { id: 1, a: 1 },
      despues: { id: 1, a: 2 },
    });
    assert.equal(e, null);
  });

  it("una edición sin cambios que cuenten no se registra; publicar sí", () => {
    const igual = { ...base, slug: "paginas", operacion: "update" as const };
    assert.equal(
      entradaDe({ ...igual, antes: { id: 1, updatedAt: "a" }, despues: { id: 1, updatedAt: "b" } }),
      null,
    );
    assert.equal(
      entradaDe({
        ...igual,
        antes: { id: 1, _status: "draft" },
        despues: { id: 1, _status: "published" },
      })?.accion,
      "publicar",
    );
  });

  it("solicitudes y respuestas: solo quién borró y el id, sin título ni campos", () => {
    for (const slug of ["solicitudes", "respuestas-formularios"]) {
      const doc = { id: 9, nombre: "Persona de prueba", correo: "x@ejemplo.test" };
      assert.equal(
        entradaDe({ ...base, slug, operacion: "create", antes: null, despues: doc }),
        null,
      );
      assert.equal(
        entradaDe({
          ...base,
          slug,
          operacion: "update",
          antes: doc,
          despues: { ...doc, estado: "atendida" },
        }),
        null,
      );
      const borrado = entradaDe({
        ...base,
        slug,
        operacion: "delete",
        antes: doc,
        despues: null,
        campoTitulo: "nombre",
      });
      assert.deepEqual(borrado, {
        accion: "borrar",
        tipo: "coleccion",
        coleccion: slug,
        documentoId: "9",
        titulo: null,
        campos: [],
        usuario: 2,
        rol: "editor",
      });
    }
  });

  it("usuarios: sin título (el correo es un dato personal); el registro no se registra a sí mismo", () => {
    const e = entradaDe({
      ...base,
      slug: "users",
      operacion: "update",
      antes: { id: 5, email: "a@ejemplo.test", rol: "editor" },
      despues: { id: 5, email: "a@ejemplo.test", rol: "administrador" },
      campoTitulo: "email",
    });
    assert.equal(e?.titulo, null);
    assert.deepEqual(e?.campos, ["rol"]);
    assert.equal(
      entradaDe({
        ...base,
        slug: "registro-actividad",
        operacion: "create",
        antes: null,
        despues: { id: 1 },
      }),
      null,
    );
  });

  it("un global no lleva id", () => {
    const e = entradaDe({
      ...base,
      tipo: "global",
      slug: "pie",
      operacion: "update",
      antes: { id: 1, texto: "a" },
      despues: { id: 1, texto: "b" },
    });
    assert.equal(e?.documentoId, null);
    assert.equal(e?.tipo, "global");
  });
});

describe("retención", () => {
  it("12 meses por defecto, en una sola constante", () => {
    assert.equal(RETENCION_DIAS, 365);
    assert.equal(limiteRetencion(Date.parse("2026-11-28T00:00:00Z")), "2025-11-28T00:00:00.000Z");
  });

  it("limpia como mucho una vez cada 24 h", () => {
    const t = Date.parse("2026-11-28T00:00:00Z");
    assert.equal(tocaLimpiar(null, t), true);
    assert.equal(tocaLimpiar(t, t + 23 * 3600_000), false);
    assert.equal(tocaLimpiar(t, t + 24 * 3600_000), true);
  });

  it("«inicio-sesion» está preparada en las acciones (sin migración el día que se active)", () => {
    assert.ok(ACCIONES.some((a) => a.value === "inicio-sesion"));
  });
});
