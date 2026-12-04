/**
 * REFERENCIAS A UN ARCHIVO ELIMINADO (tanda 30, T1). Lógica pura, sin base ni navegador.
 *
 * - En la BASE, las columnas que apuntan a un archivo tienen clave foránea (`ON DELETE SET NULL`
 *   en los campos y `CASCADE` en las relaciones múltiples de `*_rels`), así que Postgres las vacía
 *   solo. Lo que NO tiene clave foránea es el texto enriquecido (Lexical, en `jsonb`): un nodo
 *   `{ relationTo, value }` (imagen subida) o un bloque «Documento en visor» puede quedarse
 *   apuntando a un archivo que ya no existe. `quitarReferencias` lo quita del JSON.
 * - En el FORMULARIO abierto, el campo sigue mostrando el archivo hasta recargar.
 *   `camposQueApuntan` dice qué rutas del estado del formulario lo tienen y su valor nuevo.
 */

export type Objetivo = {
  slug: string;
  ids: ReadonlySet<number>;
  /** Campos de bloques del texto que apuntan a la colección (`documentoVisor.documento`). */
  bloques?: readonly { bloque: string; campo: string }[];
};

type Obj = Record<string, unknown>;
const esObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** El id de un valor de relación: `5`, `"5"` o `{ id: 5 }` (poblado). `null` si no lo es. */
export function idDe(valor: unknown): number | null {
  const v = esObj(valor) ? valor.id : valor;
  const n = typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v;
  return typeof n === "number" && Number.isInteger(n) ? n : null;
}

const apunta = (o: Obj, objetivo: Objetivo): boolean => {
  if (o.relationTo === objetivo.slug) {
    const id = idDe(o.value);
    if (id !== null && objetivo.ids.has(id)) return true;
  }
  const campos = esObj(o.fields) ? o.fields : o;
  for (const b of objetivo.bloques ?? []) {
    if (campos.blockType !== b.bloque) continue;
    const id = idDe(campos[b.campo]);
    if (id !== null && objetivo.ids.has(id)) return true;
  }
  return false;
};

/** Un nodo de enlace se sustituye por su texto; cualquier otro nodo que apunta, se quita. */
const esEnlace = (o: Obj) => o.type === "link" || o.type === "autolink";

function limpiar(valor: unknown, objetivo: Objetivo, cuenta: { n: number }): unknown {
  if (Array.isArray(valor)) {
    let cambio = false;
    const salida: unknown[] = [];
    for (const el of valor) {
      if (esObj(el) && (apunta(el, objetivo) || (esObj(el.fields) && esEnlaceA(el, objetivo)))) {
        cuenta.n++;
        cambio = true;
        if (esEnlace(el) && Array.isArray(el.children)) {
          for (const h of el.children) salida.push(limpiar(h, objetivo, cuenta));
        }
        continue;
      }
      const nuevo = limpiar(el, objetivo, cuenta);
      if (nuevo !== el) cambio = true;
      salida.push(nuevo);
    }
    return cambio ? salida : valor;
  }
  if (esObj(valor)) {
    let cambio = false;
    const salida: Obj = {};
    for (const [k, v] of Object.entries(valor)) {
      const nuevo = limpiar(v, objetivo, cuenta);
      if (nuevo !== v) cambio = true;
      salida[k] = nuevo;
    }
    return cambio ? salida : valor;
  }
  return valor;
}

/** Un enlace interno a un documento de la colección: `fields.doc = { relationTo, value }`. */
function esEnlaceA(o: Obj, objetivo: Objetivo): boolean {
  if (!esEnlace(o) || !esObj(o.fields)) return false;
  const doc = o.fields.doc;
  return esObj(doc) && apunta(doc, objetivo);
}

/**
 * Quita del JSON (estado de Lexical o cualquier JSON) los nodos que apuntan a uno de los
 * archivos: imágenes subidas, bloques del texto con ese archivo, y enlaces internos a él (que
 * se sustituyen por su texto). Devuelve el JSON nuevo y cuántos nodos quitó (0: el mismo valor).
 */
export function quitarReferencias<T>(valor: T, objetivo: Objetivo): { valor: T; quitadas: number } {
  const cuenta = { n: 0 };
  const nuevo = limpiar(valor, objetivo, cuenta) as T;
  return { valor: nuevo, quitadas: cuenta.n };
}

