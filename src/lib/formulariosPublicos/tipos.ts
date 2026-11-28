/**
 * FORMULARIOS DEL CONSTRUCTOR (2026-11-27, tarea 7): tipos y límites compartidos por el panel, el
 * formulario del navegador y el servidor. SIN Zod ni Node: lo importan componentes de cliente
 * (`clienteSinZod.test.ts`).
 *
 * Un formulario se define en el panel («Formularios») con campos de una lista CERRADA de tipos:
 * nunca HTML, código ni subida de ficheros. Lo que llega por el formulario se valida en el servidor
 * contra esa definición (`validar.ts`).
 */

export const TIPOS_CAMPO = [
  "texto",
  "correo",
  "telefono",
  "numero",
  "area",
  "lista",
  "opciones",
  "si-no",
  "casilla",
] as const;
export type TipoCampo = (typeof TIPOS_CAMPO)[number];

/** Etiquetas de cada tipo, en las palabras del panel. */
export const ETIQUETAS_TIPO: Record<TipoCampo, string> = {
  texto: "Texto corto",
  correo: "Correo electrónico",
  telefono: "Teléfono",
  numero: "Número",
  area: "Área de texto",
  lista: "Lista desplegable",
  opciones: "Opciones (elegir una)",
  "si-no": "Sí / No",
  casilla: "Casilla",
};

/** Los tipos que llevan una lista de opciones. */
export const TIPOS_CON_OPCIONES: readonly TipoCampo[] = ["lista", "opciones"];

export type Ancho = "completo" | "medio";

export type OpcionDef = { valor: string; etiqueta: string };

export type CampoDef = {
  /** Identificador estable del campo (se genera de la etiqueta y no cambia al renombrarla). */
  clave: string;
  tipo: TipoCampo;
  etiqueta: string;
  obligatorio: boolean;
  ayuda: string;
  ancho: Ancho;
  opciones: OpcionDef[];
};

export type TerminosDef = { texto: string; enlace: string | null };

export type FormularioDef = {
  id: number | string;
  titulo: string;
  slug: string;
  descripcion: string;
  textoBoton: string;
  mensajeExito: string;
  campos: CampoDef[];
  /** «Acepto los términos y condiciones» (opcional por formulario); `null` = no se pide. */
  terminos: TerminosDef | null;
};

/** Longitudes máximas: cortan el abuso antes de llegar a la base. */
export const MAX_CAMPO = {
  texto: 200,
  correo: 200,
  telefono: 40,
  numero: 30,
  area: 2000,
  opcion: 200,
} as const;

/** Máximos de la definición (también en el panel). */
export const MAX_CAMPOS = 40;
export const MAX_OPCIONES = 60;

/** Prefijo del `name` de cada campo definido en el panel. */
export const PREFIJO_CAMPO = "c_";
export const nombreDeCampo = (clave: string) => `${PREFIJO_CAMPO}${clave}`;

/** Campos del sistema que lleva todo formulario del constructor. */
export const CAMPO_FORMULARIO = "formulario";
export const CAMPO_TERMINOS = "terminos";

/** El valor guardado de una casilla o un sí/no, y lo que se muestra. */
export const SI = "Sí";
export const NO = "No";

/** Una clave de campo: minúsculas, dígitos y guion bajo, empezando por letra. */
export function claveDeEtiqueta(etiqueta: string): string {
  const base = etiqueta
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return /^[a-z]/.test(base) ? base : `campo_${base}`.replace(/_$/, "");
}

/** Hace única una clave entre las ya usadas (`nombre`, `nombre_2`, `nombre_3`…). */
export function claveUnica(clave: string, usadas: ReadonlySet<string>): string {
  if (!usadas.has(clave)) return clave;
  for (let i = 2; i < 1000; i++) {
    const c = `${clave.slice(0, 36)}_${i}`;
    if (!usadas.has(c)) return c;
  }
  return `${clave.slice(0, 30)}_${Date.now().toString(36)}`;
}
