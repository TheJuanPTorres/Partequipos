import { createHash } from "node:crypto";

import { celdaCsv } from "../solicitudes/seguimiento";

/**
 * Lectura y escritura del CSV de máquinas. Separador `;` y BOM al escribir (lo abre bien el Excel
 * en español); al leer se detecta `;` o `,`. Las celdas que empiezan por `=`, `+`, `-` o `@` llevan
 * un apóstrofo delante al exportar (inyección de fórmulas): al importar se quita.
 */

export type CsvLeido = { cabecera: string[]; filas: string[][] };

const NEUTRALIZADA = /^'([=+\-@\t\r])/;

function celdas(texto: string, sep: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let dentro = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!;
    if (dentro) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          celda += '"';
          i++;
        } else dentro = false;
      } else celda += c;
    } else if (c === '"') dentro = true;
    else if (c === sep) {
      fila.push(celda);
      celda = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(celda);
      celda = "";
      filas.push(fila);
      fila = [];
    } else celda += c;
  }
  if (celda !== "" || fila.length > 0) {
    fila.push(celda);
    filas.push(fila);
  }
  return filas;
}

/** Lee el CSV: la primera línea es la cabecera (en minúsculas); las líneas vacías se saltan. */
export function leerCsv(textoCrudo: string): CsvLeido {
  const texto = textoCrudo.replace(/^﻿/, "");
  const primera = texto.split(/\r?\n/, 1)[0] ?? "";
  const sep = primera.split(";").length >= primera.split(",").length ? ";" : ",";
  const todas = celdas(texto, sep);
  const cabecera = (todas[0] ?? []).map((c) => c.trim().toLowerCase());
  const filas = todas
    .slice(1)
    .map((f) => f.map((c) => c.replace(NEUTRALIZADA, "$1")))
    .filter((f) => f.some((c) => c.trim() !== ""));
  return { cabecera, filas };
}

/** Filas con el número de línea del archivo (la cabecera es la 1), saltando las vacías. */
export function filasConLinea(textoCrudo: string): { linea: number; celdas: string[] }[] {
  const texto = textoCrudo.replace(/^﻿/, "");
  const primera = texto.split(/\r?\n/, 1)[0] ?? "";
  const sep = primera.split(";").length >= primera.split(",").length ? ";" : ",";
  const todas = celdas(texto, sep);
  const salida: { linea: number; celdas: string[] }[] = [];
  todas.slice(1).forEach((f, i) => {
    if (f.some((c) => c.trim() !== "")) {
      salida.push({ linea: i + 2, celdas: f.map((c) => c.replace(NEUTRALIZADA, "$1")) });
    }
  });
  return salida;
}

export function escribirCsv(cabecera: string[], filas: string[][]): string {
  const lineas = [cabecera.map(celdaCsv).join(";"), ...filas.map((f) => f.map(celdaCsv).join(";"))];
  return `﻿${lineas.join("\r\n")}\r\n`;
}

/** Huella del contenido (sin BOM ni diferencias de salto de línea): la «firma» de la simulación. */
export function huellaDeTexto(texto: string): string {
  return createHash("sha256").update(texto.replace(/^﻿/, "").replace(/\r\n/g, "\n")).digest("hex");
}

export function huellaDeObjeto(valor: unknown): string {
  return createHash("sha256").update(JSON.stringify(valor)).digest("hex");
}
