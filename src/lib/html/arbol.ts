import { parseDocument } from "htmlparser2";

import { validarEspecial, type Especial } from "./especiales";
import {
  ATRIBUTOS_GLOBALES,
  ATRIBUTOS_POR_ETIQUETA,
  ETIQUETAS_ESPECIALES,
  ETIQUETAS_PERMITIDAS,
  type EtiquetaEspecial,
} from "./reglas";

/**
 * EL HTML LIMPIO COMO ÁRBOL, para pintarlo con React en el servidor (tanda 27, tarea 4). Así las
 * etiquetas especiales pueden ir en cualquier sitio —dentro de una columna, de una sección— y se
 * sustituyen por su componente real; con `dangerouslySetInnerHTML` solo podrían ir sueltas.
 *
 * Es la ÚLTIMA red: aunque recibe HTML ya limpio, solo pasa etiquetas y atributos de la lista
 * blanca. Lo demás no llega a React.
 */

export type Nodo =
  | { tipo: "texto"; texto: string }
  | { tipo: "elemento"; etiqueta: string; atributos: Record<string, string>; hijos: Nodo[] }
  | { tipo: "especial"; especial: Especial };

/** Lo mínimo que se lee de los nodos de htmlparser2. */
type NodoDom = {
  type: string;
  data?: string;
  name?: string;
  attribs?: Record<string, string>;
  children?: NodoDom[];
};

const PERMITIDAS = new Set<string>(ETIQUETAS_PERMITIDAS);
const ESPECIALES = new Set<string>(ETIQUETAS_ESPECIALES);

export const VACIAS = new Set(["br", "hr", "img", "source", "col"]);

function atributosPermitidos(etiqueta: string, attribs: Record<string, string>) {
  const propios = ATRIBUTOS_POR_ETIQUETA[etiqueta] ?? [];
  const salida: Record<string, string> = {};
  for (const [a, v] of Object.entries(attribs)) {
    if (
      (ATRIBUTOS_GLOBALES as readonly string[]).includes(a) ||
      /^aria-[a-z]+$/.test(a) ||
      propios.includes(a)
    )
      salida[a] = v;
  }
  return salida;
}

function convertir(nodos: readonly NodoDom[]): Nodo[] {
  const salida: Nodo[] = [];
  for (const n of nodos) {
    if (n.type === "text") {
      if (n.data) salida.push({ tipo: "texto", texto: n.data });
      continue;
    }
    if (n.type !== "tag" || !n.name) continue; // comentarios, scripts, estilos, directivas
    const etiqueta = n.name.toLowerCase();
    if (ESPECIALES.has(etiqueta)) {
      const r = validarEspecial(etiqueta as EtiquetaEspecial, n.attribs ?? {});
      if (r.ok) salida.push({ tipo: "especial", especial: r.especial });
      continue;
    }
    if (!PERMITIDAS.has(etiqueta)) continue;
    salida.push({
      tipo: "elemento",
      etiqueta,
      atributos: atributosPermitidos(etiqueta, n.attribs ?? {}),
      hijos: VACIAS.has(etiqueta) ? [] : convertir(n.children ?? []),
    });
  }
  return salida;
}

/** El árbol de un HTML ya limpio (`limpiarHtml`). */
export function arbolDeHtml(htmlLimpio: string): Nodo[] {
  const doc = parseDocument(htmlLimpio, { lowerCaseTags: true, lowerCaseAttributeNames: true });
  return convertir(doc.children as unknown as NodoDom[]);
}

/** Las etiquetas especiales que lleva un árbol (para pedir solo los datos que hagan falta). */
export function especialesDe(nodos: readonly Nodo[]): Especial[] {
  return nodos.flatMap((n) =>
    n.tipo === "especial" ? [n.especial] : n.tipo === "elemento" ? especialesDe(n.hijos) : [],
  );
}
