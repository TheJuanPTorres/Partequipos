/**
 * FORMA DE DATOS DE LOS BLOQUES DE PÁGINA — lo que reciben los componentes.
 *
 * Son los bloques reutilizables del campo `bloques` de `paginas`
 * (docs/diseno/decisiones-nosotros.md §3). Cada tipo lleva el `blockType` y
 * los nombres de campo que tendrá el bloque en Payload; la única diferencia
 * es que aquí las relaciones (`media`, `videos`) ya vienen RESUELTAS a lo que
 * se pinta: URL, medidas y texto alternativo.
 *
 * Así los componentes no dependen del esquema: se construyen y se verifican
 * con datos fijos antes de la migración, y en la ventana solo se añade la
 * traducción de los documentos de Payload a estas formas.
 */
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";

export type ImagenBloque = {
  url: string;
  alt: string;
  width: number;
  height: number;
  /** `object-position` del punto focal, p. ej. «50% 50%». */
  posicion?: string;
};

export type VideoBloque = {
  url: string;
  /** Primer fotograma o imagen equivalente: se ve hasta que el vídeo arranca, y con movimiento reducido. */
  poster: ImagenBloque | null;
  decorativo: boolean;
  descripcion: string;
};

export type EnlaceBloque = { texto: string; href: string };

/** Animación Lottie: el JSON se pide en el navegador, al acercarse a la pantalla. */
export type AnimacionBloque = { url: string; ancho: number; alto: number };

export type VistaCabeceraVideo = {
  blockType: "cabeceraVideo";
  id?: string | null;
  /** Ancla del bloque, sin «#»: `/pagina/#ancla` lleva a él. */
  ancla?: string | null;
  antetitulo?: string | null;
  /** El `<h1>` de la página. */
  titulo: string;
  video: VideoBloque | null;
  /** Fondo si no hay vídeo. Con vídeo, se usa su póster. */
  imagen: ImagenBloque | null;
};

export type VistaPresentacionImagen = {
  blockType: "presentacionImagen";
  id?: string | null;
  /** Ancla del bloque, sin «#»: `/pagina/#ancla` lleva a él. */
  ancla?: string | null;
  imagen: ImagenBloque | null;
  /** Sustituye a la imagen mientras se reproduce; la imagen queda para movimiento reducido y fallos. */
  animacion: AnimacionBloque | null;
  antetitulo?: string | null;
  titulo: string;
  texto: SerializedEditorState | null;
  boton: EnlaceBloque | null;
  /** Solo el diseño «Servicio técnico»: imagen clara al pie de la sección. */
  textura?: ImagenBloque | null;
};

/**
 * «Documento en visor» (2026-10-20): solo el id y el título; el componente pide
 * el documento con sus páginas (`DocumentoVisor`).
 */
export type VistaDocumentoVisor = {
  blockType: "documentoVisor";
  id?: string | null;
  ancla?: string | null;
  documento: number;
  titulo: string | null;
};

/** «Proceso paso a paso» (2026-10-19): pasos numerados con etiqueta y texto. */
export type VistaProcesoPasos = {
  blockType: "procesoPasos";
  id?: string | null;
  ancla?: string | null;
  antetitulo?: string | null;
  titulo: string;
  entradilla: string | null;
  pasos: { id?: string | null; etiqueta: string; texto: string }[];
  boton: EnlaceBloque | null;
  textura?: ImagenBloque | null;
};

export type Cifra = {
  id?: string | null;
  prefijo?: string | null;
  numero: number;
  sufijo?: string | null;
  etiqueta: string;
};

export type VistaCifras = {
  blockType: "cifras";
  id?: string | null;
  /** Ancla del bloque, sin «#»: `/pagina/#ancla` lleva a él. */
  ancla?: string | null;
  cifras: Cifra[];
};

export type VistaFranjaMarquee = {
  blockType: "franjaMarquee";
  id?: string | null;
  /** Ancla del bloque, sin «#»: `/pagina/#ancla` lleva a él. */
  ancla?: string | null;
  /** El texto que se repite en movimiento, p. ej. «Marcas aliadas». */
  texto: string;
  /**
   * Las fotos de fondo, que se alternan con el efecto Ken Burns (plantilla 4089 de Andrés,
   * 2026-10-26: «slideshow» de Elementor). Hoy, la «Imagen de fondo» del bloque.
   */
  fondos: ImagenBloque[];
  /** La máquina recortada (PNG transparente) que va delante del texto. */
  imagenFrontal: ImagenBloque | null;
};

