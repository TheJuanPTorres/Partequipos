import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deflateSync } from "node:zlib";

import { contarPaginasPdf, mayorCuenta } from "./contarPaginas";

const bytes = (texto: string) => Uint8Array.from(Buffer.from(texto, "latin1"));

describe("mayorCuenta", () => {
  it("la cuenta del nodo raíz: la mayor del árbol de páginas", () => {
    const texto = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R 4 0 R] /Count 12 >> endobj",
      "3 0 obj << /Type /Pages /Parent 2 0 R /Count 5 >> endobj",
      "4 0 obj << /Count 7 /Parent 2 0 R /Type/Pages >> endobj",
      "5 0 obj << /Type /Page /Parent 3 0 R >> endobj",
    ].join("\n");
    assert.equal(mayorCuenta(texto), 12);
  });

  it("salta los diccionarios de dentro del nodo", () => {
    const texto =
      "2 0 obj << /Type /Pages /Resources << /Font << /F1 9 0 R >> >> /Kids [3 0 R] /Count 3 >> endobj";
    assert.equal(mayorCuenta(texto), 3);
    const antes =
      "2 0 obj << /Resources << /Font << /F1 9 0 R >> >> /Count 4 /Type /Pages >> endobj";
    assert.equal(mayorCuenta(antes), 4);
  });

  it("no confunde una página con el nodo de páginas", () => {
    assert.equal(mayorCuenta("5 0 obj << /Type /Page /Count 99 >> endobj"), null);
  });
});

describe("contarPaginasPdf", () => {
  it("un PDF con los objetos a la vista", async () => {
    const pdf = bytes("%PDF-1.4\n1 0 obj << /Type /Pages /Kids [2 0 R] /Count 2 >> endobj\n%%EOF");
    assert.equal(await contarPaginasPdf(pdf), 2);
  });

  it("un PDF 1.5+ con el árbol de páginas en un objeto comprimido", async () => {
    const dentro = Buffer.from(
      "7 0 8 60 << /Type /Catalog >> << /Type /Pages /Count 31 >>",
      "latin1",
    );
    const comprimido = deflateSync(dentro);
    const pdf = Buffer.concat([
      Buffer.from(
        `%PDF-1.7\n3 0 obj << /Type /ObjStm /N 2 /First 8 /Filter /FlateDecode /Length ${comprimido.length} >>\nstream\r\n`,
        "latin1",
      ),
      comprimido,
      Buffer.from("\nendstream endobj\n%%EOF", "latin1"),
    ]);
    assert.equal(await contarPaginasPdf(Uint8Array.from(pdf)), 31);
  });

  it("si no lo encuentra, o no es un PDF, no inventa un número", async () => {
    assert.equal(
      await contarPaginasPdf(bytes("%PDF-1.7\n1 0 obj << /Type /Catalog >> endobj")),
      null,
    );
    assert.equal(await contarPaginasPdf(bytes("<html>/Type /Pages /Count 3</html>")), null);
  });
});
