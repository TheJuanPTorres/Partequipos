import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { aHttps, celdaDe, validarCopia } from "./cambios";

describe("cambios de saneamiento", () => {
  it("pasa a https solo los dos enlaces previstos", () => {
    const antes = JSON.stringify({
      a: "http://tumaquinaria.com.co",
      b: [{ url: "http://maquitecno.co/" }],
      c: "http://otro-sitio.ejemplo",
    });
    const despues = aHttps(antes)!;
    assert.deepEqual(JSON.parse(despues), {
      a: "https://tumaquinaria.com.co",
      b: [{ url: "https://maquitecno.co/" }],
      c: "http://otro-sitio.ejemplo",
    });
  });

  it("sin esos enlaces no hay cambio, y aplicarlo dos veces no cambia nada más", () => {
    assert.equal(aHttps('{"a":"https://tumaquinaria.com.co"}'), null);
    assert.equal(aHttps('{"a":"http://otro-sitio.ejemplo"}'), null);
    const una = aHttps('{"a":"http://maquitecno.co"}')!;
    assert.equal(aHttps(una), null);
  });

  it("solo conoce las cuatro celdas que toca", () => {
    assert.ok(celdaDe("paginas", "_status"));
    assert.ok(celdaDe("paginas_blocks_presentacion_imagen", "texto"));
    assert.equal(celdaDe("paginas", "titulo"), undefined);
    assert.equal(celdaDe("users", "email"), undefined);
    assert.equal(celdaDe("redirects", "hacia"), undefined);
  });

  it("acepta una copia bien formada", () => {
    const copia = [
      { tabla: "paginas", columna: "_status", id: "11", antes: "published", despues: "draft" },
    ];
    assert.deepEqual(validarCopia(copia), [{ ...copia[0], motivo: "" }]);
  });

  it("rechaza una copia que nombra otra tabla, otra columna o viene mal formada", () => {
    const base = { id: "1", antes: "a", despues: "b" };
    assert.throws(() => validarCopia([{ ...base, tabla: "users", columna: "email" }]));
    assert.throws(() => validarCopia([{ ...base, tabla: "paginas", columna: "slug" }]));
    assert.throws(() => validarCopia([{ ...base, tabla: 'paginas"; --', columna: "_status" }]));
    assert.throws(() => validarCopia([{ tabla: "paginas", columna: "_status", id: 1 }]));
    assert.throws(() => validarCopia({ tabla: "paginas" }));
    assert.throws(() => validarCopia([null]));
  });
});
