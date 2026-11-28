import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { COLUMNAS, MAX_FILAS, aTexto, parsearValor } from "./columnas";
import { escribirCsv, huellaDeTexto, leerCsv } from "./csv";
import { csvDeMaquinas, textoPlano } from "./exportar";
import { leerManifiesto, manifiestoDe, planDeshacer } from "./manifiesto";
import { planear, type Contexto, type DocMaquina } from "./plan";

const usada = (over: Partial<DocMaquina> = {}): DocMaquina => ({
  id: 10,
  slug: "excavadora-qa-1",
  nombre: "QA-Excavadora 1",
  categoria: 3,
  marca: "Hitachi",
  anio: 2016,
  horometro: 8200,
  serial: "QA-SERIAL-1",
  disponible: true,
  fechaPublicacion: "2026-10-01T12:00:00.000Z",
  pestanaPortada: "categoria",
  ...over,
});

function ctxUsadas(existentes: DocMaquina[] = [usada()]): Contexto {
  return {
    coleccion: "equipos-usados",
    existentes,
    resolver: (rel, slug) => (rel === "categoria-usada" && slug === "excavadoras" ? 3 : null),
  };
}

const H = "id;slug;nombre;categoria;anio;horometro;disponible";

describe("valores de las celdas", () => {
  const col = (clave: string) => COLUMNAS["equipos-usados"].find((c) => c.clave === clave)!;
  it("número con coma, casilla Sí/No, fecha y opción; error legible si no", () => {
    assert.deepEqual(parsearValor(col("horometro"), "8.200,5"), {
      error: "Escribe un número (con punto o coma decimal).",
    });
    assert.deepEqual(parsearValor(col("horometro"), "8200,5"), { vacio: false, valor: 8200.5 });
    assert.deepEqual(parsearValor(col("disponible"), "sí"), { vacio: false, valor: true });
    assert.deepEqual(parsearValor(col("disponible"), "No"), { vacio: false, valor: false });
    assert.ok("error" in parsearValor(col("disponible"), "tal vez"));
    assert.deepEqual(parsearValor(col("fecha_publicacion"), "2026-11-29"), {
      vacio: false,
      valor: "2026-11-29T12:00:00.000Z",
    });
    assert.ok("error" in parsearValor(col("fecha_publicacion"), "29/11/2026"));
    assert.ok("error" in parsearValor(col("pestana_portada"), "otra"));
  });
  it("vacío no toca y «-» vacía", () => {
    assert.deepEqual(parsearValor(col("motor"), "  "), { vacio: true });
    assert.deepEqual(parsearValor(col("motor"), "-"), { vacio: false, valor: null });
  });
  it("la vista 360 solo acepta https://", () => {
    const c = COLUMNAS["equipos-nuevos"].find((x) => x.clave === "vista_360")!;
    assert.ok("error" in parsearValor(c, "http://x.ejemplo.test"));
    assert.ok("error" in parsearValor(c, "javascript:alert(1)"));
    assert.deepEqual(parsearValor(c, "https://x.ejemplo.test/v"), {
      vacio: false,
      valor: "https://x.ejemplo.test/v",
    });
  });
  it("aTexto: vacío, null y undefined son lo mismo; números y fechas estables", () => {
    assert.equal(aTexto(null, "texto"), "");
    assert.equal(aTexto(undefined, "numero"), "");
    assert.equal(aTexto("8200", "numero"), "8200");
    assert.equal(aTexto("2026-10-01T12:00:00.000Z", "fecha"), "2026-10-01");
    assert.equal(aTexto(true, "casilla"), "Sí");
  });
});

describe("CSV: lectura, escritura y huella", () => {
  it("ida y vuelta con BOM, comillas, punto y coma y apóstrofo de fórmulas", () => {
    const csv = escribirCsv(
      ["a", "b"],
      [
        ["x;y", "-5"],
        ['dice "hola"', "=SUMA(1)"],
      ],
    );
    assert.ok(csv.startsWith("﻿"));
    const r = leerCsv(csv);
    assert.deepEqual(r.cabecera, ["a", "b"]);
    assert.deepEqual(r.filas, [
      ["x;y", "-5"],
      ['dice "hola"', "=SUMA(1)"],
    ]);
  });
  it("la huella no cambia con el BOM ni con los saltos de línea, y sí con el contenido", () => {
    assert.equal(huellaDeTexto("a;b\r\n1;2\r\n"), huellaDeTexto("﻿a;b\n1;2\n"));
    assert.notEqual(huellaDeTexto("a;b\n1;2\n"), huellaDeTexto("a;b\n1;3\n"));
  });
});

