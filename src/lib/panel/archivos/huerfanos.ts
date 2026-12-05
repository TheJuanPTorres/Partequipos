/**
 * ARCHIVOS HUÉRFANOS (saneamiento antes de R2). Lógica pura del informe de
 * `scripts/archivos/huerfanos.ts`: no lee la base ni el Blob, solo clasifica lo que el script le da.
 *
 * Dos listas:
 * - (a) FICHEROS del almacén que no son de ningún documento de las colecciones de archivos
 *   (imágenes, vídeos, documentos, animaciones y fuentes).
 * - (b) DOCUMENTOS de esas colecciones que nada usa: ni un campo (clave foránea, también en listas,
 *   bloques, relaciones múltiples, globales, borradores y versiones), ni el texto enriquecido o un
 *   campo JSON (nodos `{ relationTo, value }` y bloques «Documento en visor»).
 *
 * Cada fila sale «segura de borrar» o «dudosa», con el motivo. Ante la duda, dudosa: el borrado
 * lo aprueba JP con este informe delante.
 */

/** Días que tiene que tener un documento sin uso para darlo por seguro (puede estar a medias). */
export const DIAS_DOCUMENTO_RECIENTE = 30;
/** Horas de un fichero suelto: una subida directa deja el fichero antes de guardar el registro. */
export const HORAS_FICHERO_RECIENTE = 48;

export type Clase = "seguro" | "dudoso";

/** Dónde se usa un documento de archivo. */
export type Uso =
  /** Una ficha o un global, en su estado actual (o el último borrador). */
  | { tipo: "actual"; donde: string }
  /** Solo una versión antigua: restaurarla lo necesitaría. */
  | { tipo: "version"; donde: string }
  /** Otro documento de archivo (las páginas de un PDF, el póster de un vídeo). */
  | { tipo: "archivo"; tabla: string; id: number };

export type DocumentoArchivo = {
  tabla: string;
  id: number;
  /** Rutas del almacén que usa (fichero, con su carpeta si la tiene, y la de su `url`). */
  rutas: string[];
  creado: Date;
};

export type Veredicto = { clase: Clase; motivos: string[] };

const clave = (tabla: string, id: number) => `${tabla}:${id}`;

/**
 * Qué documentos se usan, siguiendo las cadenas: un documento lo usa otro documento de archivo
 * solo si ese otro se usa (las páginas de un PDF que nadie enlaza tampoco se usan).
 */
export function documentosEnUso(
  documentos: readonly DocumentoArchivo[],
  usos: ReadonlyMap<string, readonly Uso[]>,
): Set<string> {
  const enUso = new Set<string>();
  for (const d of documentos) {
    const k = clave(d.tabla, d.id);
    if ((usos.get(k) ?? []).some((u) => u.tipo === "actual")) enUso.add(k);
  }
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const d of documentos) {
      const k = clave(d.tabla, d.id);
      if (enUso.has(k)) continue;
      const deArchivo = (usos.get(k) ?? []).filter((u) => u.tipo === "archivo");
      if (deArchivo.some((u) => u.tipo === "archivo" && enUso.has(clave(u.tabla, u.id)))) {
        enUso.add(k);
        cambia = true;
      }
    }
  }
  return enUso;
}

