import { fechaExacta, fechaRelativa } from "../fechas";

/**
 * VISTA RÁPIDA de una fila de los listados del panel (tanda 28 t1): al pulsar la miniatura se abre
 * una ventana con las fotos del elemento y sus datos, sin salir de la lista.
 *
 * AQUÍ, Y SOLO AQUÍ, se dice QUÉ DATOS salen en cada colección. Lógica pura: del documento de
 * Payload (leído con `depth: 1`) a lo que pinta la ventana. Solo salen los campos que existen en
 * esa colección y tienen valor.
 *
 * Lo que el encargo pedía y la colección no tiene, no se inventa: las unidades usadas no tienen
 * precio ni referencia (se muestran el modelo y la ubicación, que son los campos que hay).
 */

type Doc = Record<string, unknown>;

export type Foto = { url: string; alt: string; ancho: number | null; alto: number | null };
export type Dato = { etiqueta: string; valor: string };
export type Estado = { texto: string; tono: "bien" | "aviso" | "neutro" };

export type VistaRapida = {
  titulo: string;
  /** «Equipo usado», «Marca de repuestos»… */
  tipo: string;
  fotos: Foto[];
  estado: Estado | null;
  datos: Dato[];
  /** Su ficha en el panel. */
  editar: string;
  /** Su página pública, solo si hoy se ve en la web. */
  verEnSitio: string | null;
};

/** Qué cuelga de un elemento: se cuenta en el servidor con el acceso de quien pregunta. */
export type Colgante = { etiqueta: string; coleccion: string; campo: string };

type Definicion = {
  tipo: string;
  /** Campo del nombre. */
  titulo: string;
  /** Campo de las fotos (una o varias). */
  fotos: string;
  /** `null`: la colección no tiene nada que la oculte. */
  estado?: (doc: Doc) => Estado | null;
  /** Pares en el orden en que se pintan; los vacíos no salen. */
  datos?: (doc: Doc) => [string, string | null][];
  cuelgan?: Colgante[];
};

const texto = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const miles = new Intl.NumberFormat("es-CO");
const numero = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
/** El nombre de una relación poblada (`depth: 1`). */
const nombreDe = (v: unknown): string | null =>
  v && typeof v === "object" ? texto((v as Doc).nombre) : null;
const siNo = (v: unknown) => (v ? "Sí" : "No");

const VISIBLE: Estado = { texto: "Visible en la web", tono: "bien" };
const OCULTA: Estado = { texto: "Oculta", tono: "aviso" };
/** Estado de las colecciones con la casilla «Mostrar en la web». */
const porCasilla = (doc: Doc): Estado => (doc.mostrarEnWeb === false ? OCULTA : VISIBLE);

const fotos = (doc: Doc, campo: string) => (Array.isArray(doc[campo]) ? doc[campo].length : 0);