/* ---------------------------------------------------------------------------------------------
 * EL FORMULARIO ABIERTO: qué campos tienen el archivo eliminado y con qué valor quedan.
 * ------------------------------------------------------------------------------------------- */

/** Lo que importa de la configuración de cliente de un campo de Payload. */
export type CampoCliente = {
  type: string;
  name?: string;
  relationTo?: string | string[];
  hasMany?: boolean;
  fields?: CampoCliente[];
  tabs?: { name?: string; fields: CampoCliente[] }[];
  blocks?: { slug: string; fields: CampoCliente[] }[];
  blockReferences?: (string | { slug: string; fields: CampoCliente[] })[];
};

export type EstadoFormulario = Record<string, { value?: unknown; rows?: unknown[] } | undefined>;

/** Un cambio a aplicar en el formulario: la ruta y su valor nuevo. */
export type Cambio = { ruta: string; valor: unknown };

const filasDe = (estado: EstadoFormulario, ruta: string): number => {
  const e = estado[ruta];
  if (Array.isArray(e?.rows)) return e.rows.length;
  return typeof e?.value === "number" && Number.isInteger(e.value) ? e.value : 0;
};

/** El valor sin los ids eliminados, o `undefined` si no cambia. */
function valorSin(valor: unknown, objetivo: Objetivo, polimorfico: boolean, multiple: boolean) {
  const quita = (v: unknown) => {
    if (polimorfico) {
      return esObj(v) && v.relationTo === objetivo.slug && objetivo.ids.has(idDe(v.value) ?? -1);
    }
    return objetivo.ids.has(idDe(v) ?? -1);
  };
  if (multiple) {
    if (!Array.isArray(valor)) return undefined;
    const resto = valor.filter((v) => !quita(v));
    return resto.length === valor.length ? undefined : resto;
  }
  return valor !== null && valor !== undefined && quita(valor) ? null : undefined;
}

/**
 * Las rutas del estado del formulario cuyo campo de subida o de relación tiene uno de los
 * archivos eliminados, con su valor nuevo: `null` en un campo simple y la lista sin ellos en uno
 * múltiple. Recorre grupos, pestañas, filas, listas y bloques con el estado del propio formulario
 * (las filas de una lista y el `blockType` de cada bloque).
 */
export function camposQueApuntan(
  campos: readonly CampoCliente[],
  estado: EstadoFormulario,
  objetivo: Objetivo,
  bloquesGlobales: readonly { slug: string; fields: CampoCliente[] }[] = [],
  prefijo = "",
): Cambio[] {
  const cambios: Cambio[] = [];
  for (const c of campos) {
    const ruta = c.name ? `${prefijo}${c.name}` : prefijo.replace(/\.$/, "");
    switch (c.type) {
      case "upload":
      case "relationship": {
        if (!c.name || !c.relationTo) break;
        const destinos = ([] as string[]).concat(c.relationTo);
        if (!destinos.includes(objetivo.slug)) break;
        const valor = valorSin(
          estado[ruta]?.value,
          objetivo,
          Array.isArray(c.relationTo),
          !!c.hasMany,
        );
        if (valor !== undefined) cambios.push({ ruta, valor });
        break;
      }
      case "group":
        if (c.fields) {
          const p = c.name ? `${ruta}.` : prefijo;
          cambios.push(...camposQueApuntan(c.fields, estado, objetivo, bloquesGlobales, p));
        }
        break;
      case "row":
      case "collapsible":
        if (c.fields)
          cambios.push(...camposQueApuntan(c.fields, estado, objetivo, bloquesGlobales, prefijo));
        break;
      case "tabs":
        for (const t of c.tabs ?? []) {
          const p = t.name ? `${prefijo}${t.name}.` : prefijo;
          cambios.push(...camposQueApuntan(t.fields, estado, objetivo, bloquesGlobales, p));
        }
        break;
      case "array":
        if (!c.name || !c.fields) break;
        for (let i = 0; i < filasDe(estado, ruta); i++) {
          cambios.push(
            ...camposQueApuntan(c.fields, estado, objetivo, bloquesGlobales, `${ruta}.${i}.`),
          );
        }
        break;
      case "blocks": {
        if (!c.name) break;
        const disponibles = [
          ...(c.blocks ?? []),
          ...(c.blockReferences ?? []).map((b) =>
            typeof b === "string" ? bloquesGlobales.find((g) => g.slug === b) : b,
          ),
        ].filter((b): b is { slug: string; fields: CampoCliente[] } => !!b);
        for (let i = 0; i < filasDe(estado, ruta); i++) {
          const tipo = estado[`${ruta}.${i}.blockType`]?.value;
          const bloque = disponibles.find((b) => b.slug === tipo);
          if (!bloque) continue;
          cambios.push(
            ...camposQueApuntan(bloque.fields, estado, objetivo, bloquesGlobales, `${ruta}.${i}.`),
          );
        }
        break;
      }
    }
  }
  return cambios;
}

