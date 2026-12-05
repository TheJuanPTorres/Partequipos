import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { claseDeDireccion, excluida } from "./inventario";

describe("inventario de saneamiento", () => {
  it("no lee las tablas con datos personales ni las internas", () => {
    for (const t of [
      "users",
      "users_sessions",
      "solicitudes",
      "_solicitudes_v",
      "registro_actividad",
      "busquedas_sin_resultado",
      "payload_preferences",
      "payload_preferences_rels",
      "payload_locked_documents_rels",
      "payload_migrations",
    ])
      assert.equal(excluida(t), true, t);
  });

  it("lee las tablas de contenido, también las que empiezan parecido", () => {
    for (const t of [
      "paginas",
      "_paginas_v",
      "redirects",
      "media",
      "usuarios_destacados",
      "cabecera_enlaces",
    ])
      assert.equal(excluida(t), false, t);
  });

  it("clasifica las direcciones fijas", () => {
    assert.equal(claseDeDireccion("https://partequipos.com/wp-content/uploads/a.jpg"), "wordpress");
    assert.equal(claseDeDireccion("https://partequipos.vercel.app/nosotros/"), "dominio-publicado");
    assert.equal(claseDeDireccion("https://partequipos-abc123-equipo.vercel.app/"), "vista-previa");
    assert.equal(claseDeDireccion("https://tienda.partequipos.com/x"), "tienda");
    assert.equal(claseDeDireccion("https://www.partequipos.com/nosotros/"), "dominio-viejo");
    assert.equal(claseDeDireccion("https://partequipos.com/"), "dominio-viejo");
    assert.equal(claseDeDireccion("http://localhost:3000/"), "localhost");
    assert.equal(claseDeDireccion("http://ejemplo.com.co"), "http");
  });

  it("deja pasar otro sitio por https y lo que no es una dirección", () => {
    assert.equal(claseDeDireccion("https://www.youtube.com/watch?v=x"), null);
    assert.equal(claseDeDireccion("https://nopartequipos.com/"), null);
    assert.equal(claseDeDireccion("no es una url"), null);
  });
});