describe("planear una importación", () => {
  it("cambia solo lo que cambia, con «antes → después»", () => {
    const p = planear(`${H}\n10;;;;2017;8200;Sí\n`, ctxUsadas());
    assert.equal(p.bloqueado, false);
    assert.deepEqual(p.resumen, { crear: 0, cambiar: 1, igual: 0 });
    const f = p.filas[0]!;
    assert.equal(f.accion, "cambiar");
    if (f.accion === "cambiar") {
      assert.deepEqual(
        f.cambios.map((c) => [c.campo, c.antes, c.despues]),
        [["anio", "2016", "2017"]],
      );
      assert.equal(f.cambios[0]?.valorAntes, 2016);
      assert.equal(f.cambios[0]?.valorDespues, 2017);
    }
  });
  it("una fila igual a lo guardado no cambia nada", () => {
    const p = planear(`${H}\n10;;QA-Excavadora 1;excavadoras;2016;8200;Sí\n`, ctxUsadas());
    assert.deepEqual(p.resumen, { crear: 0, cambiar: 0, igual: 1 });
  });
  it("las celdas vacías no tocan el dato y «-» lo vacía", () => {
    const vacio = planear(`id;serial\n10;\n`, ctxUsadas());
    assert.deepEqual(vacio.resumen, { crear: 0, cambiar: 0, igual: 1 });
    const quita = planear(`id;serial\n10;-\n`, ctxUsadas());
    const f = quita.filas[0];
    assert.equal(f?.accion, "cambiar");
    if (f?.accion === "cambiar") assert.equal(f.cambios[0]?.despues, "");
  });
  it("no se puede vaciar lo obligatorio", () => {
    const p = planear(`id;nombre\n10;-\n`, ctxUsadas());
    assert.equal(p.bloqueado, true);
    assert.equal(p.errores[0]?.columna, "nombre");
  });
  it("sin id, casa por slug dentro de su categoría; sin coincidencia, CREA oculta", () => {
    const casa = planear(
      `id;slug;categoria;anio\n;excavadora-qa-1;excavadoras;2020\n`,
      ctxUsadas(),
    );
    assert.deepEqual(casa.resumen, { crear: 0, cambiar: 1, igual: 0 });
    const crea = planear(
      `nombre;categoria;anio;serial\nQA-Nueva;excavadoras;2021;QA-SERIAL-9\n`,
      ctxUsadas(),
    );
    assert.deepEqual(crea.resumen, { crear: 1, cambiar: 0, igual: 0 });
    const f = crea.filas[0];
    assert.equal(f?.accion, "crear");
    if (f?.accion === "crear") {
      assert.deepEqual(f.datos, {
        nombre: "QA-Nueva",
        categoria: 3,
        anio: 2021,
        serial: "QA-SERIAL-9",
        disponible: false,
      });
    }
  });
  it("una máquina creada sale visible solo si el CSV lo dice", () => {
    const p = planear(`nombre;categoria;disponible\nQA-Visible;excavadoras;Sí\n`, ctxUsadas());
    const f = p.filas[0];
    assert.equal(f?.accion === "crear" && f.datos.disponible, true);
  });
  it("faltan obligatorios, relaciones inexistentes, ids que no existen: BLOQUEA todo", () => {
    for (const csv of [
      `nombre;categoria\n;excavadoras\n`,
      `nombre;categoria\nQA-X;inventada\n`,
      `id;anio\n999;2020\n`,
      `nombre;categoria;anio\nQA-X;excavadoras;mucho\n`,
      `nombre;categoria;columna_rara\nQA-X;excavadoras;x\n`,
    ]) {
      const p = planear(csv, ctxUsadas());
      assert.equal(p.bloqueado, true, csv);
    }
  });
  it("crear con «-» en un obligatorio BLOQUEA en la simulación", () => {
    const p = planear(
      `nombre;categoria
-;excavadoras
`,
      ctxUsadas(),
    );
    assert.equal(p.bloqueado, true);
    assert.equal(p.errores[0]?.columna, "nombre");
  });
  it("la misma máquina dos veces BLOQUEA", () => {
    const p = planear(`id;anio\n10;2017\n10;2018\n`, ctxUsadas());
    assert.equal(p.bloqueado, true);
  });
  it("más de 200 filas BLOQUEAN", () => {
    const filas = Array.from({ length: MAX_FILAS + 1 }, (_, i) => `QA-${i};excavadoras`).join("\n");
    const p = planear(`nombre;categoria\n${filas}\n`, ctxUsadas());
    assert.equal(p.bloqueado, true);
    assert.match(p.errores[0]?.mensaje ?? "", /máximo/);
  });
  it("las columnas de solo lectura se ignoran al importar", () => {
    const p = planear(`id;url_ficha;fotos;marca_usadas\n10;/x/;5;otra\n`, ctxUsadas());
    assert.deepEqual(p.resumen, { crear: 0, cambiar: 0, igual: 1 });
  });
  it("nuevas: el tipo se busca dentro de su marca", () => {
    const ctx: Contexto = {
      coleccion: "equipos-nuevos",
      existentes: [],
      resolver: (rel, slug, dentro) =>
        rel === "marca-maquinaria" && slug === "hitachi"
          ? 1
          : rel === "tipo-maquinaria" && slug === "excavadoras" && dentro === 1
            ? 7
            : null,
    };
    const ok = planear(`nombre;marca;tipo\nQA-ZX;hitachi;excavadoras\n`, ctx);
    assert.equal(ok.bloqueado, false);
    const f = ok.filas[0];
    assert.equal(f?.accion === "crear" && f.datos.tipo, 7);
    assert.equal(f?.accion === "crear" && f.datos.mostrarEnWeb, false);
    assert.equal(planear(`nombre;marca;tipo\nQA-ZX;yanmar;excavadoras\n`, ctx).bloqueado, true);
  });
});

