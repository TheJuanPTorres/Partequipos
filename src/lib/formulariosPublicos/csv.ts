import { NO, SI } from "./tipos";

/**
 * EL CSV DE LAS RESPUESTAS (2026-11-27): solo para el Administrador (el control está en el
 * endpoint). Separador `;` y BOM, para abrirlo bien en el Excel en español. Cada celda se
 * neutraliza contra la INYECCIÓN DE FÓRMULAS (lo que empiece por `=`, `+`, `-`, `@`, tabulador o
 * retorno lleva un apóstrofo delante) y se entrecomilla si lleva `;`, comillas o saltos de línea.
 */

export type RespuestaParaCsv = {
  createdAt: string;
  valores: { clave: string; etiqueta: string; valor: string }[];
  autorizacionDatos?: boolean | null;
  terminosAceptados?: boolean | null;
  origen?: string | null;
};

/** Neutraliza una celda y la deja lista para el CSV. */
export function celdaCsv(texto: unknown): string {
  let t = String(texto ?? "");
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[;"\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}

/** Fecha legible y estable: AAAA-MM-DD HH:MM (UTC). */
export function fechaCsv(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 16).replace("T", " ");
}

/**
 * Las columnas son las de la definición vigente más las claves que solo estén en respuestas viejas
 * (un campo que se quitó del formulario no hace perder sus datos), en el orden en que aparecen.
 */
export function csvDeRespuestas(
  campos: { clave: string; etiqueta: string }[],
  respuestas: RespuestaParaCsv[],
): string {
  const columnas = new Map<string, string>(campos.map((c) => [c.clave, c.etiqueta]));
  for (const r of respuestas) {
    for (const v of r.valores) if (!columnas.has(v.clave)) columnas.set(v.clave, v.etiqueta);
  }
  const claves = Array.from(columnas.keys());
  const cabecera = [
    "Fecha",
    ...claves.map((k) => columnas.get(k) ?? k),
    "Autorizó el tratamiento de datos",
    "Aceptó los términos",
    "Origen",
  ];
  const lineas = [cabecera.map(celdaCsv).join(";")];
  for (const r of respuestas) {
    const porClave = new Map(r.valores.map((v) => [v.clave, v.valor]));
    lineas.push(
      [
        fechaCsv(r.createdAt),
        ...claves.map((k) => porClave.get(k) ?? ""),
        r.autorizacionDatos === true ? SI : r.autorizacionDatos === false ? NO : "",
        r.terminosAceptados === true ? SI : r.terminosAceptados === false ? NO : "—",
        r.origen ?? "",
      ]
        .map(celdaCsv)
        .join(";"),
    );
  }
  return `﻿${lineas.join("\r\n")}\r\n`;
}
