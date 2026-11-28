import { GRUPOS_BASE, gruposDelPanel } from "./sinonimos";
import { terminos } from "./texto";

/**
 * SINÓNIMO DESDE UNA BÚSQUEDA SIN RESULTADO (2026-11-28, tarea 5 del aparcado de D). En la lista de
 * «Búsquedas sin resultado», el editor pulsa «Crear sinónimo», escribe a qué palabra apunta lo que
 * buscaron y se guarda en «Sinónimos propios» del global «Buscador», sin ir a ese global ni escribir
 * la línea a mano.
 *
 * Aquí, solo la decisión (pura, con pruebas): cómo queda el texto de «Sinónimos propios». Lo que
 * toca la base está en el endpoint de la colección (`BusquedaSinResultado.ts`).
 */

/** Tope de una palabra o frase: el mismo de «Lo que buscaron». */
export const MAX_SINONIMO = 80;
/** Las líneas que lee el buscador (`gruposDelPanel`): una más ya no contaría. */
const MAX_LINEAS = 500;

export type SinonimoNuevo =
  | {
      ok: true;
      /** El texto completo de «Sinónimos propios», ya con el cambio. */
      texto: string;
      /** `nueva`: una línea nueva · `sumado`: se añadió a una línea que ya tenía el destino · `estaba`: no cambia nada. */
      cambio: "nueva" | "sumado" | "estaba";
      termino: string;
      apunta: string;
    }
  | { ok: false; mensaje: string };

/** Una palabra o frase en una sola línea y sin los separadores de «Sinónimos propios» (= , ;). */
export function limpiarSinonimo(valor: unknown): string {
  if (typeof valor !== "string") return "";
  return valor
    .replace(/[=,;\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_SINONIMO)
    .trim();
}

/** Como lo lee el buscador: sin tildes, mayúsculas ni plural. Dos textos con la misma firma son el mismo. */
const firma = (texto: string) => terminos(texto).join(" ");

const partes = (linea: string) =>
  linea
    .split(/[=,;]/)
    .map((p) => p.trim())
    .filter(Boolean);

/**
 * Añade «termino = apunta» a «Sinónimos propios».
 *
 * - Si una línea ya tiene el destino («dientes = gets»), el término se suma a ESA línea
 *   («dientes = gets = uñas») en vez de abrir otra: el grupo es el mismo.
 * - Si esa línea ya tiene también el término, no cambia nada.
 * - No toca el resto del texto: ni el orden ni cómo escribió el editor las demás líneas.
 */
export function agregarSinonimo(
  actual: string | null | undefined,
  terminoBruto: unknown,
  apuntaBruto: unknown,
): SinonimoNuevo {
  const termino = limpiarSinonimo(terminoBruto);
  const apunta = limpiarSinonimo(apuntaBruto);
  if (!firma(termino)) return { ok: false, mensaje: "Esta búsqueda no tiene texto que guardar." };
  if (!firma(apunta)) {
    return { ok: false, mensaje: "Escribe la palabra a la que apunta, con letras o números." };
  }
  if (firma(apunta) === firma(termino)) {
    return {
      ok: false,
      mensaje: `«${apunta}» es lo mismo que buscaron. Escribe otra palabra: la que sí usa el catálogo.`,
    };
  }

  const lineas = (actual ?? "").split(/\r?\n/);
  const destino = firma(apunta);
  const propio = firma(termino);
  const i = lineas.findIndex((l) => {
    const p = partes(l);
    return p.length >= 2 && p.some((x) => firma(x) === destino);
  });
  const linea = i >= 0 ? lineas[i] : undefined;
  if (linea !== undefined) {
    if (partes(linea).some((x) => firma(x) === propio)) {
      return { ok: true, texto: actual ?? "", cambio: "estaba", termino, apunta };
    }
    lineas[i] = `${linea.replace(/[\s=,;]+$/, "")} = ${termino}`;
    return { ok: true, texto: lineas.join("\n"), cambio: "sumado", termino, apunta };
  }

  if (gruposDelPanel(actual).length >= MAX_LINEAS) {
    return {
      ok: false,
      mensaje: `«Sinónimos propios» ya tiene ${MAX_LINEAS} líneas, el máximo. Quita alguna en «Buscador» antes de añadir otra.`,
    };
  }
  const base = (actual ?? "").replace(/\s+$/, "");
  const texto = `${base}${base ? "\n" : ""}${termino} = ${apunta}`;
  return { ok: true, texto, cambio: "nueva", termino, apunta };
}

/**
 * Palabras para proponer en «¿A qué apunta?»: las que el buscador ya conoce (la primera de cada
 * grupo de la base y de los del panel), sin repetir. Es una ayuda: se puede escribir cualquier otra.
 */
export function sugerenciasDeDestino(sinonimosDelPanel?: string | null): string[] {
  const vistas = new Set<string>();
  const salida: string[] = [];
  for (const grupo of [...gruposDelPanel(sinonimosDelPanel), ...GRUPOS_BASE]) {
    const palabra = limpiarSinonimo(grupo[0]);
    const f = firma(palabra);
    if (!f || vistas.has(f)) continue;
    vistas.add(f);
    salida.push(palabra);
  }
  return salida.slice(0, 60);
}