describe("exportar", () => {
  it("una fila por máquina con relaciones por slug y las columnas de solo lectura", () => {
    const csv = csvDeMaquinas("equipos-usados", [
      {
        ...usada({ categoria: { id: 3, slug: "excavadoras" } as never }),
        imagenes: [1, 2, 3] as never,
      },
    ]);
    const { cabecera, filas } = leerCsv(csv);
    assert.deepEqual(cabecera.slice(0, 4), ["id", "slug", "nombre", "categoria"]);
    const f = Object.fromEntries(cabecera.map((c, i) => [c, filas[0]?.[i]]));
    assert.equal(f.id, "10");
    assert.equal(f.categoria, "excavadoras");
    assert.equal(f.fotos, "3");
    assert.equal(f.serial, "QA-SERIAL-1");
    assert.equal(
      f.url_ficha,
      "/maquinaria-pesada/maquinaria-pesada-usada/excavadoras/excavadora-qa-1/",
    );
  });
  it("lo exportado se vuelve a importar SIN cambios (ida y vuelta)", () => {
    const doc = usada({ categoria: { id: 3, slug: "excavadoras" } as never });
    const csv = csvDeMaquinas("equipos-usados", [doc]);
    const p = planear(csv, ctxUsadas([usada()]));
    assert.equal(p.bloqueado, false);
    assert.deepEqual(p.resumen, { crear: 0, cambiar: 0, igual: 1 });
  });
  it("el texto enriquecido sale como texto plano, un párrafo por línea", () => {
    const lexical = {
      root: {
        children: [
          { children: [{ text: "Primera " }, { text: "línea" }] },
          { children: [{ text: "Segunda" }] },
        ],
      },
    };
    assert.equal(textoPlano(lexical), "Primera línea\nSegunda");
    assert.equal(textoPlano(null), "");
  });
  it("una celda que parece fórmula sale neutralizada", () => {
    const csv = csvDeMaquinas("equipos-usados", [usada({ nombre: "=1+1" })]);
    assert.ok(csv.includes("'=1+1"));
  });
});

describe("manifiesto y deshacer", () => {
  const plan = planear(`id;anio;serial\n10;2017;-\n`, ctxUsadas());
  const m = manifiestoDe(plan, [55], new Date("2026-11-29T10:00:00Z"));

  it("guarda lo anterior y lo creado", () => {
    assert.deepEqual(m.creados, [55]);
    assert.deepEqual(m.cambios[0]?.campos, [
      { campo: "anio", antes: 2016, despues: 2017 },
      { campo: "serial", antes: "QA-SERIAL-1", despues: null },
    ]);
  });
  it("lo valida: otra colección, dañado o con un campo que el CSV no escribe", () => {
    assert.equal(leerManifiesto(JSON.stringify(m), "equipos-usados").ok, true);
    assert.equal(leerManifiesto(JSON.stringify(m), "equipos-nuevos").ok, false);
    assert.equal(leerManifiesto("no json", "equipos-usados").ok, false);
    const malo = {
      ...m,
      cambios: [{ id: 10, campos: [{ campo: "imagenes", antes: [1], despues: [] }] }],
    };
    assert.equal(leerManifiesto(JSON.stringify(malo), "equipos-usados").ok, false);
  });
  it("devuelve cada campo a lo que había y deja ocultas las creadas, sin borrar", () => {
    const ahora = new Map<number, Record<string, unknown>>([
      [10, { anio: 2017, serial: null }],
      [55, { disponible: false }],
    ]);
    const d = planDeshacer(m, ahora, new Set(["categoria"]));
    assert.deepEqual(d.restaurar, [{ id: 10, data: { anio: 2016, serial: "QA-SERIAL-1" } }]);
    assert.deepEqual(d.ocultar, [55]);
    assert.deepEqual(d.avisos, []);
  });
  it("si alguien cambió un campo después, no se toca y se avisa", () => {
    const ahora = new Map<number, Record<string, unknown>>([
      [10, { anio: 2022, serial: null }],
      [55, { disponible: true }],
    ]);
    const d = planDeshacer(m, ahora, new Set());
    assert.deepEqual(d.restaurar, [{ id: 10, data: { serial: "QA-SERIAL-1" } }]);
    assert.equal(d.avisos.length, 1);
    assert.match(d.avisos[0] ?? "", /anio.*cambiaron después/);
  });
  it("una máquina que ya no existe se avisa y no rompe", () => {
    const d = planDeshacer(m, new Map(), new Set());
    assert.deepEqual(d.restaurar, []);
    assert.deepEqual(d.ocultar, []);
    assert.equal(d.avisos.length, 2);
  });
});