/* ---------------------------------------------------------------------------------------------
 * LA PETICIÓN DE BORRADO: qué archivos borra una petición `DELETE` del panel.
 * ------------------------------------------------------------------------------------------- */

/**
 * Los archivos que borra una petición del panel, o `null` si no es un borrado de una colección
 * de archivos. `DELETE /api/<slug>/<id>` (uno) o `DELETE /api/<slug>?where[id][in][0]=…` (varios,
 * desde la lista). `apiRuta`: la ruta de la API (`/api`).
 */
export function borradoDe(
  metodo: string | undefined,
  url: string,
  colecciones: ReadonlySet<string>,
  apiRuta = "/api",
): { slug: string; ids: number[] } | null {
  if ((metodo ?? "GET").toUpperCase() !== "DELETE") return null;
  let u: URL;
  try {
    u = new URL(url, "http://x");
  } catch {
    return null;
  }
  const base = apiRuta.replace(/\/$/, "");
  if (!u.pathname.startsWith(`${base}/`)) return null;
  const partes = u.pathname
    .slice(base.length + 1)
    .split("/")
    .filter(Boolean);
  const slug = partes[0];
  if (!slug || !colecciones.has(slug)) return null;
  if (partes.length >= 2) {
    const id = idDe(decodeURIComponent(partes[1]!));
    return id === null || partes.length > 2 ? null : { slug, ids: [id] };
  }
  const ids: number[] = [];
  for (const [k, v] of u.searchParams) {
    if (/^where\[(and\]\[\d+\]\[)?id\]\[(in|equals)\](\[\d+\])?$/.test(k)) {
      for (const parte of v.split(",")) {
        const id = idDe(parte.trim());
        if (id !== null) ids.push(id);
      }
    }
  }
  return ids.length ? { slug, ids: [...new Set(ids)] } : null;
}

/* ---------------------------------------------------------------------------------------------
 * EL AVISO ANTES DE ELIMINAR.
 * ------------------------------------------------------------------------------------------- */

export type UsoAviso = { coleccion: string; titulo: string; href: string };

/** Los usos de varios archivos, juntos y sin repetir la misma ficha. */
export function juntarUsos(
  porArchivo: Record<string, { usos: UsoAviso[]; hayMas: boolean } | null | undefined>,
): { usos: UsoAviso[]; hayMas: boolean } {
  const vistos = new Set<string>();
  const usos: UsoAviso[] = [];
  let hayMas = false;
  for (const r of Object.values(porArchivo)) {
    if (!r) continue;
    hayMas ||= r.hayMas;
    for (const u of r.usos) {
      if (vistos.has(u.href)) continue;
      vistos.add(u.href);
      usos.push(u);
    }
  }
  return { usos, hayMas };
}

/** «Se usa en 3 sitios», «Se usa en 1 sitio», «Se usan en más de 100 sitios». */
export function textoUsos(n: number, hayMas: boolean, archivos: number): string {
  const verbo = archivos > 1 ? "Se usan" : "Se usa";
  return `${verbo} en ${hayMas ? "más de " : ""}${n} ${n === 1 && !hayMas ? "sitio" : "sitios"}`;
}

/** El evento con el que el panel avisa a los formularios abiertos de los archivos eliminados. */
export const EVENTO_ELIMINADOS = "pq:archivos-eliminados";
export type DetalleEliminados = { slug: string; ids: number[] };
