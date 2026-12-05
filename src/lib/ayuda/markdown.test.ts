import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { anclaDe, enLinea, leerMarkdown, textoPlano } from "./markdown";

describe("Markdown del manual", () => {
  it("anclas sin tildes ni signos", () => {
    assert.equal(anclaDe("Pasos: añadir un equipo"), "pasos-anadir-un-equipo");
  });

  it("en línea: negrita, cursiva, código y enlace", () => {
    const l = enLinea("Pulsa **Guardar** y *espera* el `aviso` en [Ayuda](otro.md#x).");
    assert.deepEqual(
      l.map((x) => x.tipo),
      ["texto", "negrita", "texto", "cursiva", "texto", "codigo", "texto", "enlace", "texto"],
    );
    assert.equal(textoPlano(l), "Pulsa Guardar y espera el aviso en Ayuda.");
  });

  it("un asterisco suelto no abre cursiva", () => {
    assert.equal(textoPlano(enLinea("2 * 3 = 6")), "2 * 3 = 6");
  });

  it("bloques: comentarios fuera, ayuda atada al título siguiente", () => {
    const b = leerMarkdown(
      [
        "<!-- Registro interno: no sale. -->",
        "<!-- ayuda: equipos-nuevos, marcas -->",
        "# Maquinaria nueva",
        "",
        "Texto de",
        "dos líneas.",
        "",
        "1. Uno",
        "   - Sub **a**",
        "2. Dos",
        "",
        "> **Ojo.** Una cita.",
        "",
        "| Campo | Ayuda |",
        "| --- | --- |",
        "| Nombre | El **título** |",
        "",
        "![Ficha de un equipo](capturas/x.jpg)",
        "## Otro",
      ].join("\n"),
    );
    assert.deepEqual(
      b.map((x) => x.tipo),
      ["titulo", "parrafo", "lista", "cita", "tabla", "imagen", "titulo"],
    );
    const [h1, p, lista, , tabla, imagen, h2] = b;
    assert.ok(h1?.tipo === "titulo" && h1.id === "maquinaria-nueva");
    assert.deepEqual(h1.ayuda, ["equipos-nuevos", "marcas"]);
    assert.ok(h2?.tipo === "titulo" && h2.ayuda.length === 0);
    assert.ok(p?.tipo === "parrafo" && textoPlano(p.contenido) === "Texto de dos líneas.");
    assert.ok(lista?.tipo === "lista" && lista.ordenada && lista.elementos.length === 2);
    assert.equal(lista.elementos[0]?.sublista?.tipo, "lista");
    assert.ok(tabla?.tipo === "tabla" && tabla.filas.length === 1);
    assert.ok(imagen?.tipo === "imagen" && imagen.alt === "Ficha de un equipo");
    assert.doesNotMatch(JSON.stringify(b), /Registro interno/);
  });

  it("anclas únicas dentro de un capítulo", () => {
    const b = leerMarkdown("## Pasos\n\n## Pasos\n");
    assert.deepEqual(
      b.map((x) => (x.tipo === "titulo" ? x.id : "")),
      ["pasos", "pasos-2"],
    );
  });
});
