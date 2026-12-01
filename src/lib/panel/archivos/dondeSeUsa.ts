/**
 * «DÓNDE SE USA» UN ARCHIVO (vista previa del panel, tanda 27 t5). Lógica pura: del catálogo de
 * la base (claves foráneas y columnas JSON) a UNA consulta que devuelve las fichas que lo
 * referencian. El acceso a datos está en `consultaUsos.ts`.
 *
 * POR QUÉ POR EL CATÁLOGO Y NO CAMPO A CAMPO: una imagen se referencia desde decenas de sitios
 * (campos sueltos, listas, bloques de página, relaciones múltiples en `*_rels`, borradores en
 * `_*_v` y dentro del texto enriquecido). Cada sitio es una clave foránea hacia la tabla del
 * archivo, así que el catálogo los da todos, también los que se añadan después, y cada rama de
 * la consulta usa el índice de su columna. Subir de una tabla hija a su ficha es seguir
 * `_parent_id` (listas y bloques) o `parent_id` (relaciones y versiones).
 *
 * Dentro del texto enriquecido (Lexical, en columnas `jsonb`) no hay clave foránea: se busca el
 * nodo `{ relationTo, value }` (imagen, relación o enlace interno) y los bloques del texto con un
 * campo que apunta a la colección (`bloquesDeTexto`).
 */

export type ClaveForanea = { tabla: string; columna: string; destino: string };

export type Catalogo = {
  claves: ClaveForanea[];
  /** Columnas `jsonb` (texto enriquecido y campos JSON). */
  json: { tabla: string; columna: string }[];
  /** Tablas de versiones con la columna `latest` (borradores). */
  conUltima: string[];
};

export type Raiz = { tipo: "coleccion" | "global"; slug: string };

/** Un campo de un bloque del texto enriquecido que apunta a la colección del archivo. */
export type CampoDeBloque = { bloque: string; campo: string };

/** Un slug de Payload como nombre de tabla: `marcas-usada` y `fichaProducto` → con guion bajo. */
export function tablaDeSlug(slug: string): string {
  return slug
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/-/g, "_")
    .toLowerCase();
}

const NOMBRE_SEGURO = /^[a-z_][a-z0-9_]*$/;
const SLUG_SEGURO = /^[a-zA-Z0-9_-]+$/;
const COLUMNAS_PADRE = new Set(["_parent_id", "parent_id"]);
const MAX_SALTOS = 8;

type Paso = { tabla: string; haciaPadre: string | null };

/**
 * De una tabla a su ficha: los pasos hasta una tabla raíz (colección o global). `null` si no
 * cuelga de ninguna (tablas internas de Payload, colecciones que no se listan).
 */
export function caminoARaiz(
  tabla: string,
  catalogo: Catalogo,
  raices: ReadonlyMap<string, Raiz>,
): { pasos: Paso[]; raiz: string } | null {
  const pasos: Paso[] = [];
  let actual = tabla;
  for (let i = 0; i <= MAX_SALTOS; i++) {
    if (raices.has(actual)) {
      pasos.push({ tabla: actual, haciaPadre: null });
      return { pasos, raiz: actual };
    }
    const padre = catalogo.claves.find((c) => c.tabla === actual && COLUMNAS_PADRE.has(c.columna));
    if (!padre) {
      // Las versiones de un global (`_seo_v`) no tienen padre: su ficha es el global.
      const global = /^_(.+)_v$/.exec(actual)?.[1];
      if (global && raices.get(global)?.tipo === "global") {
        pasos.push({ tabla: actual, haciaPadre: null });
        return { pasos, raiz: global };
      }
      return null;
    }
    pasos.push({ tabla: actual, haciaPadre: padre.columna });
    actual = padre.destino;
  }
  return null;
}

function rama(
  camino: { pasos: Paso[]; raiz: string },
  condicion: string,
  catalogo: Catalogo,
  raices: ReadonlyMap<string, Raiz>,
): string | null {
  const { pasos, raiz } = camino;
  if (!pasos.every((p) => NOMBRE_SEGURO.test(p.tabla)) || !NOMBRE_SEGURO.test(raiz)) return null;
  const uniones = pasos
    .slice(1)
    .map(
      (p, i) => `JOIN "${p.tabla}" t${i + 1} ON t${i + 1}."id" = t${i}."${pasos[i]!.haciaPadre}"`,
    );
  const ultima = pasos.length - 1;
  const esGlobal = raices.get(raiz)?.tipo === "global";
  // Solo la última versión de un borrador: las antiguas ya no cuentan.
  const soloUltima = pasos
    .map((p, i) => (catalogo.conUltima.includes(p.tabla) ? `t${i}."latest" = true` : null))
    .filter((c): c is string => c !== null);
  const id = esGlobal ? "NULL::text" : `t${ultima}."id"::text`;
  return [
    `SELECT '${raiz}' AS raiz, ${id} AS id FROM "${pasos[0]!.tabla}" t0`,
    ...uniones,
    `WHERE ${[condicion, ...soloUltima].join(" AND ")}`,
  ].join(" ");
}

/**
 * La consulta de usos de un archivo, o `null` si nada puede referenciarlo. Devuelve filas
 * `(raiz, id)`: la tabla de la ficha y su id (`null` en un global). `limite` filas como mucho.
 */
export function consultaDeUsos({
  slug,
  id,
  catalogo,
  raices,
  bloquesDeTexto = [],
  limite = 101,
}: {
  slug: string;
  id: number;
  catalogo: Catalogo;
  raices: ReadonlyMap<string, Raiz>;
  bloquesDeTexto?: CampoDeBloque[];
  limite?: number;
}): string | null {
  if (!Number.isInteger(id) || id <= 0 || !SLUG_SEGURO.test(slug)) return null;
  const destino = tablaDeSlug(slug);
  const ramas: string[] = [];

  for (const clave of catalogo.claves) {
    if (clave.destino !== destino || COLUMNAS_PADRE.has(clave.columna)) continue;
    if (!NOMBRE_SEGURO.test(clave.columna)) continue;
    const camino = caminoARaiz(clave.tabla, catalogo, raices);
    if (!camino) continue;
    const sql = rama(camino, `t0."${clave.columna}" = ${id}`, catalogo, raices);
    if (sql) ramas.push(sql);
  }

  const rutas = [
    `$.** ? (@.relationTo == "${slug}" && @.value == ${id})`,
    ...bloquesDeTexto
      .filter((b) => SLUG_SEGURO.test(b.bloque) && SLUG_SEGURO.test(b.campo))
      .map((b) => `$.** ? (@.blockType == "${b.bloque}" && @.${b.campo} == ${id})`),
  ];
  for (const col of catalogo.json) {
    if (!NOMBRE_SEGURO.test(col.columna)) continue;
    const camino = caminoARaiz(col.tabla, catalogo, raices);
    if (!camino) continue;
    const condicion = rutas
      .map((r) => `jsonb_path_exists(t0."${col.columna}", '${r}'::jsonpath)`)
      .join(" OR ");
    const sql = rama(camino, `(${condicion})`, catalogo, raices);
    if (sql) ramas.push(sql);
  }

  if (ramas.length === 0) return null;
  return `SELECT DISTINCT raiz, id FROM (${ramas.join(" UNION ALL ")}) usos LIMIT ${Math.max(1, Math.trunc(limite))}`;
}
