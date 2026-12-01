import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { enlaceWhatsApp } from "@/lib/whatsapp";

import { configContactoMarca, cotizacionDeMaquina } from "./configFormulario";

const base = { origen: "/x/", siteKey: "k", boton: "", marca: "Kobelco" };

describe("configContactoMarca", () => {
  it("marca o tipo: contacto con las preguntas de clasificación", () => {
    const c = configContactoMarca({ ...base, boton: "Enviar solicitud" });
    assert.equal(c.tipo, "contacto");
    assert.equal(c.clasificacion, true);
    assert.equal(c.conCiudad, false);
    assert.equal(c.titulo, "Contacto sobre repuestos Kobelco");
    assert.equal(c.textoBoton, "Enviar solicitud");
  });

  it("un nombre que ya empieza por «repuestos» no repite la palabra (punto 18)", () => {
    const c = configContactoMarca({ ...base, marca: "repuestos por categoría" });
    assert.equal(c.titulo, "Contacto sobre repuestos por categoría");
    assert.equal(
      configContactoMarca({ ...base, marca: "Repuestos por marca" }).titulo,
      "Contacto sobre Repuestos por marca",
    );
  });

  it("modelo: solicitud de repuesto con el modelo, ciudad y sin clasificación", () => {
    const c = configContactoMarca({ ...base, modelo: { id: 7, nombre: "SK200" } });
    assert.equal(c.tipo, "repuesto");
    assert.deepEqual(c.referencia, { tipo: "modelos-repuesto", id: 7, texto: "SK200" });
    assert.equal(c.clasificacion, false);
    assert.equal(c.conCiudad, true);
    assert.equal(c.textoBoton, "Enviar");
  });

  it("otra página (servicio técnico): sus textos y sus campos", () => {
    const c = configContactoMarca({
      ...base,
      formulario: { titulo: "Servicio", conCiudad: true, etiquetaMensaje: "¿Qué necesitas?" },
    });
    assert.equal(c.titulo, "Servicio");
    assert.equal(c.clasificacion, false);
    assert.equal(c.etiquetaMensaje, "¿Qué necesitas?");
  });

  it("ficha de maquinaria nueva: cotización con el equipo, Ciudad y «¿Qué necesitas?»", () => {
    const c = configContactoMarca({ ...base, equipo: { id: 12, nombre: "Excavadora ZX130-5B" } });
    assert.equal(c.tipo, "cotizacion");
    assert.deepEqual(c.referencia, {
      tipo: "equipos-nuevos",
      id: 12,
      texto: "Excavadora ZX130-5B",
    });
    assert.equal(c.clasificacion, false);
    assert.equal(c.conCiudad, true);
    assert.equal(c.etiquetaMensaje, "¿Qué necesitas?");
    assert.equal(c.titulo, "Cotización: Excavadora ZX130-5B");
  });

  it("producto de lubricante: cotización con el producto como referencia de texto", () => {
    const c = configContactoMarca({ ...base, producto: "Lubricante Eni I-RIDE RACING 5W-40" });
    assert.equal(c.tipo, "cotizacion");
    assert.deepEqual(c.referencia, { texto: "Lubricante Eni I-RIDE RACING 5W-40" });
    assert.equal(c.conCiudad, true);
    assert.equal(c.etiquetaMensaje, "¿Qué necesitas?");
    assert.equal(c.titulo, "Cotización: Lubricante Eni I-RIDE RACING 5W-40");
  });

  it("«Cotizar este equipo»: el equipo y el producto llevan la máquina ya escrita en el mensaje", () => {
    const m = "Quiero cotizar la Excavadora ZX130-5B. ";
    const equipo = configContactoMarca({
      ...base,
      equipo: { id: 12, nombre: "Excavadora ZX130-5B" },
      mensajeInicial: m,
    });
    assert.equal(equipo.mensajeInicial, m);
    const unidad = configContactoMarca({
      ...base,
      producto: "Excavadora Hitachi ZX350 2016",
      mensajeInicial: m,
    });
    assert.equal(unidad.mensajeInicial, m);
    // Sin mensaje inicial, no se añade la clave.
    assert.equal(
      "mensajeInicial" in configContactoMarca({ ...base, equipo: { id: 1, nombre: "X" } }),
      false,
    );
  });
});

describe("cotizacionDeMaquina (tanda 27, t3)", () => {
  const wa = enlaceWhatsApp("317 670 7071")!;
  const comun = { origen: "/listado/", siteKey: "k" };

  it("nueva: lo mismo que la ficha («Cotizar este equipo», #630), con la relación al equipo", () => {
    const nombre = "Excavadora Hitachi ZX130-5B";
    const ficha = configContactoMarca({
      ...comun,
      // La ficha lo arma así (`PaginaFichaNueva`).
      whatsapp: enlaceWhatsApp("317 670 7071", `Hola, quiero cotizar la ${nombre}.`),
      boton: "Enviar",
      marca: "Hitachi",
      equipo: { id: 7, nombre },
      mensajeInicial: `Quiero cotizar la ${nombre}. `,
      formulario: {
        titulo: `Cotización: ${nombre}`,
        conCiudad: true,
        etiquetaMensaje: "¿Qué necesitas?",
      },
    });
    const listado = cotizacionDeMaquina({
      ...comun,
      nombre: ` ${nombre} `,
      articulo: "la",
      equipoId: 7,
      whatsapp: wa,
    });
    assert.deepEqual(listado, ficha);
    assert.equal(listado.tipo, "cotizacion");
    assert.deepEqual(listado.referencia, { tipo: "equipos-nuevos", id: 7, texto: nombre });
  });

  it("usada: la máquina como texto (la solicitud no relaciona usadas), como su ficha", () => {
    const nombre = "Bulldozer Komatsu D39PX-21 2015";
    const r = cotizacionDeMaquina({ ...comun, nombre, articulo: "el", whatsapp: wa });
    assert.equal(r.tipo, "cotizacion");
    assert.deepEqual(r.referencia, { texto: nombre });
    assert.equal(r.mensajeInicial, `Quiero cotizar el ${nombre}. `);
    assert.equal(r.titulo, `Cotización: ${nombre}`);
    assert.equal(
      new URL(r.whatsapp!.href).searchParams.get("text"),
      `Hola, quiero cotizar el ${nombre}.`,
    );
  });

  it("sin WhatsApp de la empresa, la ventana va sin él", () => {
    assert.equal(
      cotizacionDeMaquina({ ...comun, nombre: "X", articulo: "el" }).whatsapp,
      undefined,
    );
  });
});
