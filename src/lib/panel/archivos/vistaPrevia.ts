import { tamanoLegible, vistaDeDocumento, type PaginaVisor } from "../../documentos/visor";
import { motivoAltFlojo } from "../../media/altFlojo";

/**
 * VISTA PREVIA DE UN ARCHIVO en el panel (tanda 27 t5). Lógica pura: del documento de Payload
 * (imagen, PDF, vídeo, fuente u otro) a lo que pinta la ventana. Las URL optimizadas se calculan
 * en el navegador, al abrir.
 */

export type TipoDeArchivo = "imagen" | "pdf" | "video" | "fuente" | "otro";

export type VistaPrevia = {
  tipo: TipoDeArchivo;
  /** Nombre del fichero. */
  nombre: string;
  /** Cómo se llama en el panel, si no es el nombre del fichero. */
  titulo: string | null;
  url: string;
  /** «WebP», «PDF», «MP4»… o el tipo MIME tal cual. */
  formato: string | null;
  peso: string | null;
  bytes: number | null;
  /** Enlace a su ficha en el panel. */
  editar: string;
  imagen?: {
    alt: string | null;
    /** Por qué el texto alternativo es flojo, o `null` si está bien. */
    avisoAlt: string | null;
    ancho: number | null;
    alto: number | null;
  };
  pdf?: { paginas: PaginaVisor[] };
  video?: { poster: string | null; descripcion: string | null };
  fuente?: { nombre: string; formato: string | null };
};

type Doc = Record<string, unknown>;

const texto = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const numero = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;

const FORMATOS: Record<string, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
  "application/pdf": "PDF",
  "video/mp4": "MP4",
  "video/webm": "WebM",
  "font/woff2": "WOFF2",
  "font/woff": "WOFF",
  "font/ttf": "TTF",
  "font/otf": "OTF",
};

const EXTENSIONES_FUENTE = /\.(woff2?|ttf|otf)$/i;

export function tipoDeArchivo(mime: string | null, nombre: string): TipoDeArchivo {
  const m = (mime ?? "").toLowerCase();
  if (m.startsWith("image/")) return "imagen";
  if (m === "application/pdf") return "pdf";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("font/") || m.includes("font") || EXTENSIONES_FUENTE.test(nombre)) {
    return "fuente";
  }
  return "otro";
}

export function formatoLegible(mime: string | null, nombre: string): string | null {
  const m = (mime ?? "").toLowerCase();
  if (FORMATOS[m]) return FORMATOS[m];
  const extension = /\.([a-z0-9]{2,5})$/i.exec(nombre)?.[1];
  return extension ? extension.toUpperCase() : mime;
}

/** `null` si el documento no tiene fichero (sin URL no hay nada que ver). */
export function vistaPreviaDe(doc: Doc, coleccion: string, rutaAdmin: string): VistaPrevia | null {
  const url = texto(doc.url);
  if (!url) return null;
  const nombre = texto(doc.filename) ?? "archivo";
  const mime = texto(doc.mimeType);
  const tipo = tipoDeArchivo(mime, nombre);
  const bytes = numero(doc.filesize);
  const titulo = texto(doc.titulo) ?? texto(doc.nombre) ?? null;

  const vista: VistaPrevia = {
    tipo,
    nombre,
    titulo: titulo && titulo !== nombre ? titulo : null,
    url,
    formato: formatoLegible(mime, nombre),
    peso: tamanoLegible(bytes),
    bytes,
    editar: `${rutaAdmin}/collections/${coleccion}/${String(doc.id)}`,
  };

  if (tipo === "imagen") {
    const alt = texto(doc.alt);
    vista.imagen = {
      alt,
      // Solo las colecciones con texto alternativo (Imágenes) pueden tenerlo flojo.
      avisoAlt: "alt" in doc ? motivoAltFlojo(alt, nombre) : null,
      ancho: numero(doc.width),
      alto: numero(doc.height),
    };
  } else if (tipo === "pdf") {
    const documento = vistaDeDocumento({
      titulo: titulo ?? nombre,
      url,
      filesize: bytes,
      paginas: Array.isArray(doc.paginas) ? (doc.paginas as never) : [],
    });
    vista.pdf = { paginas: documento?.paginas ?? [] };
  } else if (tipo === "video") {
    const poster = doc.poster && typeof doc.poster === "object" ? (doc.poster as Doc) : null;
    vista.video = { poster: texto(poster?.url), descripcion: texto(doc.descripcion) };
  } else if (tipo === "fuente") {
    vista.fuente = { nombre: titulo ?? nombre, formato: texto(doc.formato) };
  }
  return vista;
}

/** «1:05», «0:07», «1:02:03». Sin duración conocida, `null`. */
export function duracionLegible(segundos: number | null | undefined): string | null {
  if (typeof segundos !== "number" || !Number.isFinite(segundos) || segundos <= 0) return null;
  const total = Math.round(segundos);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
