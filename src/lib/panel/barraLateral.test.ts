import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  esAtajoBuscar,
  esAtajoPlegar,
  etiquetaRol,
  filtrarMenu,
  iniciales,
  leerGrupoAbierto,
  leerPlegado,
  nombreVisible,
  posicionGlobo,
  leerCookiePlegado,
  plegadoMasReciente,
  valorCookiePlegado,
  siguienteFoco,
} from "./barraLateral";

describe("leerPlegado", () => {
  it("lee la forma guardada y la de un booleano suelto", () => {
    assert.equal(leerPlegado({ plegado: true }), true);
    assert.equal(leerPlegado({ plegado: false }), false);
    assert.equal(leerPlegado(true), true);
  });
  it("sin preferencia o con basura: desplegado", () => {
    for (const v of [null, undefined, {}, "si", { plegado: "true" }, 1]) {
      assert.equal(leerPlegado(v), false, JSON.stringify(v));
    }
  });
});

describe("iniciales", () => {
  it("dos palabras: primera letra de cada una", () => {
    assert.equal(iniciales("Ana María", null), "AM");
    assert.equal(iniciales(null, "ana.perez@ejemplo.com"), "AP");
    assert.equal(iniciales(null, "editor_preview@ejemplo.com"), "EP");
  });
  it("una palabra: sus dos primeras letras; nada: «?»", () => {
    assert.equal(iniciales(null, "admin@ejemplo.com"), "AD");
    assert.equal(iniciales("", ""), "?");
    assert.equal(iniciales(undefined, undefined), "?");
  });
  it("tildes y eñes se conservan", () => {
    assert.equal(iniciales("Íñigo Ñúñez", null), "ÍÑ");
  });
});

describe("nombreVisible y etiquetaRol", () => {
  it("nombre o la parte del correo antes de la arroba", () => {
    assert.equal(nombreVisible("Ana", "x@y.com"), "Ana");
    assert.equal(nombreVisible(null, "ana.perez@ejemplo.com"), "ana.perez");
    assert.equal(nombreVisible(null, null), "Mi cuenta");
  });
  it("rol", () => {
    assert.equal(etiquetaRol("administrador"), "Administrador");
    assert.equal(etiquetaRol("editor"), "Editor");
    assert.equal(etiquetaRol(undefined), "Usuario");
  });
});

describe("posicionGlobo", () => {
  it("a la derecha del icono y centrado", () => {
    assert.deepEqual(posicionGlobo({ top: 100, bottom: 140, right: 52 }, 30, 900), {
      top: 105,
      left: 60,
    });
  });
  it("no se sale por arriba ni por abajo", () => {
    assert.equal(posicionGlobo({ top: 0, bottom: 10, right: 52 }, 30, 900).top, 4);
    assert.equal(posicionGlobo({ top: 880, bottom: 900, right: 52 }, 30, 900).top, 866);
  });
  it("sin sitio a la derecha, a la izquierda del botón y dentro de la pantalla", () => {
    // El botón de cerrar del cajón a 390: pegado al borde derecho del cajón de 343 px.
    const p = posicionGlobo({ top: 14, bottom: 46, left: 299, right: 331 }, 28, 844, 8, 120, 390);
    assert.equal(p.left, 299 - 8 - 120);
    const estrecha = posicionGlobo(
      { top: 0, bottom: 10, left: 10, right: 40 },
      28,
      844,
      8,
      300,
      320,
    );
    assert.ok(estrecha.left >= 4 && estrecha.left + 300 <= 316);
  });
});

