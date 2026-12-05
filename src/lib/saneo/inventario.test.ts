import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { claseDeDireccion, excluida, hostDeLaBase, sinCadena } from "./inventario";

describe("inventario de saneamiento", () => {
  it("una cadena de conexión mal formada no sale en el error", () => {
    // Inventadas: ninguna es una credencial real.
    const malas = [
      "postgres://usuario:CLAVE-INVENTADA@host con espacios/base",
      "usuario:CLAVE-INVENTADA@host.ejemplo/base",
      "https://usuario:CLAVE-INVENTADA@host.ejemplo/base",
      "CLAVE-INVENTADA",
    ];
    for (const mala of malas) {
      assert.throws(
        () => hostDeLaBase(mala),
        (e: unknown) => {
          const texto = `${String(e)} ${JSON.stringify(e, Object.getOwnPropertyNames(e as object))}`;
          assert.ok(!texto.includes("CLAVE-INVENTADA"), texto);
          assert.equal((e as Error).cause, undefined);
          return true;
        },
      );
    }
  });

  it("de una cadena válida solo da el host", () => {
    assert.equal(
      hostDeLaBase("postgresql://usuario:CLAVE-INVENTADA@host.ejemplo:5432/base?sslmode=require"),
      "host.ejemplo",
    );
  });

  it("quita la cadena de un mensaje de error ajeno", () => {
    const cadena = "postgres://usuario:CLAVE-INVENTADA@host.ejemplo/base";
    const limpio = sinCadena(
      `fallo al conectar con ${cadena} (otra: postgresql://a:b@c/d)`,
      cadena,
    );
    assert.ok(!limpio.includes("CLAVE-INVENTADA") && !limpio.includes("a:b@c"), limpio);
  });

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
