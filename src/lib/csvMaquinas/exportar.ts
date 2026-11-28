import { rutas } from "../routes";
import { escribirCsv } from "./csv";
import { COLUMNAS, aTexto, type Coleccion } from "./columnas";

/**
 * La EXPORTACIÓN a CSV (2026-11-29): una fila por máquina, con `id` y `slug` primero y las columnas
 * de `columnas.ts` (las de solo lectura incluidas). Los documentos llegan con sus relaciones
 * pobladas (profundidad 1). Lógica pura, con pruebas.
 */

type Doc = Record<string, unknown> & { id: number };

const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : null;
const slugDe = (v: unknown): string => String(obj(v)?.slug ?? "");

/** El texto plano de un texto enriquecido (Lexical): sus hojas de texto, un párrafo por línea. */
export function textoPlano(lexical: unknown): string {
  const raiz = obj(obj(lexical)?.root);
  if (!raiz) return "";
  const bloques: string[] = [];
  const recoger = (n: unknown): string => {
    const o = obj(n);
    if (!o) return "";
    if (typeof o.text === "string") return o.text;
    return Array.isArray(o.children) ? o.children.map(recoger).join("") : "";
  };
  for (const hijo of Array.isArray(raiz.children) ? raiz.children : []) {
    const t = recoger(hijo).trim();
    if (t) bloques.push(t);
  }
  return bloques.join("\n");
}

function lineas(filas: unknown, etiqueta: (f: Record<string, unknown>) => string): string {
  return (Array.isArray(filas) ? filas : [])
    .map((f) => {
      const o = obj(f);
      return o ? `${etiqueta(o)}: ${String(o.valor ?? "")}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

export function valorDeColumna(coleccion: Coleccion, clave: string, d: Doc): string {
  const col = COLUMNAS[coleccion].find((c) => c.clave === clave);
  if (!col) return "";
  if (clave === "fotos") return String(Array.isArray(d.imagenes) ? d.imagenes.length : 0);
  if (clave === "marca_usadas") return slugDe(d.marcaUsada);
  if (clave === "descripcion" && coleccion === "equipos-nuevos") return textoPlano(d.descripcion);
  if (clave === "atributos_destacados") {
    return lineas(d.atributosDestacados, (f) =>
      String(obj(f.atributo)?.nombre ?? obj(f.atributo)?.id ?? ""),
    );
  }
  if (clave === "ficha_tecnica") return lineas(d.fichaTecnica, (f) => String(f.etiqueta ?? ""));
  if (clave === "url_ficha") {
    if (!d.slug) return "";
    if (coleccion === "equipos-usados") {
      const cat = slugDe(d.categoria);
      return cat ? `${rutas.unidadUsada(cat, String(d.slug))}/` : "";
    }
    const marca = slugDe(d.marca);
    const tipo = slugDe(d.tipo);
    return marca && tipo ? `${rutas.equipoNuevo(marca, tipo, String(d.slug))}/` : "";
  }
  if (col.tipo === "relacion") return slugDe(d[col.campo ?? ""]);
  return aTexto(d[col.campo ?? ""], col.tipo);
}

export function cabeceraDeExportacion(coleccion: Coleccion): string[] {
  return ["id", "slug", ...COLUMNAS[coleccion].map((c) => c.clave)];
}

export function csvDeMaquinas(coleccion: Coleccion, docs: Doc[]): string {
  const claves = COLUMNAS[coleccion].map((c) => c.clave);
  return escribirCsv(
    cabeceraDeExportacion(coleccion),
    docs.map((d) => [
      String(d.id),
      String(d.slug ?? ""),
      ...claves.map((k) => valorDeColumna(coleccion, k, d)),
    ]),
  );
}