/** Un documento que nada usa: ¿seguro de borrar o dudoso? */
export function veredictoDocumento({
  usos,
  escritoEn,
  enCodigo,
  creado,
  ahora,
}: {
  usos: readonly Uso[];
  /** Columnas donde su URL aparece escrita a mano (`tabla.columna`). */
  escritoEn: readonly string[];
  /** Si su nombre aparece en el código. */
  enCodigo: boolean;
  creado: Date;
  ahora: Date;
}): Veredicto {
  const motivos: string[] = [];
  const versiones = [...new Set(usos.filter((u) => u.tipo === "version").map((u) => u.donde))];
  if (versiones.length) motivos.push(`solo en versiones antiguas de ${versiones.join(", ")}`);
  const archivos = usos.filter((u) => u.tipo === "archivo");
  if (archivos.length) {
    motivos.push(
      `lo usa otro archivo que tampoco se usa (${archivos.map((u) => (u.tipo === "archivo" ? `${u.tabla} ${u.id}` : "")).join(", ")})`,
    );
  }
  if (escritoEn.length) {
    motivos.push(`probablemente en uso: su URL está escrita a mano en ${escritoEn.join(", ")}`);
  }
  if (enCodigo) motivos.push("su nombre aparece en el código (src/)");
  const dias = (ahora.getTime() - creado.getTime()) / 86_400_000;
  if (dias < DIAS_DOCUMENTO_RECIENTE) {
    motivos.push(`subido hace ${Math.floor(dias)} días (menos de ${DIAS_DOCUMENTO_RECIENTE})`);
  }
  return motivos.length
    ? { clase: "dudoso", motivos }
    : { clase: "seguro", motivos: ["nada lo usa"] };
}

/** Un fichero del almacén sin documento: ¿seguro de borrar o dudoso? */
export function veredictoFichero({
  escritoEn,
  enCodigo,
  subido,
  ahora,
  almacenCompartido,
}: {
  escritoEn: readonly string[];
  enCodigo: boolean;
  subido: Date;
  ahora: Date;
  /** El almacén del preview también lo usa la base de development (CLAUDE.md §10.4). */
  almacenCompartido: boolean;
}): Veredicto {
  const motivos: string[] = [];
  if (escritoEn.length) motivos.push(`su URL está escrita en ${escritoEn.join(", ")}`);
  if (enCodigo) motivos.push("su nombre aparece en el código (enlazado a mano)");
  const horas = (ahora.getTime() - subido.getTime()) / 3_600_000;
  if (horas < HORAS_FICHERO_RECIENTE) {
    motivos.push(`subido hace ${Math.floor(horas)} h: puede ser una subida en curso`);
  }
  if (almacenCompartido) {
    motivos.push("almacén compartido con la base de development: puede ser de allí");
  }
  return motivos.length
    ? { clase: "dudoso", motivos }
    : { clase: "seguro", motivos: ["ningún documento lo usa"] };
}

/** Nombres de fichero que aparecen en un texto como URL del Blob o ruta de archivo del sitio. */
export function rutasEscritas(texto: string): string[] {
  const salida: string[] = [];
  const patron =
    /(?:\.public\.blob\.vercel-storage\.com\/|\/api\/(?:media|videos|documentos|animaciones|fuentes)\/file\/)([^"'\s?#)<>\\]+)/g;
  for (const m of texto.matchAll(patron)) {
    try {
      salida.push(decodeURIComponent(m[1]!));
    } catch {
      salida.push(m[1]!);
    }
  }
  return salida;
}

/** Nombres de fichero (con extensión de archivo) que aparecen en un texto, p. ej. el código. */
export function nombresEnTexto(texto: string): string[] {
  return [
    ...texto.matchAll(
      /[\w.%-]+\.(?:png|jpe?g|webp|avif|gif|svg|mp4|webm|mov|pdf|json|lottie|woff2?|ttf|otf)\b/gi,
    ),
  ].map((m) => m[0].toLowerCase());
}

/** El último trozo de una ruta del almacén (sin carpeta), en minúsculas. */
export const nombreBase = (ruta: string) => (ruta.split("/").pop() ?? ruta).toLowerCase();

/** Una celda CSV (separador «;», como lo abre Excel en español). */
function celda(v: unknown): string {
  const s = v instanceof Date ? v.toISOString().slice(0, 16).replace("T", " ") : String(v ?? "");
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Un CSV con cabecera; BOM para que Excel lea las tildes. */
export function aCsv(cabecera: readonly string[], filas: readonly (readonly unknown[])[]): string {
  return "﻿" + [cabecera, ...filas].map((f) => f.map(celda).join(";")).join("\r\n") + "\r\n";
}

/** Bytes en MB con coma decimal. */
export const mb = (b: number) => (b / (1024 * 1024)).toFixed(2).replace(".", ",");
