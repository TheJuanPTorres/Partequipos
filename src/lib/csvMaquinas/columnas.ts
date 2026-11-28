/**
 * CSV DE MÁQUINAS USADAS Y NUEVAS (2026-11-29, tanda 26, tarea 6): las columnas de cada colección.
 * Lógica pura, con pruebas; sin Payload ni red.
 *
 * Una columna EDITABLE se exporta y se importa; una de SOLO LECTURA se exporta pero se ignora al
 * importar (la URL de la ficha, el nº de fotos, la descripción en texto enriquecido…). NUNCA hay
 * datos de clientes. El CSV lleva datos internos (p. ej. el serial) y no se comparte: solo el
 * Administrador lo descarga o lo importa.
 *
 * El CSV no sube ni cambia fotos, PDF ni documentos, y una celda vacía NO borra el dato (para
 * vaciarlo se escribe `-`).
 */

export type Coleccion = "equipos-usados" | "equipos-nuevos";
export const COLECCIONES: readonly Coleccion[] = ["equipos-usados", "equipos-nuevos"];

export type TipoColumna = "texto" | "numero" | "casilla" | "fecha" | "opcion" | "relacion" | "url";
export type Relacion = "categoria-usada" | "marca-maquinaria" | "tipo-maquinaria";

export type Columna = {
  /** Cabecera del CSV (sin tildes ni espacios). */
  clave: string;
  etiqueta: string;
  /** El campo de Payload que escribe; sin él, es de solo lectura. */
  campo?: string;
  tipo: TipoColumna;
  /** Obligatoria para CREAR una fila nueva. */
  obligatoriaAlCrear?: boolean;
  /** Para `opcion`: los valores permitidos. */
  opciones?: readonly string[];
  /** Para `relacion`: a qué colección apunta (por su slug). */
  relacion?: Relacion;
  /** La relación se busca solo dentro de otra columna (el tipo, dentro de su marca). */
  dentroDe?: string;
};

export const COLUMNAS: Record<Coleccion, Columna[]> = {
  "equipos-usados": [
    {
      clave: "nombre",
      etiqueta: "Nombre",
      campo: "nombre",
      tipo: "texto",
      obligatoriaAlCrear: true,
    },
    {
      clave: "categoria",
      etiqueta: "Categoría (slug)",
      campo: "categoria",
      tipo: "relacion",
      relacion: "categoria-usada",
      obligatoriaAlCrear: true,
    },
    { clave: "marca", etiqueta: "Marca", campo: "marca", tipo: "texto" },
    { clave: "modelo", etiqueta: "Modelo", campo: "modelo", tipo: "texto" },
    { clave: "anio", etiqueta: "Año", campo: "anio", tipo: "numero" },
    { clave: "horometro", etiqueta: "Horómetro", campo: "horometro", tipo: "numero" },
    { clave: "ubicacion", etiqueta: "Ubicación", campo: "ubicacion", tipo: "texto" },
    { clave: "peso_operativo", etiqueta: "Peso operativo", campo: "pesoOperativo", tipo: "numero" },
    { clave: "potencia", etiqueta: "Potencia", campo: "potencia", tipo: "numero" },
    { clave: "motor", etiqueta: "Motor", campo: "motor", tipo: "texto" },
    { clave: "serial", etiqueta: "Serial (dato interno)", campo: "serial", tipo: "texto" },
    {
      clave: "descripcion_corta",
      etiqueta: "Descripción corta",
      campo: "descripcionCorta",
      tipo: "texto",
    },
    { clave: "descripcion", etiqueta: "Descripción", campo: "descripcion", tipo: "texto" },
    { clave: "disponible", etiqueta: "Disponible", campo: "disponible", tipo: "casilla" },
    {
      clave: "fecha_publicacion",
      etiqueta: "Fecha de publicación",
      campo: "fechaPublicacion",
      tipo: "fecha",
    },
    {
      clave: "pestana_portada",
      etiqueta: "Pestaña de la portada",
      campo: "pestanaPortada",
      tipo: "opcion",
      opciones: ["categoria", "aditamentos"],
    },
    // Solo lectura.
    { clave: "marca_usadas", etiqueta: "Marca de usadas (slug)", tipo: "texto" },
    { clave: "url_ficha", etiqueta: "URL de la ficha", tipo: "texto" },
    { clave: "fotos", etiqueta: "Nº de fotos", tipo: "numero" },
  ],
  "equipos-nuevos": [
    {
      clave: "nombre",
      etiqueta: "Nombre",
      campo: "nombre",
      tipo: "texto",
      obligatoriaAlCrear: true,
    },
    {
      clave: "marca",
      etiqueta: "Marca (slug)",
      campo: "marca",
      tipo: "relacion",
      relacion: "marca-maquinaria",
      obligatoriaAlCrear: true,
    },
    {
      clave: "tipo",
      etiqueta: "Tipo (slug)",
      campo: "tipo",
      tipo: "relacion",
      relacion: "tipo-maquinaria",
      dentroDe: "marca",
      obligatoriaAlCrear: true,
    },
    { clave: "orden", etiqueta: "Orden", campo: "orden", tipo: "numero" },
    { clave: "codigo", etiqueta: "Código / referencia", campo: "codigo", tipo: "texto" },
    {
      clave: "peso_operativo_kg",
      etiqueta: "Peso operativo (kg)",
      campo: "pesoOperativoKg",
      tipo: "numero",
    },
    { clave: "entradilla", etiqueta: "Entradilla", campo: "entradilla", tipo: "texto" },
    { clave: "vista_360", etiqueta: "Vista 360 (https://)", campo: "vista360", tipo: "url" },
    {
      clave: "mostrar_en_web",
      etiqueta: "Mostrar en la web",
      campo: "mostrarEnWeb",
      tipo: "casilla",
    },
    // Solo lectura (texto enriquecido y listas: se editan en el panel).
    { clave: "descripcion", etiqueta: "Descripción (solo lectura)", tipo: "texto" },
    {
      clave: "atributos_destacados",
      etiqueta: "Atributos destacados (solo lectura)",
      tipo: "texto",
    },
    { clave: "ficha_tecnica", etiqueta: "Ficha técnica (solo lectura)", tipo: "texto" },
    { clave: "url_ficha", etiqueta: "URL de la ficha", tipo: "texto" },
    { clave: "fotos", etiqueta: "Nº de fotos", tipo: "numero" },
  ],
};

