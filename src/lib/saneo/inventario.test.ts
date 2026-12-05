import { describe, expect, it } from "vitest";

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
      expect(excluida(t), t).toBe(true);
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
      expect(excluida(t), t).toBe(false);
  });

  it("clasifica las direcciones fijas", () => {
    expect(claseDeDireccion("https://partequipos.com/wp-content/uploads/a.jpg")).toBe("wordpress");
    expect(claseDeDireccion("https://partequipos.vercel.app/nosotros/")).toBe("dominio-publicado");
    expect(claseDeDireccion("https://partequipos-abc123-equipo.vercel.app/")).toBe("vista-previa");
    expect(claseDeDireccion("https://tienda.partequipos.com/x")).toBe("tienda");
    expect(claseDeDireccion("https://www.partequipos.com/nosotros/")).toBe("dominio-viejo");
    expect(claseDeDireccion("https://partequipos.com/")).toBe("dominio-viejo");
    expect(claseDeDireccion("http://localhost:3000/")).toBe("localhost");
    expect(claseDeDireccion("http://ejemplo.com.co")).toBe("http");
  });

  it("deja pasar otro sitio por https y lo que no es una dirección", () => {
    expect(claseDeDireccion("https://www.youtube.com/watch?v=x")).toBeNull();
    expect(claseDeDireccion("https://nopartequipos.com/")).toBeNull();
    expect(claseDeDireccion("no es una url")).toBeNull();
  });
});
