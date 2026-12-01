import type { ComponentProps } from "react";

import type { FormularioSolicitud } from "@/components/forms/FormularioSolicitud";
import { conMensaje } from "@/lib/whatsapp";

/**
 * Lo que necesita la VENTANA EMERGENTE para pintar el formulario de una página:
 * las mismas propiedades del formulario del final de la página (todas
 * serializables, porque cruzan de servidor a cliente), sin la variante, que la
 * decide la ventana. Cada página las construye con el mismo código que usa para
 * su formulario, así que la ventana y la página nunca discrepan.
 */
export type ConfigFormulario = Omit<ComponentProps<typeof FormularioSolicitud>, "variante">;

type Entrada = {
  origen: string;
  siteKey: string | null;
  whatsapp?: { href: string; etiqueta: string };
  boton: string;
  marca: string;
  /** Página de modelo: solicitud de repuesto con el modelo preseleccionado. */
  modelo?: { id: number; nombre: string };
  /** Otra página con el bloque de contacto (servicio técnico, lubricantes…). */
  formulario?: { titulo: string; conCiudad?: boolean; etiquetaMensaje?: string };
  /**
   * Ficha de maquinaria nueva (2026-10-21): cotización con el equipo como
   * referencia, como el formulario de la ficha V2. Va con `formulario`.
   */
  equipo?: { id: number; nombre: string };
  /** Texto con el que empieza «¿Qué necesitas?» (R4 de repuestos, 2026-10-21). */
  mensajeInicial?: string;
  /**
   * Producto de una línea de lubricantes (2026-10-22): cotización con el producto como
   * referencia de texto (no es un documento propio: vive dentro de su línea).
   */
  producto?: string;
};

/**
 * «Contacto sobre repuestos Hitachi»: la palabra «repuestos» solo se antepone si el nombre no la
 * trae ya («repuestos por categoría» daba «repuestos repuestos por categoría»).
 */
export function tituloContactoRepuestos(nombre: string): string {
  const limpio = nombre.trim();
  return /\brepuestos\b/i.test(limpio)
    ? `Contacto sobre ${limpio}`
    : `Contacto sobre repuestos ${limpio}`;
}

/** Las propiedades del formulario de `ContactoMarca`, compartidas con su ventana emergente. */
export function configContactoMarca(e: Entrada): ConfigFormulario {
  const { modelo, formulario, equipo, producto } = e;
  if (producto) {
    return {
      tipo: "cotizacion",
      origen: e.origen,
      siteKey: e.siteKey,
      whatsapp: e.whatsapp,
      referencia: { texto: producto },
      titulo: formulario?.titulo ?? `Cotización: ${producto}`,
      textoBoton: e.boton || "Enviar",
      clasificacion: false,
      conCiudad: formulario?.conCiudad ?? true,
      etiquetaMensaje: formulario?.etiquetaMensaje ?? "¿Qué necesitas?",
      ...(e.mensajeInicial ? { mensajeInicial: e.mensajeInicial } : {}),
    };
  }
  if (equipo) {
    return {
      tipo: "cotizacion",
      origen: e.origen,
      siteKey: e.siteKey,
      whatsapp: e.whatsapp,
      referencia: { tipo: "equipos-nuevos", id: equipo.id, texto: equipo.nombre },
      titulo: formulario?.titulo ?? `Cotización: ${equipo.nombre}`,
      textoBoton: e.boton || "Enviar",
      clasificacion: false,
      conCiudad: formulario?.conCiudad ?? true,
      etiquetaMensaje: formulario?.etiquetaMensaje ?? "¿Qué necesitas?",
      ...(e.mensajeInicial ? { mensajeInicial: e.mensajeInicial } : {}),
    };
  }
  return {
    tipo: modelo ? "repuesto" : "contacto",
    origen: e.origen,
    siteKey: e.siteKey,
    whatsapp: e.whatsapp,
    referencia: modelo
      ? { tipo: "modelos-repuesto", id: modelo.id, texto: modelo.nombre }
      : undefined,
    titulo: formulario?.titulo ?? tituloContactoRepuestos(e.marca),
    textoBoton: e.boton || "Enviar",
    clasificacion: !modelo && !formulario,
    conCiudad: formulario ? Boolean(formulario.conCiudad) : Boolean(modelo),
    etiquetaMensaje: formulario
      ? formulario.etiquetaMensaje
      : modelo
        ? "¿En qué estás interesado?"
        : undefined,
    ...(e.mensajeInicial ? { mensajeInicial: e.mensajeInicial } : {}),
  };
}

/**
 * «COTIZAR» DE UNA MÁQUINA FUERA DE SU FICHA (tanda 27, t3; Juan Pablo, 2026-12-01): los
 * listados de usadas y de nuevas, las tarjetas de las páginas de marca, de tipo y de categoría…
 * abren la MISMA ventana que «Cotizar este equipo» de la ficha (#630): cotización con la máquina
 * como referencia (relación y texto en nueva; solo texto en usada, que la solicitud no puede
 * relacionar), el mensaje ya escrito con su nombre y el WhatsApp de la ventana con la máquina
 * (la URL de la página la añade `WhatsAppFlotante` al usarlo). Es la entrada de
 * `configContactoMarca` que arman las fichas (`PaginaFichaNueva` y la de usada), con los mismos
 * textos; `configFormulario.test.ts` lo comprueba.
 */
export function cotizacionDeMaquina(e: {
  /** Nombre de la máquina, como en su ficha. */
  nombre: string;
  /** «la» o «el», con el género de su tipo o categoría (`articuloDefinido`), como en la ficha. */
  articulo: string;
  /** Solo maquinaria nueva: el equipo, para la relación de la solicitud. */
  equipoId?: number;
  origen: string;
  siteKey: string | null;
  /** El WhatsApp de la empresa (sin mensaje): se le pone el de la máquina. */
  whatsapp?: { href: string; etiqueta: string };
  boton?: string;
}): ConfigFormulario {
  const nombre = e.nombre.trim();
  return configContactoMarca({
    origen: e.origen,
    siteKey: e.siteKey,
    whatsapp: e.whatsapp
      ? conMensaje(e.whatsapp, `Hola, quiero cotizar ${e.articulo} ${nombre}.`)
      : undefined,
    boton: e.boton ?? "Enviar",
    marca: "",
    ...(e.equipoId !== undefined ? { equipo: { id: e.equipoId, nombre } } : { producto: nombre }),
    mensajeInicial: `Quiero cotizar ${e.articulo} ${nombre}. `,
    formulario: {
      titulo: `Cotización: ${nombre}`,
      conCiudad: true,
      etiquetaMensaje: "¿Qué necesitas?",
    },
  });
}
