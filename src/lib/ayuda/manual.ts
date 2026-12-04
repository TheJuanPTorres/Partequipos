import { readFile } from "node:fs/promises";
import path from "node:path";

import { leerMarkdown, textoPlano, type Bloque } from "./markdown";

/**
 * EL MANUAL DEL PANEL, NAVEGABLE (tanda 31, T7). Se lee de la MISMA fuente que el PDF y el Word
 * de D: `docs/entregables/documentos.json` (la lista `manual-panel`) y sus `.md`. No hay una
 * segunda copia: lo que cambie D sale en el panel en el siguiente despliegue. `next.config.ts`
 * mete la carpeta en las funciones del panel (`outputFileTracingIncludes`).
 */
export const CARPETA_MANUAL = "docs/entregables";
export const DOCUMENTO_MANUAL = "manual-panel";

export type Capitulo = { id: string; titulo: string; bloques: Bloque[] };
export type Apartado = {
  capitulo: string;
  capituloTitulo: string;
  ancla: string;
  titulo: string;
  texto: string;
};
export type Manual = {
  titulo: string;
  capitulos: Capitulo[];
  /** Slug de colección o global → su apartado (de `<!-- ayuda: … -->`). */
  ayuda: Record<string, { capitulo: string; ancla: string }>;
  /** Para el buscador: cada título con el texto que tiene debajo. */
  apartados: Apartado[];
};

type Documentos = {
  documentos: Record<string, { titulo: string; ficheros: string[] }>;
};

/** Id de un capítulo a partir de su fichero: `panel/09-maquinaria-nueva.md` → `09-maquinaria-nueva`. */
export const idDeCapitulo = (fichero: string) => path.posix.basename(fichero, ".md");

/** Texto plano de unos bloques, para buscar. */
function textoDe(bloques: Bloque[]): string {
  return bloques
    .map((b) => {
      switch (b.tipo) {
        case "titulo":
          return b.texto;
        case "parrafo":
          return textoPlano(b.contenido);
        case "lista":
          return b.elementos
            .map((e) => `${textoPlano(e.contenido)} ${e.sublista ? textoDe([e.sublista]) : ""}`)
            .join(" ");
        case "tabla":
          return [b.cabecera, ...b.filas].flat().map(textoPlano).join(" ");
        case "cita":
          return textoDe(b.bloques);
        case "imagen":
          return b.alt;
      }
    })
    .join(" ");
}

/** Arma el manual a partir de los textos ya leídos (función pura, con pruebas). */
export function armarManual(documentos: Documentos, leer: (fichero: string) => string): Manual {
  const doc = documentos.documentos[DOCUMENTO_MANUAL];
  if (!doc) throw new Error(`documentos.json no tiene «${DOCUMENTO_MANUAL}»`);
  const capitulos: Capitulo[] = [];
  const ayuda: Manual["ayuda"] = {};
  const apartados: Apartado[] = [];
  for (const fichero of doc.ficheros) {
    const id = idDeCapitulo(fichero);
    const bloques = leerMarkdown(leer(fichero));
    const h1 = bloques.find((b) => b.tipo === "titulo" && b.nivel === 1);
    const titulo = h1 && h1.tipo === "titulo" ? h1.texto : id;
    capitulos.push({ id, titulo, bloques });
    // Apartados: cada título con lo que hay hasta el siguiente.
    let actual: { ancla: string; titulo: string; bloques: Bloque[] } | null = null;
    const cerrar = () => {
      if (actual)
        apartados.push({
          capitulo: id,
          capituloTitulo: titulo,
          ancla: actual.ancla,
          titulo: actual.titulo,
          texto: textoDe(actual.bloques),
        });
    };
    for (const b of bloques) {
      if (b.tipo === "titulo") {
        cerrar();
        actual = { ancla: b.id, titulo: b.texto, bloques: [] };
        for (const slug of b.ayuda) ayuda[slug] ??= { capitulo: id, ancla: b.id };
      } else actual?.bloques.push(b);
    }
    cerrar();
  }
  return { titulo: doc.titulo, capitulos, ayuda, apartados };
}

let enCurso: Promise<Manual | null> | null = null;

/** El manual leído del disco, una vez por instancia; `null` si la fuente no está. */
export function cargarManual(raiz: string = process.cwd()): Promise<Manual | null> {
  enCurso ??= (async () => {
    try {
      const base = path.join(raiz, CARPETA_MANUAL);
      const documentos = JSON.parse(
        await readFile(path.join(base, "documentos.json"), "utf8"),
      ) as Documentos;
      const ficheros = documentos.documentos[DOCUMENTO_MANUAL]?.ficheros ?? [];
      const textos = new Map(
        await Promise.all(
          ficheros.map(async (f) => [f, await readFile(path.join(base, f), "utf8")] as const),
        ),
      );
      return armarManual(documentos, (f) => textos.get(f) ?? "");
    } catch (error) {
      console.error(
        "[ayuda] no se pudo leer el manual del panel:",
        error instanceof Error ? error.message : error,
      );
      enCurso = null;
      return null;
    }
  })();
  return enCurso;
}

/** Ruta del panel a un apartado del manual (`/admin/ayuda?c=<capítulo>#<ancla>`). */
export function rutaDeAyuda(adminRoute: string, capitulo?: string, ancla?: string): string {
  const base = `${adminRoute.replace(/\/$/, "")}/ayuda`;
  return `${base}${capitulo ? `?c=${encodeURIComponent(capitulo)}` : ""}${ancla ? `#${ancla}` : ""}`;
}

/** Normaliza para buscar: minúsculas y sin tildes. */
export const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