export const VISTAS_RAPIDAS: Record<string, Definicion> = {
  "equipos-usados": {
    tipo: "Equipo usado",
    titulo: "nombre",
    fotos: "imagenes",
    estado: (d) =>
      d.mostrarEnWeb === false
        ? OCULTA
        : d.disponible === false
          ? { texto: "Vendida", tono: "neutro" }
          : { texto: "Publicada", tono: "bien" },
    datos: (d) => [
      ["Marca", nombreDe(d.marcaUsada) ?? texto(d.marca)],
      ["Categoría", nombreDe(d.categoria)],
      ["Modelo", texto(d.modelo)],
      ["Año", numero(d.anio) !== null ? String(d.anio) : null],
      ["Horas", numero(d.horometro) !== null ? `${miles.format(d.horometro as number)} h` : null],
      ["Ubicación", texto(d.ubicacion)],
      ["Fotos", String(fotos(d, "imagenes"))],
      ["Ficha técnica en PDF", siNo(d.fichaTecnicaPdf)],
    ],
  },
  "equipos-nuevos": {
    tipo: "Equipo nuevo",
    titulo: "nombre",
    fotos: "imagenes",
    estado: (d) => {
      if (d.mostrarEnWeb === false) return OCULTA;
      const marca = d.marca as Doc | null | undefined;
      // Una marca oculta esconde también sus equipos (`src/lib/nueva/visibilidad.ts`).
      if (marca && typeof marca === "object" && marca.mostrarEnWeb === false) {
        return { texto: "Oculta: su marca no se muestra en la web", tono: "aviso" };
      }
      return VISIBLE;
    },
    datos: (d) => [
      ["Marca", nombreDe(d.marca)],
      ["Tipo", nombreDe(d.tipo)],
      ["Código", texto(d.codigo)],
      ["Fotos", String(fotos(d, "imagenes"))],
      ["Ficha técnica en PDF", siNo(d.fichaTecnicaPdf)],
    ],
  },
  "modelos-repuesto": {
    tipo: "Modelo de repuestos",
    titulo: "nombre",
    fotos: "imagenes",
    estado: porCasilla,
    datos: (d) => [
      ["Marca", nombreDe(d.marca)],
      ["Tipo", nombreDe(d.tipo)],
      ["Serie", texto(d.serie)],
      ["Código", texto(d.codigo)],
      ["Fotos", String(fotos(d, "imagenes"))],
    ],
  },
  marcas: {
    tipo: "Marca de repuestos",
    titulo: "nombre",
    fotos: "logo",
    cuelgan: [
      { etiqueta: "Tipos", coleccion: "tipos-equipo", campo: "marca" },
      { etiqueta: "Modelos", coleccion: "modelos-repuesto", campo: "marca" },
    ],
  },
  "marcas-maquinaria": {
    tipo: "Marca de maquinaria nueva",
    titulo: "nombre",
    fotos: "logo",
    estado: porCasilla,
    datos: (d) => [["Enlace a otra web", texto(d.enlaceExterno)]],
    cuelgan: [
      { etiqueta: "Tipos", coleccion: "tipos-maquinaria", campo: "marca" },
      { etiqueta: "Equipos", coleccion: "equipos-nuevos", campo: "marca" },
    ],
  },
  "marcas-usada": {
    tipo: "Marca de maquinaria usada",
    titulo: "nombre",
    fotos: "logo",
    cuelgan: [{ etiqueta: "Unidades", coleccion: "equipos-usados", campo: "marcaUsada" }],
  },
  "marcas-lubricante": {
    tipo: "Marca de lubricantes",
    titulo: "nombre",
    fotos: "logo",
    datos: (d) => [["Enlace a otra web", texto(d.enlaceExterno)]],
    cuelgan: [{ etiqueta: "Líneas", coleccion: "categorias-lubricante", campo: "marca" }],
  },
  "tipos-equipo": {
    tipo: "Tipo de repuestos",
    titulo: "etiqueta",
    fotos: "imagen",
    datos: (d) => [
      ["Marca", nombreDe(d.marca)],
      ["Cuelga de", nombreDe(d.tipoPadre)],
      ["Series", Array.isArray(d.series) && d.series.length ? String(d.series.length) : null],
    ],
    cuelgan: [{ etiqueta: "Modelos", coleccion: "modelos-repuesto", campo: "tipo" }],
  },
  sedes: {
    tipo: "Sede",
    titulo: "nombre",
    fotos: "foto",
    datos: (d) => [
      ["Ciudad", texto(d.ciudad)],
      ["Departamento", texto(d.departamento)],
      [
        "Tipo de sede",
        d.tipo === "principal" ? "Principal" : d.tipo === "secundaria" ? "Secundaria" : null,
      ],
      [
        "Líneas de contacto",
        Array.isArray(d.lineas) && d.lineas.length ? String(d.lineas.length) : null,
      ],
    ],
  },
  testimonios: {
    tipo: "Testimonio",
    titulo: "nombre",
    fotos: "foto",
    estado: (d) =>
      d.publicado ? { texto: "Publicado", tono: "bien" } : { texto: "Sin publicar", tono: "aviso" },
    datos: (d) => [
      ["Empresa", texto(d.empresa)],
      ["Ciudad", texto(d.ciudad)],
      ["Vídeo", d.video || texto(d.youtube) ? "Sí" : "No"],
      ["Autorización de uso", siNo(d.autorizacionUso)],
    ],
  },
  "tipos-maquinaria": {
    tipo: "Tipo de maquinaria nueva",
    titulo: "nombre",
    fotos: "imagen",
    datos: (d) => [["Marca", nombreDe(d.marca)]],
    cuelgan: [{ etiqueta: "Equipos", coleccion: "equipos-nuevos", campo: "tipo" }],
  },
  "categorias-maquinaria": {
    tipo: "Categoría de maquinaria nueva",
    titulo: "nombre",
    fotos: "imagen",
    datos: (d) => [
      [
        "Tipos que incluye",
        Array.isArray(d.tiposIncluidos) ? String(d.tiposIncluidos.length) : null,
      ],
    ],
  },
  "categorias-usada": {
    tipo: "Categoría de maquinaria usada",
    titulo: "nombre",
    fotos: "imagen",
    estado: porCasilla,
    cuelgan: [{ etiqueta: "Unidades", coleccion: "equipos-usados", campo: "categoria" }],
  },
  "categorias-tecnicas": {
    tipo: "Categoría técnica de repuestos",
    titulo: "nombre",
    fotos: "imagen",
    datos: (d) => [["Grupos", Array.isArray(d.grupos) ? String(d.grupos.length) : null]],
    cuelgan: [{ etiqueta: "Subcategorías", coleccion: "categorias-tecnicas", campo: "padre" }],
  },
  "categorias-lubricante": {
    tipo: "Línea de lubricantes",
    titulo: "nombre",
    fotos: "imagen",
    datos: (d) => [
      ["Marca", nombreDe(d.marca)],
      ["Productos", Array.isArray(d.productos) ? String(d.productos.length) : null],
    ],
  },
  articulos: {
    tipo: "Artículo del blog",
    titulo: "titulo",
    fotos: "imagenDestacada",
    estado: (d) =>
      d._status === "published"
        ? { texto: "Publicado", tono: "bien" }
        : { texto: "Borrador", tono: "aviso" },
    datos: (d) => [
      [
        "Fecha de publicación",
        texto(d.fechaPublicacion) ? fechaExacta(String(d.fechaPublicacion)) : null,
      ],
      ["Categoría", nombreDe(d.categoria)],
      ["Autor", texto(d.autor)],
    ],
  },
};

