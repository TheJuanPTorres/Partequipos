import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { aHttps, cadenaDesviada, celdaDe, hostNoEsperado, validarCopia } from "./cambios";

describe("cambios de saneamiento", () => {
  it("pasa a https solo los dos enlaces previstos", () => {
    const antes = JSON.stringify({
      a: "http://tumaquinaria.com.co",
      b: [{ url: "http://maquitecno.co/" }],
      c: "http://otro-sitio.ejemplo",
    });
    const { texto: despues, cambiados } = aHttps(antes)!;
    assert.equal(cambiados, 2);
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
    assert.equal(aHttps(una.texto), null);
  });

  it("no toca una dirección más larga que empiece igual", () => {
    assert.equal(aHttps('{"a":"http://maquitecno.com"}'), null);
    assert.equal(aHttps('{"a":"http://tumaquinaria.com.co.otro.sitio/x"}'), null);
    assert.equal(aHttps('{"a":"http://maquitecno.co-otro"}'), null);
    // Sí: seguido de barra, de comillas o de un punto final de frase.
    assert.equal(aHttps('{"a":"http://maquitecno.co/x"}')!.cambiados, 1);
    assert.equal(aHttps('{"a":"Visita http://tumaquinaria.com.co. Gracias"}')!.cambiados, 1);
  });

  it("la guarda de la base: solo pasa el host entero o su primer segmento", () => {
    const host = "ep-ejemplo-123-pooler.c-1.region.aws.ejemplo.tech";
    assert.equal(hostNoEsperado(host, host), null);
    assert.equal(hostNoEsperado(host, "ep-ejemplo-123-pooler"), null);
    assert.equal(hostNoEsperado(host, "  EP-Ejemplo-123-Pooler "), null);
  });

  it("la guarda de la base: para si falta o no coincide", () => {
    const host = "ep-ejemplo-123-pooler.c-1.region.aws.ejemplo.tech";
    assert.match(hostNoEsperado(host, undefined)!, /falta/);
    assert.match(hostNoEsperado(host, "")!, /falta/);
    assert.match(hostNoEsperado(host, "   ")!, /falta/);
    // Otra base, un trozo, un segmento que no es el primero, o el host con algo más.
    for (const otro of [
      "ep-otra-456-pooler",
      "ep-ejemplo",
      "ep-ejemplo-123",
      "c-1",
      "ejemplo.tech",
      `${host}.otro`,
      "ep-ejemplo-123-pooler.c-1",
    ]) {
      assert.match(hostNoEsperado(host, otro)!, /no es el de la cadena/, otro);
    }
    assert.match(hostNoEsperado("", "algo")!, /no es el de la cadena/);
  });

  it("la cadena no puede mandar la conexión a otro sitio con sus parámetros", () => {
    // Inventadas: ninguna es una credencial real.
    const base = "postgresql://usuario:CLAVE-INVENTADA@host-a.ejemplo.tech/base";
    assert.equal(cadenaDesviada(base), null);
    assert.equal(cadenaDesviada(`${base}?sslmode=require&channel_binding=require`), null);
    for (const cola of [
      "?host=host-b.ejemplo.tech",
      "?sslmode=require&host=host-b.ejemplo.tech",
      "?hostaddr=10.0.0.5",
      "?port=6543",
      "?user=otro",
      "?password=otra",
      "?database=otra",
      "?dbname=otra",
      "?options=-c%20search_path%3Dotro",
      "?HOST=host-b.ejemplo.tech",
    ]) {
      const motivo = cadenaDesviada(base + cola);
      assert.ok(motivo, cola);
      assert.ok(!/CLAVE-INVENTADA|host-b|10\.0\.0\.5|otr[ao]/.test(motivo), motivo);
    }
    // Sin usuario o sin base: el cliente los tomaría del entorno.
    assert.match(cadenaDesviada("postgresql://host-a.ejemplo.tech/base")!, /usuario o el nombre/);
    assert.match(
      cadenaDesviada("postgresql://usuario@host-a.ejemplo.tech")!,
      /usuario o el nombre/,
    );
    assert.match(
      cadenaDesviada("postgresql://usuario@host-a.ejemplo.tech/")!,
      /usuario o el nombre/,
    );
    // Un host codificado (ruta de socket) o una cadena que no es una URL.
    assert.ok(cadenaDesviada("postgresql://usuario:CLAVE-INVENTADA@%2Fvar%2Frun/base"));
    const rota = cadenaDesviada("postgresql://usuario:CLAVE-INVENTADA@host con espacios/base");
    assert.ok(rota && !rota.includes("CLAVE-INVENTADA"));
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

  it("rechaza una copia con un cambio que el script no hace, aunque la celda sea suya", () => {
    const estado = { tabla: "paginas", columna: "_status", id: "5" };
    // Publicar una página, o un estado inventado.
    assert.throws(() => validarCopia([{ ...estado, antes: "draft", despues: "published" }]));
    assert.throws(() => validarCopia([{ ...estado, antes: "published", despues: "otro" }]));
    // Otro texto en un bloque, que no es pasar esos dos enlaces a https.
    const texto = { tabla: "paginas_blocks_presentacion_imagen", columna: "texto", id: "x" };
    assert.throws(() => validarCopia([{ ...texto, antes: '{"a":"1"}', despues: '{"a":"2"}' }]));
    assert.throws(() =>
      validarCopia([
        { ...texto, antes: '{"a":"http://maquitecno.co"}', despues: '{"a":"https://otro.sitio"}' },
      ]),
    );
    assert.equal(
      validarCopia([
        {
          ...texto,
          antes: '{"a":"http://maquitecno.co"}',
          despues: '{"a":"https://maquitecno.co"}',
        },
      ]).length,
      1,
    );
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
