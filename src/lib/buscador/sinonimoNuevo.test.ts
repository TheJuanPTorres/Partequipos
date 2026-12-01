import assert from "node:assert/strict";
import { test } from "node:test";

import { buscarEnIndice, crearIndice } from "./motor";
import { agregarSinonimo, limpiarSinonimo, sugerenciasDeDestino } from "./sinonimoNuevo";
import { gruposDelPanel } from "./sinonimos";

test("sin sinónimos propios, abre la primera línea", () => {
  const r = agregarSinonimo("", "uñas de balde", "dientes");
  assert.deepEqual(r, {
    ok: true,
    texto: "uñas de balde = dientes",
    cambio: "nueva",
    termino: "uñas de balde",
    apunta: "dientes",
  });
  assert.equal(agregarSinonimo(null, "pajarita", "minicargador").ok, true);
});

test("añade una línea al final sin tocar las demás", () => {
  const actual = "dientes = gets = cuchillas\nmula, tractomula\n\n";
  const r = agregarSinonimo(actual, "pajarita", "minicargador");
  assert.ok(r.ok);
  assert.equal(r.cambio, "nueva");
  assert.equal(r.texto, "dientes = gets = cuchillas\nmula, tractomula\npajarita = minicargador");
});

test("si una línea ya tiene el destino, el término se suma a esa línea", () => {
  const r = agregarSinonimo("mula, tractomula\ndientes = gets", "uñas", "Géts");
  assert.ok(r.ok);
  assert.equal(r.cambio, "sumado");
  assert.equal(r.texto, "mula, tractomula\ndientes = gets = uñas");
});

test("si la línea ya tiene los dos, no cambia nada", () => {
  const actual = "dientes = gets = uñas";
  const r = agregarSinonimo(actual, "Uña", "dientes");
  assert.ok(r.ok);
  assert.equal(r.cambio, "estaba");
  assert.equal(r.texto, actual);
});

test("rechaza un destino vacío, sin letras o igual a lo buscado", () => {
  for (const apunta of ["", "   ", "= , ;", undefined, 7, "UÑAS  de Balde"]) {
    const r = agregarSinonimo("", "uñas de balde", apunta);
    assert.equal(r.ok, false, String(apunta));
  }
  assert.equal(agregarSinonimo("", "", "dientes").ok, false);
});

test("lo escrito no puede romper el formato de «Sinónimos propios»", () => {
  assert.equal(limpiarSinonimo("  dientes = gets,\ncuchillas; x  "), "dientes gets cuchillas x");
  assert.equal(limpiarSinonimo("a".repeat(200)).length, 80);
  const r = agregarSinonimo("", "bomba", "bomba hidráulica\notra = línea");
  assert.ok(r.ok);
  assert.equal(r.texto.split("\n").length, 1);
  assert.equal(gruposDelPanel(r.texto).length, 1);
});

test("con 500 líneas no añade otra (el buscador no la leería)", () => {
  const lleno = Array.from({ length: 500 }, (_, i) => `palabra${i}a = palabra${i}b`).join("\n");
  const r = agregarSinonimo(lleno, "pajarita", "minicargador");
  assert.equal(r.ok, false);
  // Sumar a una línea que ya existe sí se puede.
  assert.equal(agregarSinonimo(lleno, "pajarita", "palabra3b").ok, true);
});

test("por efecto: lo que no encontraba nada, con el sinónimo encuentra", () => {
  const docs = [
    {
      id: "categoria:1",
      tipo: "categoria" as const,
      titulo: "Herramientas de corte",
      href: "/repuestos/herramientas-de-corte/",
      campos: { descripcion: "Dientes y cuchillas para balde." },
    },
  ];
  const antes = crearIndice(docs as never, gruposDelPanel(""));
  assert.equal(buscarEnIndice(antes, "pajaritas", {}, 10).total, 0);
  const r = agregarSinonimo("", "pajaritas", "cuchillas");
  assert.ok(r.ok);
  const despues = crearIndice(docs as never, gruposDelPanel(r.texto));
  assert.ok(buscarEnIndice(despues, "pajaritas", {}, 10).total > 0);
});

test("las sugerencias son palabras conocidas, sin repetir, primero las del panel", () => {
  const s = sugerenciasDeDestino("tractomula = mula\nRetro = pajarita");
  assert.equal(s[0], "tractomula");
  assert.equal(s.filter((x) => x.toLowerCase() === "retro").length, 1);
  assert.ok(s.includes("excavadora"));
  assert.ok(s.length <= 60);
});
