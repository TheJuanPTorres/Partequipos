import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

/*
 * GUARDARRAÍL DE «MOSTRAR LA CABECERA / EL PIE DEL SITIO» (tanda 28, tarea 2). Va por marcador y
 * `:has()` (como `PieSinTarjeta`), así que lo que se puede romper sin ningún error es que el
 * atributo del marcador y el del CSS dejen de coincidir, o que se pierda lo que tiene que quedar.
 */

const leer = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf8");
const marco = leer("src/components/layout/MarcoDePagina.tsx");

describe("cabecera y pie ocultables", () => {
  it("el CSS de la cabecera y del pie usa los mismos atributos que los marcadores", () => {
    assert.match(marco, /ATRIBUTO_SIN_CABECERA = "data-sin-cabecera"/);
    assert.match(marco, /ATRIBUTO_SIN_PIE = "data-sin-pie"/);
    assert.match(
      leer("src/components/layout/cabecera.module.css"),
      /:global\(body:has\(\[data-sin-cabecera\]\)\) \.cabecera \{\s*display: none;/,
    );
    assert.match(
      leer("src/components/layout/pie.module.css"),
      /:global\(body:has\(\[data-sin-pie\]\)\) \.pie \{\s*display: none;/,
    );
    assert.match(leer("src/app/(site)/globals.css"), /html:has\(\[data-sin-cabecera\]\)/);
  });

  it("sin pie queda una línea con © y la política de tratamiento de datos", () => {
    assert.match(marco, /©/);
    assert.match(marco, /href=\{RUTA_POLITICA_DATOS\}/);
    assert.equal(
      leer("src/lib/formularios/autorizacionDatos.ts").match(
        /RUTA_POLITICA_DATOS = "([^"]+)"/,
      )?.[1],
      "/tratamiento-de-datos/",
    );
  });

  it("«Saltar al contenido» y el WhatsApp siguen fuera de la cabecera y del pie", () => {
    const layout = leer("src/app/(site)/layout.tsx");
    const salto = layout.indexOf('href="#contenido"');
    assert.ok(
      salto > 0 && salto < layout.indexOf("<Header />"),
      "el salto va antes de la cabecera",
    );
    assert.ok(
      layout.indexOf("<WhatsApp />") > layout.indexOf("<Footer />"),
      "WhatsApp, fuera del pie",
    );
  });

  it("la portada no tiene las opciones y la página las aplica", () => {
    const coleccion = leer("src/collections/PaginaInstitucional.ts");
    for (const campo of ["mostrarCabecera", "mostrarPie"]) {
      const i = coleccion.indexOf(`name: "${campo}"`);
      assert.ok(i > 0, campo);
      const cuerpo = coleccion.slice(i, i + 600);
      assert.match(cuerpo, /defaultValue: true/, campo);
      assert.match(cuerpo, /condition: \(data\) => data\?\.slug !== "inicio"/, campo);
    }
    const pagina = leer("src/app/(site)/[...slug]/page.tsx");
    assert.match(pagina, /clave !== SLUG_PORTADA/);
    assert.match(pagina, /<MarcoDePagina/);
  });
});
