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

/**
 * Desde cuándo un documento guardado sin sesión (un script) se distingue de uno subido a mano: el
 * campo «último editor» (`actualizado_por_id`) llegó con la migración `20261006_224101`. Con margen:
 * lo creado antes de esta fecha sin editor tiene el origen desconocido.
 */
export const DESDE_ULTIMO_EDITOR = new Date("2026-10-08T00:00:00Z");

/** Nombres de la importación de WordPress, de la copia de demostración o de pruebas. */
const NOMBRE_DE_IMPORTACION_O_PRUEBA = /^(wp-|qa-|kit-|demo-|prueba|test-)|prueba/i;

export type Accion = "borrar" | "conservar";
export type Origen = { origen: string; accion: Accion; motivo: string };

/**
 * DE DÓNDE VIENE un documento sin uso, y qué se hace con él (decisión de JP, 2026-12-05): se borra
 * lo de una cuenta de agente, y lo que no tiene cuenta pero lleva en el nombre la marca de
 * importación o de prueba (wp-, kit-, qa-, demo-, prueba, test-); lo que una persona subió a mano
 * desde el panel se CONSERVA aunque no se use; sin cuenta y sin esa marca, «desconocido», se conserva.
 */
export function origenDe({
  creador,
  editor,
  creado,
  nombre,
  agentes,
}: {
  /** Quién lo creó según el registro de actividad (desde el 2026-11-28), o `null`. */
  creador: number | null;
  /** Último editor (`actualizado_por_id`), o `null`. */
  editor: number | null;
  creado: Date;
  nombre: string;
  /** Ids de las cuentas de agentes (las da dirección; nunca se deducen). */
  agentes: ReadonlySet<number>;
}): Origen {
  const cuenta = creador ?? editor;
  const fecha = creado.toISOString().slice(0, 10);
  if (cuenta !== null) {
    return agentes.has(cuenta)
      ? {
          origen: `cuenta ${cuenta} (agente)`,
          accion: "borrar",
          motivo: "subido por una cuenta de agente",
        }
      : {
          origen: `cuenta ${cuenta}`,
          accion: "conservar",
          motivo: `subido a mano desde el panel por la cuenta ${cuenta} el ${fecha}`,
        };
  }
  // Sin cuenta (dirección, 2026-12-05): solo se borra con la MARCA de importación o de prueba en el
  // nombre. Sin cuenta puede ser también una persona cuya cuenta se borró (la clave foránea queda en
  // null), así que sin esa marca se conserva, sea cual sea la fecha.
  if (NOMBRE_DE_IMPORTACION_O_PRUEBA.test(nombreBase(nombre))) {
    return {
      origen: "script (sin cuenta, nombre de importación o de prueba)",
      accion: "borrar",
      motivo: "sin cuenta y con nombre de importación o de prueba",
    };
  }
  return {
    origen: "desconocido",
    accion: "conservar",
    motivo:
      creado >= DESDE_ULTIMO_EDITOR
        ? "sin cuenta y sin nombre de importación: puede ser una persona con la cuenta borrada"
        : "anterior al registro del último editor y sin nombre de importación: no se sabe quién lo subió",
  };
}

/** Lee un CSV de `aCsv` (con «;», comillas dobles y BOM). Devuelve filas con la cabecera como claves. */
export function leerCsv(texto: string): Record<string, string>[] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let comillas = false;
  const t = texto.replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]!;
    if (comillas) {
      if (ch === '"' && t[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (ch === '"') comillas = false;
      else celda += ch;
    } else if (ch === '"') comillas = true;
    else if (ch === ";") {
      fila.push(celda);
      celda = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = "";
    } else celda += ch;
  }
  if (celda !== "" || fila.length) {
    fila.push(celda);
    filas.push(fila);
  }
  const [cabecera, ...resto] = filas.filter((f) => f.some((x) => x !== ""));
  if (!cabecera) return [];
  return resto.map((f) => Object.fromEntries(cabecera.map((k, i) => [k, f[i] ?? ""])));
}

/**
 * Lista de documentos para un DESHACER PARCIAL: `media:88,1870,1871` o, con varias colecciones,
 * `media:88,1870,videos:3` (cada número va a la última colección nombrada). Devuelve claves
 * `tabla:id`, sin repetir. Lanza un error con cualquier trozo que no entienda (no se adivina nada).
 */
export function leerSeleccion(texto: string): string[] {
  const claves = new Set<string>();
  let tabla: string | null = null;
  for (const trozo of texto.split(",").map((t) => t.trim())) {
    const m = /^(?:([a-z_][a-z0-9_-]*):)?(\d+)$/i.exec(trozo);
    if (!m) throw new Error(`Selección no válida: «${trozo}» (se espera media:88,1870,…).`);
    if (m[1]) tabla = m[1].toLowerCase().replace(/-/g, "_");
    if (!tabla) throw new Error(`Selección no válida: «${trozo}» sin colección delante (media:…).`);
    claves.add(`${tabla}:${Number(m[2])}`);
  }
  if (!claves.size) throw new Error("Selección vacía.");
  return [...claves];
}
