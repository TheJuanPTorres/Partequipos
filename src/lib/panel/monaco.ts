/**
 * MONACO DESDE NUESTRO ORIGEN (2026-12-02, fallo del #643 en el panel publicado).
 *
 * El campo `code` (y `json`) de Payload pinta Monaco con `@monaco-editor/react`, cuyo cargador
 * (`@monaco-editor/loader`) pide por defecto `loader.js`, el editor, sus estilos y sus workers a
 * `cdn.jsdelivr.net`. La CSP aplicada (`next.config.ts`, `script-src`) no admite ese CDN, y no se
 * le añade: los editores se quedaban vacíos «cargando» y no se podía escribir.
 *
 * Arreglo: `scripts/monaco/copiar.mjs` copia, en cada `build` y `dev`, `monaco-editor/min/vs` (la
 * versión EXACTA declarada en `package.json`) a `public/panel-monaco/<versión>/vs` (ignorado por
 * git), y el proveedor del panel `src/components/admin/MonacoLocal.tsx` apunta el cargador ahí
 * antes de que se monte ningún editor. Solo lo usa el panel: la web pública no lo pide nunca.
 *
 * La versión es la que el cargador de Payload pediría al CDN; lo vigila `monaco.test.ts`, que
 * falla si una actualización de Payload trae un cargador que espera otra.
 */
export const MONACO_VERSION = "0.55.1";

/** Carpeta pública (bajo `public/`) donde `copiar.mjs` deja los ficheros. */
export const CARPETA_MONACO = "panel-monaco";

/** Ruta `vs` que se le da al cargador. Con la versión en la ruta, una subida no sirve caché vieja. */
export const RUTA_MONACO = `/${CARPETA_MONACO}/${MONACO_VERSION}/vs`;
