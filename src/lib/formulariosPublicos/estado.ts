/**
 * Estado del formulario del constructor, compartido entre la Server Action y el componente (vive
 * aparte de la acción: un fichero «use server» solo puede exportar funciones async). SIN Zod.
 */
export type EstadoPublico = {
  estado: "inicial" | "ok" | "error";
  /** Mensaje general: éxito o un fallo que no es de un campo. */
  mensaje?: string;
  /** Errores por nombre de campo (`c_<clave>`, `autorizacion`, `terminos`, `formulario`). */
  errores?: Record<string, string>;
  /** Lo que escribió la persona, para devolvérselo si el envío falla. */
  valores?: Record<string, string>;
};

export const ESTADO_PUBLICO_INICIAL: EstadoPublico = { estado: "inicial" };

/**
 * Los valores para volver a rellenar el formulario tras un error: solo los campos `c_*` y las dos
 * casillas, cada uno cortado a `max` caracteres (un POST enorme no se devuelve entero).
 */
export function valoresParaReintentoPublico(datos: FormData, max = 2000): Record<string, string> {
  const valores: Record<string, string> = {};
  for (const nombre of new Set(Array.from(datos.keys()))) {
    if (!nombre.startsWith("c_") && nombre !== "autorizacion" && nombre !== "terminos") continue;
    const v = datos.get(nombre);
    if (typeof v === "string" && v !== "") valores[nombre] = v.slice(0, max);
  }
  return valores;
}