/** El campo que, con valor falso, deja una máquina OCULTA de la web (lo que usa «Deshacer»). */
export const CAMPO_OCULTAR: Record<Coleccion, string> = {
  "equipos-usados": "disponible",
  "equipos-nuevos": "mostrarEnWeb",
};

/** Máximos de una importación. */
export const MAX_FILAS = 200;
export const MAX_BYTES = 1_000_000;

export const editables = (c: Coleccion) => COLUMNAS[c].filter((x) => x.campo);

/* ───── Valores ───── */

const SI = new Set(["si", "sí", "s", "true", "1", "x", "yes"]);
const NO = new Set(["no", "n", "false", "0"]);

export type ValorParseado = { vacio: true } | { vacio: false; valor: unknown } | { error: string };

/** Marca para VACIAR un dato desde el CSV. */
export const VACIAR = "-";

/** Texto de la celda → el valor que se escribe en Payload (o un error legible). */
export function parsearValor(col: Columna, crudo: string): ValorParseado {
  const t = crudo.trim();
  if (t === "") return { vacio: true };
  if (t === VACIAR) return { vacio: false, valor: null };
  switch (col.tipo) {
    case "texto":
      return { vacio: false, valor: t };
    case "url": {
      try {
        const u = new URL(t);
        return u.protocol === "https:" && u.hostname.includes(".")
          ? { vacio: false, valor: t }
          : { error: "Escribe una dirección que empiece por https://." };
      } catch {
        return { error: "Escribe una dirección que empiece por https://." };
      }
    }
    case "numero": {
      const n = Number(t.replace(/\s/g, "").replace(",", "."));
      return /^-?\d+([.,]\d+)?$/.test(t.replace(/\s/g, "")) && Number.isFinite(n)
        ? { vacio: false, valor: n }
        : { error: "Escribe un número (con punto o coma decimal)." };
    }
    case "casilla": {
      const k = t.toLowerCase();
      if (SI.has(k)) return { vacio: false, valor: true };
      if (NO.has(k)) return { vacio: false, valor: false };
      return { error: "Escribe Sí o No." };
    }
    case "fecha": {
      if (!/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?Z?)?$/.test(t)) {
        return { error: "Escribe la fecha como AAAA-MM-DD." };
      }
      const d = new Date(t.length === 10 ? `${t}T12:00:00Z` : t.replace(" ", "T"));
      return Number.isNaN(d.getTime())
        ? { error: "Esa fecha no existe." }
        : { vacio: false, valor: d.toISOString() };
    }
    case "opcion":
      return col.opciones?.includes(t)
        ? { vacio: false, valor: t }
        : { error: `Elige una de: ${col.opciones?.join(", ")}.` };
    case "relacion":
      // Se resuelve por slug en el plan (necesita la base): aquí solo el texto.
      return { vacio: false, valor: t };
  }
}

/**
 * Un valor de Payload (o del CSV ya parseado) como texto estable, para COMPARAR y para mostrar
 * «antes → después». Vacío, `null` e `undefined` son lo mismo.
 */
export function aTexto(valor: unknown, tipo: TipoColumna): string {
  if (valor === null || valor === undefined || valor === "") return "";
  if (tipo === "casilla") return valor === true ? "Sí" : valor === false ? "No" : "";
  if (tipo === "numero") {
    const n = Number(valor);
    return Number.isFinite(n) ? String(n) : String(valor);
  }
  if (tipo === "fecha") {
    const d = new Date(String(valor));
    return Number.isNaN(d.getTime()) ? String(valor) : d.toISOString().slice(0, 10);
  }
  return String(valor);
}
