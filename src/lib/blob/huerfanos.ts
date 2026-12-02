/**
 * FICHEROS DEL BLOB SIN REGISTRO QUE LOS USE — lógica pura de
 * `npm run blob:huerfanos` (CLAUDE.md §10.39). Solo compara listas: el script
 * LEE el almacén y la base, y no borra nada. El borrado, por runbook de
 * dirección.
 */
export type FicheroBlob = { pathname: string; size: number; uploadedAt: Date };

/** Carpeta propia del fichero en el almacén (`_objectKey`), o `null`. */
function carpetaDe(doc: Record<string, unknown>): string | null {
  const clave = doc._objectKey;
  return typeof clave === "string" && clave.trim() ? clave.trim().replace(/^\/+|\/+$/g, "") : null;
}

/**
 * RUTAS DEL ALMACÉN que un registro usa: la de su fichero, las de sus tamaños derivados
 * (`sizes.<tamaño>.filename`) y la de su `url`.
 *
 * DOS FORMAS DE RUTA conviven (Payload 3.90, #647):
 * - ANTES: el fichero en la raíz del almacén, `<nombre>`.
 * - DESDE EL #647, en las subidas directas: dentro de una carpeta propia, `<identificador>/<nombre>`,
 *   con el identificador guardado en `_objectKey`.
 *
 * Un registro con carpeta usa SOLO la ruta con carpeta: su nombre a secas no cuenta, porque un
 * fichero suelto en la raíz que se llame igual es otro fichero (y si nadie lo usa, es huérfano).
 */
export function nombresDeRegistro(doc: Record<string, unknown>): string[] {
  const nombres: string[] = [];
  const carpeta = carpetaDe(doc);
  const anadir = (v: unknown, enCarpeta = false) => {
    if (typeof v !== "string" || !v.trim()) return;
    nombres.push(enCarpeta && carpeta ? `${carpeta}/${v.trim()}` : v.trim());
  };
  anadir(doc.filename, true);
  if (typeof doc.url === "string") anadir(nombreDeUrl(doc.url));
  const sizes = doc.sizes;
  if (sizes && typeof sizes === "object") {
    for (const s of Object.values(sizes as Record<string, unknown>)) {
      if (s && typeof s === "object") anadir((s as { filename?: unknown }).filename, true);
    }
  }
  return nombres;
}

/** La ruta de una URL del Blob (con su carpeta, si la tiene), decodificada; `null` si no es del Blob. */
export function nombreDeUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (!u.hostname.endsWith(".public.blob.vercel-storage.com")) return null;
    const ruta = u.pathname.replace(/^\/+/, "");
    return ruta ? decodeURIComponent(ruta) : null;
  } catch {
    return null;
  }
}

/** Una ruta del almacén, sin barras al principio y decodificada si venía codificada. */
export function rutaNormal(ruta: string): string {
  const limpia = ruta.replace(/^\/+/, "");
  try {
    return decodeURIComponent(limpia);
  } catch {
    return limpia;
  }
}

/** Los ficheros del almacén cuya ruta no usa ningún registro, del más viejo al más nuevo. */
export function huerfanos(ficheros: FicheroBlob[], usados: Iterable<string>): FicheroBlob[] {
  const enUso = new Set([...usados].map(rutaNormal));
  return ficheros
    .filter((f) => !enUso.has(rutaNormal(f.pathname)))
    .sort((a, b) => a.uploadedAt.getTime() - b.uploadedAt.getTime());
}