export type TarjetaAliada = {
  id?: string | null;
  nombre: string;
  /** Frase corta sobre la foto; vacía, no se pinta. */
  texto: string;
  logo: ImagenBloque | null;
  foto: ImagenBloque | null;
  /** Color de la empresa, `#RGB` o `#RRGGBB`; vacío o inválido, `null` (gris oscuro). */
  color: string | null;
  /** Su web, siempre en pestaña nueva. */
  href: string | null;
};

export type VistaMarcasAliadas = {
  blockType: "marcasAliadas";
  id?: string | null;
  /** Ancla del bloque, sin «#»: `/pagina/#ancla` lleva a él. */
  ancla?: string | null;
  titulo: string;
  /** Las fotos del fondo, en su orden de relevo. */
  fondos: ImagenBloque[];
  tarjetas: TarjetaAliada[];
};

export type TarjetaExpandible = {
  id?: string | null;
  titulo: string;
  texto?: string | null;
  imagen: ImagenBloque | null;
  href?: string | null;
};

export type VistaTarjetasExpandibles = {
  blockType: "tarjetasExpandibles";
  id?: string | null;
  /** Ancla del bloque, sin «#»: `/pagina/#ancla` lleva a él. */
  ancla?: string | null;
  antetitulo?: string | null;
  titulo: string;
  tarjetas: TarjetaExpandible[];
  boton: EnlaceBloque | null;
};

export type VistaGaleria = {
  blockType: "galeria";
  id?: string | null;
  ancla?: string | null;
  antetitulo?: string | null;
  /** Sin título, la galería se anuncia solo a lectores de pantalla. */
  titulo?: string | null;
  /** Frase que presenta las fotos, bajo el título. */
  texto?: string | null;
  imagenes: ImagenBloque[];
};

export type VistaVideoYoutube = {
  blockType: "videoYoutube";
  id?: string | null;
  ancla?: string | null;
  antetitulo?: string | null;
  titulo: string;
  texto: SerializedEditorState | null;
  /** Id de 11 caracteres y segundo de inicio, ya validados. */
  video: { id: string; inicio: number | null };
  miniatura: ImagenBloque | null;
  /** Solo el diseño «Servicio técnico»: el recuadro bajo el vídeo de YouTube. */
  descripcionYoutube?: string | null;
  /** Solo el diseño «Servicio técnico»: el vídeo propio del taller y el de fondo. */
  videoTaller?: VideoBloque | null;
  videoFondo?: VideoBloque | null;
};

export type VistaFormularioContacto = {
  blockType: "formularioContacto";
  id?: string | null;
  ancla?: string | null;
  antetitulo?: string | null;
  titulo: string;
  texto?: string | null;
  botonTexto?: string | null;
};

/** Bloque «HTML» (tanda 27, tarea 4): HTML y CSS ya limpios; los pinta `HtmlSeguro`. */
export type VistaCodigoHtml = {
  blockType: "codigoHtml";
  id?: string | null;
  ancla?: string | null;
  html: string;
  css: string;
};

/** Bloque «Widget» (tanda 28, tarea 2): coloca un widget aislado de la página por su nombre. */
export type VistaWidget = {
  blockType: "widget";
  id?: string | null;
  ancla?: string | null;
  nombre: string;
};

export type VistaBloque =
  | VistaCabeceraVideo
  | VistaPresentacionImagen
  | VistaCifras
  | VistaFranjaMarquee
  | VistaMarcasAliadas
  | VistaTarjetasExpandibles
  | VistaGaleria
  | VistaVideoYoutube
  | VistaFormularioContacto
  | VistaProcesoPasos
  | VistaDocumentoVisor
  | VistaCodigoHtml
  | VistaWidget;

/**
 * Formato de las cifras como en ux-9: separador de miles «,» (el que pone el
 * contador de Elementor por defecto), sin decimales. «10000» → «10,000».
 */
export function formatearCifra(n: number): string {
  const entero = Math.round(Math.abs(n));
  const texto = String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return n < 0 ? `-${texto}` : texto;
}

/**
 * Valor intermedio del contador en el instante `t` (0–1). Curva «swing» de
 * jQuery, la que usa el contador de Elementor: 0,5 − cos(t·π)/2.
 */
export function valorContador(final: number, t: number): number {
  const p = Math.min(1, Math.max(0, t));
  return final * (0.5 - Math.cos(p * Math.PI) / 2);
}

/** ¿Hay un `<h1>` en los bloques? Solo lo pone la cabecera. */
export function tieneCabecera(bloques: readonly VistaBloque[]): boolean {
  return bloques.some((b) => b.blockType === "cabeceraVideo");
}
