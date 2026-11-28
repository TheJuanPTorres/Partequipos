import { esEnlaceTiendaValido } from "@/lib/tienda/enlaceTienda";

import {
  TIPOS_CAMPO,
  TIPOS_CON_OPCIONES,
  claveDeEtiqueta,
  claveUnica,
  type Ancho,
  type CampoDef,
  type FormularioDef,
  type OpcionDef,
  type TipoCampo,
} from "./tipos";

/**
 * De lo que guarda Payload («Formularios») a la definición que usan el navegador y el servidor.
 * Pura, con pruebas. Un campo con un tipo que no esté en la lista cerrada, o sin etiqueta, NO pasa
 * a la definición (no se pinta ni se acepta). Las claves faltantes se generan de la etiqueta.
 */

type FilaOpcion = { valor?: string | null; etiqueta?: string | null };
type FilaCampo = {
  clave?: string | null;
  tipo?: string | null;
  etiqueta?: string | null;
  obligatorio?: boolean | null;
  ayuda?: string | null;
  ancho?: string | null;
  opciones?: FilaOpcion[] | null;
};
export type DocFormulario = {
  id: number | string;
  titulo?: string | null;
  slug?: string | null;
  descripcion?: string | null;
  textoBoton?: string | null;
  mensajeExito?: string | null;
  activo?: boolean | null;
  campos?: FilaCampo[] | null;
  terminosActivos?: boolean | null;
  terminosTexto?: string | null;
  terminosEnlace?: string | null;
};

export const TEXTO_BOTON_POR_DEFECTO = "Enviar";
export const MENSAJE_EXITO_POR_DEFECTO = "Recibimos tu información. Gracias.";
export const TEXTO_TERMINOS_POR_DEFECTO = "Acepto los términos y condiciones";

const esTipo = (t: unknown): t is TipoCampo =>
  (TIPOS_CAMPO as readonly string[]).includes(t as string);

/** Una dirección de términos: una ruta del sitio (/…/) o una https:// completa. Otra cosa, ninguna. */
export function enlaceDeTerminos(valor: string | null | undefined): string | null {
  const v = (valor ?? "").trim();
  if (!v) return null;
  if (v.startsWith("/") && !v.startsWith("//") && !/\s/.test(v)) return v;
  return esEnlaceTiendaValido(v) ? v : null;
}

export function opcionesDe(filas: FilaOpcion[] | null | undefined): OpcionDef[] {
  const vistos = new Set<string>();
  const salida: OpcionDef[] = [];
  for (const o of filas ?? []) {
    const etiqueta = (o.etiqueta ?? "").trim();
    const valor = ((o.valor ?? "").trim() || etiqueta).slice(0, 200);
    if (!etiqueta || vistos.has(valor)) continue;
    vistos.add(valor);
    salida.push({ valor, etiqueta });
  }
  return salida;
}

export function definicionDeDoc(doc: DocFormulario): FormularioDef | null {
  const usadas = new Set<string>();
  const campos: CampoDef[] = [];
  for (const f of doc.campos ?? []) {
    const etiqueta = (f.etiqueta ?? "").trim();
    if (!etiqueta || !esTipo(f.tipo)) continue;
    const tipo = f.tipo;
    const opciones = TIPOS_CON_OPCIONES.includes(tipo) ? opcionesDe(f.opciones) : [];
    // Una lista u opciones sin opciones no se puede contestar: no se pinta.
    if (TIPOS_CON_OPCIONES.includes(tipo) && opciones.length === 0) continue;
    const clave = claveUnica((f.clave ?? "").trim() || claveDeEtiqueta(etiqueta), usadas);
    usadas.add(clave);
    campos.push({
      clave,
      tipo,
      etiqueta,
      obligatorio: f.obligatorio === true,
      ayuda: (f.ayuda ?? "").trim(),
      ancho: (f.ancho === "medio" ? "medio" : "completo") satisfies Ancho,
      opciones,
    });
  }
  const titulo = (doc.titulo ?? "").trim();
  if (!titulo || doc.activo === false) return null;
  return {
    id: doc.id,
    titulo,
    slug: (doc.slug ?? "").trim(),
    descripcion: (doc.descripcion ?? "").trim(),
    textoBoton: (doc.textoBoton ?? "").trim() || TEXTO_BOTON_POR_DEFECTO,
    mensajeExito: (doc.mensajeExito ?? "").trim() || MENSAJE_EXITO_POR_DEFECTO,
    campos,
    terminos: doc.terminosActivos
      ? {
          texto: (doc.terminosTexto ?? "").trim() || TEXTO_TERMINOS_POR_DEFECTO,
          enlace: enlaceDeTerminos(doc.terminosEnlace),
        }
      : null,
  };
}