describe("tanda 30 T3 v2", () => {
  it("grupo abierto guardado", () => {
    assert.equal(leerGrupoAbierto({ abierto: "Maquinaria" }), "Maquinaria");
    assert.equal(leerGrupoAbierto({ abierto: null }), null);
    assert.equal(leerGrupoAbierto({}), undefined);
    assert.equal(leerGrupoAbierto("x"), undefined);
  });
  it("buscar sin tildes ni mayúsculas, todas las palabras", () => {
    const grupos = [
      {
        nombre: "Maquinaria",
        entradas: [{ label: "Máquinas nuevas" }, { label: "Marcas (usadas)" }],
      },
      { nombre: "Lubricantes", entradas: [{ label: "Marcas" }, { label: "Líneas y productos" }] },
    ];
    assert.equal(filtrarMenu(grupos, ""), grupos);
    assert.deepEqual(
      filtrarMenu(grupos, "MAQUINAS").map((g) => g.entradas.map((e) => e.label)),
      [["Máquinas nuevas"]],
    );
    assert.deepEqual(
      filtrarMenu(grupos, "marcas usad").map((g) => g.entradas.map((e) => e.label)),
      [["Marcas (usadas)"]],
    );
    // El nombre del grupo coincide: sale entero.
    assert.equal(filtrarMenu(grupos, "lubri")[0]!.entradas.length, 2);
    // Grupo + entrada: «lubricantes marcas».
    assert.deepEqual(
      filtrarMenu(grupos, "lubricantes marcas").map((g) => g.nombre),
      ["Lubricantes"],
    );
    assert.deepEqual(filtrarMenu(grupos, "zzz"), []);
  });
  it("flechas, Inicio y Fin", () => {
    assert.equal(siguienteFoco(0, 5, "ArrowDown"), 1);
    assert.equal(siguienteFoco(4, 5, "ArrowDown"), 4);
    assert.equal(siguienteFoco(0, 5, "ArrowUp"), 0);
    assert.equal(siguienteFoco(-1, 5, "ArrowDown"), 0);
    assert.equal(siguienteFoco(2, 5, "Home"), 0);
    assert.equal(siguienteFoco(2, 5, "End"), 4);
    assert.equal(siguienteFoco(2, 5, "a"), null);
    assert.equal(siguienteFoco(0, 0, "ArrowDown"), null);
  });
  it("atajos", () => {
    assert.ok(esAtajoPlegar({ key: "b", ctrlKey: true }));
    assert.ok(esAtajoPlegar({ key: "B", metaKey: true }));
    assert.ok(esAtajoPlegar({ key: "[" }));
    assert.ok(!esAtajoPlegar({ key: "[", ctrlKey: true }));
    assert.ok(!esAtajoPlegar({ key: "b" }));
    assert.ok(!esAtajoPlegar({ key: "b", ctrlKey: true, shiftKey: true }));
    assert.ok(esAtajoBuscar({ key: "k", ctrlKey: true }));
    assert.ok(!esAtajoBuscar({ key: "k" }));
  });
});

describe("plegado: cookie y preferencia", () => {
  it("la cookie es del usuario y se lee igual que se escribe", () => {
    const v = valorCookiePlegado(7, true, 1000);
    assert.deepEqual(leerCookiePlegado(v, 7), { plegado: true, en: 1000 });
    assert.equal(leerCookiePlegado(v, 8), null);
    assert.equal(leerCookiePlegado("basura", 7), null);
    assert.equal(leerCookiePlegado(undefined, 7), null);
  });
  it("gana lo más reciente", () => {
    // La recarga llega antes que el POST: la preferencia aún dice desplegada, la cookie plegada.
    assert.equal(
      plegadoMasReciente({ plegado: false, en: 1000 }, { plegado: true, en: 2000 }),
      true,
    );
    // Cambiado después en otro equipo: manda la preferencia.
    assert.equal(
      plegadoMasReciente({ plegado: false, en: 3000 }, { plegado: true, en: 2000 }),
      false,
    );
    assert.equal(plegadoMasReciente({ plegado: true, en: null }, null), true);
    assert.equal(plegadoMasReciente({ plegado: true, en: null }, { plegado: false, en: 1 }), false);
  });
});
