import { CAMPO_AUTORIZACION, MENSAJE_AUTORIZACION } from "@/lib/formularios/autorizacionDatos";
import { CAMPO_TIEMPO, CAMPO_TRAMPA } from "@/lib/formularios/camposAntiSpam";
import { MENSAJE_TELEFONO, telefonoValido } from "@/lib/validation/telefono";

import {
  CAMPO_FORMULARIO,
  CAMPO_TERMINOS,
  MAX_CAMPO,
  NO,
  SI,
  nombreDeCampo,
  type CampoDef,
  type FormularioDef,
} from "./tipos";

/**
 * VALIDACIÓN EN EL SERVIDOR de un envío del constructor: CADA campo se comprueba contra su
 * definición (tipo, obligatorio y opciones permitidas) y se RECHAZA todo campo que no exista en el
 * formulario. Lo que valide el navegador es cortesía; solo cuenta esto (CLAUDE.md §5). Pura, sin
 * Zod, con pruebas.
 *
 * Además de los campos definidos, un envío lleva solo los del sistema: el id del formulario, el
 * campo trampa, la hora de apertura, el token de Turnstile, la casilla de datos (SIEMPRE, añadida
 * por código: no depende de la definición) y los términos, si el formulario los pide.
 */

export const MENSAJES = {
  obligatorio: "Este campo es obligatorio.",
  correo: "Ese correo no parece válido.",
  numero: "Escribe un número válido.",
  opcion: "Elige una de las opciones de la lista.",
  siNo: "Elige Sí o No.",
  casilla: "Marca esta casilla para continuar.",
  terminos: "Para enviar tienes que aceptar los términos y condiciones.",
  largo: (max: number) => `No puede pasar de ${max} caracteres.`,
  desconocido: "El envío trae un campo que este formulario no tiene. Recarga la página.",
  multiple: "Este campo solo admite un valor.",
} as const;

/** Los nombres de campo del sistema (el resto de los permitidos son los definidos). */
const DEL_SISTEMA = new Set([
  CAMPO_FORMULARIO,
  CAMPO_AUTORIZACION,
  CAMPO_TERMINOS,
  CAMPO_TRAMPA,
  CAMPO_TIEMPO,
  "cf-turnstile-response",
  // La ruta de la página desde la que se envía (campo oculto, como en las solicitudes).
  "origen",
]);

export type ValorGuardado = {
  clave: string;
  etiqueta: string;
  tipo: CampoDef["tipo"];
  /** Texto limpio (lo que se ve en el panel y en el CSV). Vacío si no se contestó. */
  valor: string;
};

export type ResultadoValidacion =
  | {
      ok: true;
      valores: ValorGuardado[];
      /** `null` si el formulario no pide términos; si los pide, siempre `true`. */
      terminos: boolean | null;
    }
  | { ok: false; errores: Record<string, string> };

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function texto(datos: FormData, nombre: string): { v: string; varios: boolean } {
  const todos = datos.getAll(nombre);
  const primero = todos[0];
  return { v: typeof primero === "string" ? primero : "", varios: todos.length > 1 };
}

function validarCampo(c: CampoDef, bruto: string): { valor: string } | { error: string } {
  const v = bruto.trim();
  if (c.tipo === "casilla") {
    if (bruto === "on") return { valor: SI };
    return c.obligatorio ? { error: MENSAJES.casilla } : { valor: NO };
  }
  if (v === "") return c.obligatorio ? { error: MENSAJES.obligatorio } : { valor: "" };

  switch (c.tipo) {
    case "texto":
      return v.length > MAX_CAMPO.texto ? { error: MENSAJES.largo(MAX_CAMPO.texto) } : { valor: v };
    case "area":
      return v.length > MAX_CAMPO.area ? { error: MENSAJES.largo(MAX_CAMPO.area) } : { valor: v };
    case "correo":
      if (v.length > MAX_CAMPO.correo) return { error: MENSAJES.largo(MAX_CAMPO.correo) };
      return CORREO.test(v) ? { valor: v.toLowerCase() } : { error: MENSAJES.correo };
    case "telefono":
      if (v.length > MAX_CAMPO.telefono) return { error: MENSAJES.largo(MAX_CAMPO.telefono) };
      return telefonoValido(v) ? { valor: v } : { error: MENSAJE_TELEFONO };
    case "numero": {
      if (v.length > MAX_CAMPO.numero) return { error: MENSAJES.numero };
      const n = Number(v.replace(",", "."));
      return /^-?\d+([.,]\d+)?$/.test(v) && Number.isFinite(n)
        ? { valor: v }
        : { error: MENSAJES.numero };
    }
    case "lista":
    case "opciones": {
      const o = c.opciones.find((x) => x.valor === v);
      return o ? { valor: o.etiqueta } : { error: MENSAJES.opcion };
    }
    case "si-no":
      if (v === "si") return { valor: SI };
      if (v === "no") return { valor: NO };
      return { error: MENSAJES.siNo };
  }
}

/** Valida un envío contra la definición. No escribe nada. */
export function validarRespuesta(def: FormularioDef, datos: FormData): ResultadoValidacion {
  const errores: Record<string, string> = {};
  const definidos = new Set(def.campos.map((c) => nombreDeCampo(c.clave)));

  // 1. Todo campo del envío tiene que existir (los internos de React, `$ACTION…`, se ignoran).
  for (const nombre of new Set(Array.from(datos.keys()))) {
    if (nombre.startsWith("$ACTION")) continue;
    if (DEL_SISTEMA.has(nombre) || definidos.has(nombre)) continue;
    errores[CAMPO_FORMULARIO] = MENSAJES.desconocido;
    break;
  }
  // El de los términos solo existe si el formulario los pide.
  if (!def.terminos && datos.has(CAMPO_TERMINOS)) errores[CAMPO_FORMULARIO] = MENSAJES.desconocido;

  // 2. Cada campo definido.
  const valores: ValorGuardado[] = [];
  for (const c of def.campos) {
    const nombre = nombreDeCampo(c.clave);
    const { v, varios } = texto(datos, nombre);
    if (varios) {
      errores[nombre] = MENSAJES.multiple;
      continue;
    }
    const r = validarCampo(c, v);
    if ("error" in r) errores[nombre] = r.error;
    else valores.push({ clave: c.clave, etiqueta: c.etiqueta, tipo: c.tipo, valor: r.valor });
  }

  // 3. La casilla de tratamiento de datos: SIEMPRE y fija (Ley 1581).
  if (datos.get(CAMPO_AUTORIZACION) !== "on") errores[CAMPO_AUTORIZACION] = MENSAJE_AUTORIZACION;

  // 4. Los términos, si el formulario los pide.
  let terminos: boolean | null = null;
  if (def.terminos) {
    if (datos.get(CAMPO_TERMINOS) !== "on") errores[CAMPO_TERMINOS] = MENSAJES.terminos;
    else terminos = true;
  }

  return Object.keys(errores).length > 0 ? { ok: false, errores } : { ok: true, valores, terminos };
}
