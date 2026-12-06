import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { contactoDeSoporte } from "./soporte";

// Datos inventados (CLAUDE.md §9): nunca el contacto real.
describe("contacto de soporte de «Acerca del sitio»", () => {
  it("vacío o sin global: sin configurar", () => {
    assert.equal(contactoDeSoporte(null), null);
    assert.equal(contactoDeSoporte({}), null);
    assert.equal(contactoDeSoporte({ correo: "  ", whatsapp: "" }), null);
  });
  it("con correo y WhatsApp: los dos, con el enlace a wa.me sin signos", () => {
    const c = contactoDeSoporte({ correo: " soporte@ejemplo.com ", whatsapp: "+57 300 000 0000" });
    assert.deepEqual(c, {
      correo: "soporte@ejemplo.com",
      whatsapp: { numero: "+57 300 000 0000", href: "https://wa.me/573000000000" },
    });
  });
  it("solo correo, o solo WhatsApp", () => {
    assert.deepEqual(contactoDeSoporte({ correo: "soporte@ejemplo.com" }), {
      correo: "soporte@ejemplo.com",
      whatsapp: null,
    });
    assert.equal(contactoDeSoporte({ whatsapp: "+57 300 000 0000" })?.correo, null);
  });
  it("un número demasiado corto no inventa enlace", () => {
    assert.equal(contactoDeSoporte({ whatsapp: "123" }), null);
  });
});
