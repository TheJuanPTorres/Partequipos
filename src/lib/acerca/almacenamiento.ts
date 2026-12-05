/**
 * ALMACÉN DE ARCHIVOS EN USO (tanda 31, T8). «Acerca del sitio» lo lee de aquí, y
 * `almacenamiento.test.ts` comprueba que `payload.config.ts` usa de verdad el plugin de este
 * proveedor: si mañana se pasa a Cloudflare R2 (por `@payloadcms/storage-s3`), la prueba falla
 * hasta que este fichero diga lo mismo, y la página cambia sola.
 */
export type ProveedorAlmacen = {
  /** Clave estable. */
  id: "vercel-blob" | "cloudflare-r2";
  /** Nombre para el panel. */
  nombre: string;
  /** Paquete del plugin de Payload que lo conecta (lo que busca la prueba en la config). */
  paquete: string;
};

export const PROVEEDORES: Record<ProveedorAlmacen["id"], ProveedorAlmacen> = {
  "vercel-blob": {
    id: "vercel-blob",
    nombre: "Vercel Blob",
    paquete: "@payloadcms/storage-vercel-blob",
  },
  "cloudflare-r2": {
    id: "cloudflare-r2",
    nombre: "Cloudflare R2",
    paquete: "@payloadcms/storage-s3",
  },
};

/** El que usa hoy `payload.config.ts`. */
export const ALMACEN_EN_USO: ProveedorAlmacen = PROVEEDORES["vercel-blob"];