export const COLECCIONES_CON_VISTA_RAPIDA = Object.keys(VISTAS_RAPIDAS);

/** Las fotos del elemento, de una subida suelta o de varias, ya pobladas. Las sin fichero no salen. */
export function fotosDe(valor: unknown): Foto[] {
  const lista = Array.isArray(valor) ? valor : valor ? [valor] : [];
  return lista.flatMap((f) => {
    if (!f || typeof f !== "object") return [];
    const d = f as Doc;
    const url = texto(d.url);
    if (!url) return [];
    return [{ url, alt: texto(d.alt) ?? "", ancho: numero(d.width), alto: numero(d.height) }];
  });
}

/** ¿Se ve hoy en la web? Sin estado propio, sí. */
export function seVeEnLaWeb(estado: Estado | null): boolean {
  return estado === null || estado.tono === "bien";
}

export function vistaRapidaDe(
  doc: Doc,
  coleccion: string,
  contexto: {
    rutaAdmin: string;
    /** Cuántos elementos cuelgan, por etiqueta; los que no se pudieron contar no vienen. */
    cuentas?: Record<string, number>;
    /** Su dirección pública, si la colección tiene página. */
    rutaPublica?: string | null;
    ahora?: Date;
  },
): VistaRapida | null {
  const definicion = VISTAS_RAPIDAS[coleccion];
  if (!definicion || (typeof doc.id !== "number" && typeof doc.id !== "string")) return null;
  const estado = definicion.estado?.(doc) ?? null;
  const pares: [string, string | null][] = [
    ...(definicion.datos?.(doc) ?? []),
    ...(definicion.cuelgan ?? []).map((c): [string, string | null] => [
      c.etiqueta,
      contexto.cuentas?.[c.etiqueta] !== undefined
        ? miles.format(contexto.cuentas[c.etiqueta]!)
        : null,
    ]),
    [
      "Última modificación",
      texto(doc.updatedAt)
        ? `${fechaRelativa(String(doc.updatedAt), contexto.ahora)} (${fechaExacta(String(doc.updatedAt))})`
        : null,
    ],
  ];
  return {
    titulo: texto(doc[definicion.titulo]) ?? "Sin nombre",
    tipo: definicion.tipo,
    fotos: fotosDe(doc[definicion.fotos]),
    estado,
    datos: pares.flatMap(([etiqueta, valor]) => (valor ? [{ etiqueta, valor }] : [])),
    editar: `${contexto.rutaAdmin}/collections/${coleccion}/${String(doc.id)}`,
    verEnSitio: seVeEnLaWeb(estado) ? (contexto.rutaPublica ?? null) : null,
  };
}
