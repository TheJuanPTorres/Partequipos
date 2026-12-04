import type { Block, Field } from "payload";
import { ocultoSinUso } from "../../lib/fields/ocultoSinUso";

import { validarAncla } from "../../lib/fields/ancla";
import { validarColor } from "../../lib/fields/tipografiaTitulo";
import { validarEnlace } from "../../lib/fields/reglasPortada";
import { validarYouTube } from "../../lib/fields/youtube";
import { camposDeCodigo } from "../../lib/fields/codigoField";
import { nombreWidgetValido } from "../../lib/widgets/aislado";
import { BloqueDocumentoVisor } from "./documentoVisor";

/**
 * BLOQUES DE PÁGINA — los tipos reutilizables del campo `bloques` de
 * `paginas` (decisión de dirección del 2026-10-02; docs/diseno/decisiones-nosotros.md).
 * Nacieron con Nosotros de ux-9, pero no llevan nada de esa página: sirven a
 * cualquier página institucional.
 *
 * La forma que reciben los componentes está en `src/lib/bloques/vista.ts`; la
 * traducción desde estos documentos, en `src/lib/bloques/desdePayload.ts`.
 */

/** Botón opcional: texto y enlace. Sin cualquiera de los dos, no se pinta. */
const boton = (etiqueta: string): Field => ({
  type: "row",
  fields: [
    {
      name: "botonTexto",
      type: "text",
      label: `Texto del ${etiqueta}`,
      admin: { width: "50%" },
    },
    {
      name: "botonEnlace",
      type: "text",
      label: `Enlace del ${etiqueta}`,
      validate: validarEnlace,
      admin: {
        width: "50%",
        description: "Una ruta del sitio (/…/) o una dirección https://. Vacío: sin botón.",
      },
    },
  ],
});

/**
 * Ancla opcional de cualquier bloque: `/servicio-tecnico/#taller` lleva a él.
 * Se copia EXACTA del sitio actual (distingue mayúsculas: «Siniestros»).
 */
const ancla: Field = {
  name: "ancla",
  type: "text",
  label: "Ancla",
  validate: validarAncla,
  admin: {
    description:
      "Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas.",
  },
};

const antetitulo: Field = {
  name: "antetitulo",
  type: "text",
  label: "Antetítulo",
  admin: { description: "Texto corto encima del título. Opcional." },
};

/**
 * Textura de fondo opcional (diseño «Servicio técnico», 2026-10-19): una imagen
 * clara que se pinta una vez, al pie de la sección (la de WordPress son
 * siluetas de maquinaria).
 */
// Sin uso en la web: ninguna de las dos plantillas la pinta (limpieza, paso 1).
const textura: Field = ocultoSinUso({
  name: "textura",
  type: "upload",
  relationTo: "media",
  label: "Textura de fondo",
  admin: {
    description:
      "Opcional. Imagen clara que se pinta una vez al pie de la sección, detrás del texto. Solo la usa el diseño «Servicio técnico».",
  },
});

export const BloqueCabeceraVideo: Block = {
  slug: "cabeceraVideo",
  interfaceName: "BloqueCabeceraVideo",
  labels: { singular: "Cabecera con vídeo", plural: "Cabeceras con vídeo" },
  fields: [
    ancla,
    antetitulo,
    {
      name: "titulo",
      type: "text",
      required: true,
      label: "Título",
      admin: {
        description:
          "Es el título principal de la página (su <h1>). Úsalo una sola vez por página.",
      },
    },
    {
      name: "video",
      type: "upload",
      relationTo: "videos",
      label: "Vídeo de fondo",
      admin: {
        description:
          "En bucle y sin sonido; su póster se ve mientras carga y con «reducir movimiento». Opcional.",
      },
    },
    {
      name: "imagen",
      type: "upload",
      relationTo: "media",
      label: "Imagen de fondo",
      admin: { description: "Se usa si no hay vídeo. Con vídeo, manda el póster del vídeo." },
    },
  ],
};

export const BloquePresentacionImagen: Block = {
  slug: "presentacionImagen",
  interfaceName: "BloquePresentacionImagen",
  // En las versiones de las páginas (PR 8b), tabla con nombre corto: con el de siempre, la clave
  // foránea de la animación pasaba de 63 bytes. En el resto, el nombre de siempre.
  dbName: ({ tableName }: { tableName?: string }) =>
    tableName?.startsWith("_paginas_v")
      ? "paginas_blocks_pres_imagen"
      : `${tableName}_blocks_presentacion_imagen`,
  labels: { singular: "Presentación con imagen", plural: "Presentaciones con imagen" },
  fields: [
    ancla,
    {
      name: "imagen",
      type: "upload",
      relationTo: "media",
      label: "Imagen",
      admin: {
        description:
          "A un lado del texto (debajo en móvil). Si transmite información, como un mapa, cuida su texto alternativo.",
      },
    },
    {
      // «lottie» y no «animacion»: con este, la clave foránea pasaría de 63 bytes
      // (paginas_blocks_presentacion_imagen_animacion_id_animaciones_id_fk, 65).
      name: "lottie",
      type: "upload",
      relationTo: "animaciones",
      label: "Animación (opcional)",
      admin: {
        description:
          "Se reproduce una vez, en el sitio de la imagen, al llegar con el scroll. La imagen sigue haciendo falta: es lo que se ve con «reducir movimiento», si la animación no carga y lo que lee un lector de pantalla. Usa como imagen el último fotograma.",
      },
    },
    antetitulo,
    { name: "titulo", type: "text", required: true, label: "Título" },
    { name: "texto", type: "richText", label: "Texto" },
    boton("botón"),
    textura,
  ],
};

/**
 * PROCESO PASO A PASO (diseño «Servicio técnico», 2026-10-19): título,
 * entradilla y pasos numerados (01, 02, 03…), cada uno con su etiqueta y su
 * texto. En servicio técnico, los de siniestros: valoración, reparación y
 * repuestos.
 */
export const BloqueProcesoPasos: Block = {
  slug: "procesoPasos",
  interfaceName: "BloqueProcesoPasos",
  labels: { singular: "Proceso paso a paso", plural: "Procesos paso a paso" },
  fields: [
    ancla,
    antetitulo,
    { name: "titulo", type: "text", required: true, label: "Título" },
    {
      name: "entradilla",
      type: "textarea",
      label: "Entradilla",
      admin: { description: "Opcional. Una frase bajo el título." },
    },
    {
      name: "pasos",
      type: "array",
      label: "Pasos",
      labels: { singular: "Paso", plural: "Pasos" },
      minRows: 1,
      maxRows: 8,
      admin: { description: "En este orden; se numeran solos (01, 02, 03…)." },
      fields: [
        { name: "etiqueta", type: "text", required: true, label: "Nombre del paso" },
        { name: "texto", type: "textarea", required: true, label: "Texto" },
      ],
    },
    boton("botón"),
    textura,
  ],
};

export const BloqueCifras: Block = {
  slug: "cifras",
  interfaceName: "BloqueCifras",
  labels: { singular: "Cifras", plural: "Cifras" },
  fields: [
    ancla,
    {
      name: "cifras",
      type: "array",
      label: "Cifras",
      labels: { singular: "Cifra", plural: "Cifras" },
      minRows: 1,
      maxRows: 4,
      admin: { description: "El número cuenta desde cero al llegar con el scroll." },
      fields: [
        {
          type: "row",
          fields: [
            {
              name: "prefijo",
              type: "text",
              label: "Prefijo",
              admin: { width: "25%", description: "Ej. «+»." },
            },
            {
              name: "numero",
              type: "number",
              required: true,
              min: 0,
              label: "Número",
              admin: { width: "50%", description: "Sin separadores: 10000." },
            },
            {
              name: "sufijo",
              type: "text",
              label: "Sufijo",
              admin: { width: "25%", description: "Ej. «%» o «+»." },
            },
          ],
        },
        { name: "etiqueta", type: "text", required: true, label: "Etiqueta" },
      ],
    },
  ],
};

export const BloqueFranjaMarquee: Block = {
  slug: "franjaMarquee",
  interfaceName: "BloqueFranjaMarquee",
  labels: { singular: "Franja con texto en movimiento", plural: "Franjas con texto en movimiento" },
  fields: [
    ancla,
    {
      name: "texto",
      type: "text",
      required: true,
      label: "Texto en movimiento",
      admin: {
        description: "Se repite de lado a lado, tal como se escribe. Ej. «Marcas Aliadas».",
      },
    },
    {
      name: "imagenFondo",
      type: "upload",
      relationTo: "media",
      label: "Imagen de fondo",
      admin: { description: "Decorativa. Es la primera del pase de fotos." },
    },
    {
      name: "fondosExtra",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      label: "Más fotos de fondo",
      admin: {
        description:
          "Opcional. Con alguna, la franja pasa de una foto a otra cada 5 s, empezando por la «Imagen de fondo». Decorativas.",
      },
    },
    {
      name: "imagenFrontal",
      type: "upload",
      relationTo: "media",
      label: "Máquina recortada (PNG transparente)",
      admin: { description: "Va delante del texto. Decorativa. Opcional." },
    },
  ],
};

/**
 * «Marcas aliadas» (diseño del cliente, 2026-10-26; Nosotros): sustituye a la franja con texto en
 * movimiento de esa página. Fotos de fondo en pase lento y una tarjeta por empresa del grupo.
 */
export const BloqueMarcasAliadas: Block = {
  slug: "marcasAliadas",
  interfaceName: "BloqueMarcasAliadas",
  labels: { singular: "Marcas aliadas", plural: "Marcas aliadas" },
  fields: [
    ancla,
    {
      name: "titulo",
      type: "text",
      required: true,
      defaultValue: "Marcas aliadas",
      label: "Título",
    },
    {
      name: "imagenFondo",
      type: "upload",
      relationTo: "media",
      label: "Imagen de fondo",
      admin: { description: "Decorativa, tenue. Es la primera del pase de fotos." },
    },
    {
      name: "fondosExtra",
      type: "upload",
      relationTo: "media",
      hasMany: true,
      label: "Más fotos de fondo",
      admin: {
        description:
          "Opcional. Con alguna, el fondo pasa de una foto a otra con un fundido lento, empezando por la «Imagen de fondo». Decorativas.",
      },
    },
    {
      name: "tarjetas",
      type: "array",
      label: "Tarjetas",
      labels: { singular: "Tarjeta", plural: "Tarjetas" },
      minRows: 1,
      admin: {
        description:
          "Una por empresa, en este orden (arrástralas para reordenar). Cinco caben en una fila en pantalla ancha.",
      },
      fields: [
        { name: "nombre", type: "text", required: true, label: "Nombre" },
        {
          name: "texto",
          type: "text",
          label: "Frase",
          admin: { description: "Una línea corta sobre la foto. Opcional." },
        },
        {
          name: "logo",
          type: "upload",
          relationTo: "media",
          label: "Logo",
          admin: { description: "Va sobre blanco. Sin logo, se escribe el nombre." },
        },
        {
          name: "foto",
          type: "upload",
          relationTo: "media",
          label: "Foto",
          admin: { description: "Se tiñe con el color de la empresa. Decorativa." },
        },
        {
          name: "color",
          type: "text",
          label: "Color de la empresa",
          validate: validarColor,
          admin: {
            placeholder: "#0A5BB0",
            components: { Field: "/components/admin/CampoColor" },
            description:
              "Tiñe la foto y marca el foco y el botón al pasar el ratón. Vacío: gris oscuro.",
          },
        },
        {
          name: "enlace",
          type: "text",
          label: "Enlace a su web",
          validate: validarEnlace,
          admin: { description: "Se abre en una pestaña nueva. Una dirección https://." },
        },
      ],
    },
  ],
};

export const BloqueTarjetasExpandibles: Block = {
  slug: "tarjetasExpandibles",
  /*
   * Nombre de tabla corto: con el del slug, la clave foránea de la imagen de
   * cada tarjeta mide 66 caracteres y Postgres la corta a 63, así que la base
   * no cuadra con el snapshot (falló «Migrar desde cero»). Así mide 58.
   */
  dbName: "paginas_blocks_tarjetas_exp",
  interfaceName: "BloqueTarjetasExpandibles",
  labels: { singular: "Tarjetas expandibles", plural: "Tarjetas expandibles" },
  fields: [
    ancla,
    antetitulo,
    { name: "titulo", type: "text", required: true, label: "Título" },
    {
      name: "tarjetas",
      type: "array",
      label: "Tarjetas",
      labels: { singular: "Tarjeta", plural: "Tarjetas" },
      minRows: 1,
      admin: {
        description:
          "Una abierta y las demás plegadas; rotan cada 4 s. Con más de 4 las plegadas quedan muy estrechas.",
      },
      fields: [
        { name: "titulo", type: "text", required: true, label: "Título" },
        {
          name: "texto",
          type: "textarea",
          label: "Texto",
          admin: { description: "Se ve con la tarjeta abierta." },
        },
        { name: "imagen", type: "upload", relationTo: "media", label: "Imagen de fondo" },
        {
          name: "enlace",
          type: "text",
          label: "Enlace",
          validate: validarEnlace,
          admin: { description: "Una ruta del sitio (/…/) o una dirección https://. Opcional." },
        },
      ],
    },
    boton("botón"),
  ],
};

export const BloqueGaleria: Block = {
  slug: "galeria",
  interfaceName: "BloqueGaleria",
  labels: { singular: "Galería", plural: "Galerías" },
  fields: [
    ancla,
    antetitulo,
    {
      name: "titulo",
      type: "text",
      label: "Título",
      admin: {
        description: "Opcional. Sin título, la galería se anuncia solo a lectores de pantalla.",
      },
    },
    // Sin uso en la web: ninguna plantilla pinta el texto de la galería (limpieza, paso 1).
    ocultoSinUso({
      name: "texto",
      type: "textarea",
      label: "Texto de presentación",
      admin: { description: "Opcional. Una frase bajo el título que presenta las fotos." },
    }),
    {
      name: "imagenes",
      type: "array",
      label: "Imágenes",
      labels: { singular: "Imagen", plural: "Imágenes" },
      minRows: 1,
      admin: {
        description: "En este orden, en una rejilla. Cuida el texto alternativo de cada una.",
      },
      fields: [
        { name: "imagen", type: "upload", relationTo: "media", required: true, label: "Imagen" },
      ],
    },
  ],
};

export const BloqueVideoYoutube: Block = {
  slug: "videoYoutube",
  interfaceName: "BloqueVideoYoutube",
  labels: { singular: "Vídeo de YouTube", plural: "Vídeos de YouTube" },
  fields: [
    ancla,
    antetitulo,
    { name: "titulo", type: "text", required: true, label: "Título" },
    { name: "texto", type: "richText", label: "Texto" },
    {
      name: "youtube",
      type: "text",
      required: true,
      label: "Enlace de YouTube",
      validate: validarYouTube,
      admin: {
        description:
          "Se abre en una ventana desde youtube-nocookie.com, y solo al pulsar «reproducir»: hasta entonces no se carga nada de YouTube.",
      },
    },
    {
      name: "miniatura",
      type: "upload",
      relationTo: "media",
      label: "Imagen de portada del vídeo",
      admin: {
        description: "La que se ve antes de reproducir. Sin ella, un fondo oscuro con el botón.",
      },
    },
    {
      // Diseño «Servicio técnico» (2026-10-20, dirección): el recuadro bajo el vídeo de YouTube.
      name: "descripcionYoutube",
      type: "textarea",
      label: "Descripción del vídeo de YouTube (opcional)",
      admin: {
        description:
          "Texto del recuadro bajo el vídeo de YouTube en el carrusel. Solo lo usa el diseño «Servicio técnico».",
      },
    },
    {
      // Diseño «Servicio técnico» (2026-10-19): el vídeo propio junto al de YouTube.
      name: "videoTaller",
      type: "upload",
      relationTo: "videos",
      label: "Vídeo del taller (opcional)",
      admin: {
        description:
          "Un vídeo de «Vídeos» que se pinta junto al de YouTube, con sus controles y su póster. Solo lo usa el diseño «Servicio técnico».",
      },
    },
    // Sin uso en la web: la plantilla de Servicio técnico no lo pinta (limpieza, paso 1).
    ocultoSinUso({
      name: "videoFondo",
      type: "upload",
      relationTo: "videos",
      label: "Vídeo de fondo (opcional)",
      admin: {
        description:
          "Decorativo, sin sonido: detrás del texto, solo en pantallas grandes y con botón de pausa. Solo lo usa el diseño «Servicio técnico».",
      },
    }),
  ],
};

export const BloqueFormularioContacto: Block = {
  slug: "formularioContacto",
  interfaceName: "BloqueFormularioContacto",
  labels: { singular: "Formulario de contacto", plural: "Formularios de contacto" },
  fields: [
    ancla,
    antetitulo,
    { name: "titulo", type: "text", required: true, label: "Título" },
    {
      name: "texto",
      type: "textarea",
      label: "Texto",
      admin: { description: "Opcional: una o dos líneas bajo el título." },
    },
    {
      name: "botonTexto",
      type: "text",
      label: "Texto del botón",
      admin: {
        description: "Vacío: «Enviar solicitud». Las solicitudes llegan a «Solicitudes» del panel.",
      },
    },
  ],
};

/**
 * BLOQUE «HTML» (tanda 27, tarea 4, punto 3): un trozo de HTML y CSS propios entre los demás
 * bloques, con el mismo motor que el modo «Código» de la página (limpieza en el servidor, CSS
 * encerrado en el bloque y etiquetas especiales). Solo lo añaden, cambian, mueven o quitan el
 * administrador y quien tenga «Puede usar código» (`codigoDePagina`).
 */
export const BloqueHtml: Block = {
  slug: "codigoHtml",
  interfaceName: "BloqueHtml",
  labels: { singular: "HTML", plural: "HTML" },
  fields: [ancla, ...camposDeCodigo()],
};

/**
 * BLOQUE «WIDGET» (tanda 28, tarea 2): coloca uno de los «Widgets interactivos» de la página (su
 * JavaScript corre aislado: `src/lib/widgets/aislado.ts`). Solo lo añaden, cambian, mueven o
 * quitan el administrador y quien tenga «Puede usar JavaScript» (`widgetsDePagina`).
 */
export const BloqueWidget: Block = {
  slug: "widget",
  interfaceName: "BloqueWidget",
  labels: { singular: "Widget", plural: "Widgets" },
  fields: [
    ancla,
    {
      name: "nombre",
      type: "text",
      label: "Nombre del widget",
      required: true,
      validate: (v: unknown) =>
        nombreWidgetValido(v) || "Solo minúsculas, números y guiones (hasta 40).",
      admin: {
        description:
          "El nombre de uno de los «Widgets interactivos» de esta página (al final del formulario).",
      },
    },
  ],
};

export const BLOQUES_PAGINA: Block[] = [
  BloqueCabeceraVideo,
  BloquePresentacionImagen,
  BloqueCifras,
  BloqueFranjaMarquee,
  BloqueMarcasAliadas,
  BloqueTarjetasExpandibles,
  BloqueGaleria,
  BloqueVideoYoutube,
  BloqueFormularioContacto,
  BloqueProcesoPasos,
  BloqueDocumentoVisor,
  BloqueHtml,
  BloqueWidget,
];

/**
 * BLOQUES RETIRADOS DEL SELECTOR (limpieza del panel, paso 1, 2026-11-18, dirección): siguen en
 * el esquema —sus tablas y lo que ya se haya guardado no se tocan—, pero «Añadir bloque» ya no los
 * ofrece. «Franja con texto en movimiento» la sustituyó «Marcas aliadas» en Nosotros. El paso 3
 * los borra con migración, tras comprobar en producción que ninguna página los lleva.
 */
export const BLOQUES_RETIRADOS: readonly string[] = ["franjaMarquee"];

/**
 * `filterOptions` del campo de bloques: los bloques que se pueden añadir. Si la página YA lleva un
 * bloque retirado, se permiten todos, porque Payload rechaza al guardar un bloque presente que no
 * esté permitido y la página no se podría guardar.
 *
 * El bloque «HTML» solo se ofrece a quien puede usar código (`conCodigo`); si la página ya lo
 * lleva, se deja en la lista por la misma razón (el gancho `codigoDePagina` impide igualmente que
 * quien no tiene el permiso lo añada, lo cambie o lo quite). Igual el bloque «Widget» con
 * «Puede usar JavaScript» (`conJavascript`, gancho `widgetsDePagina`).
 */
export function bloquesElegibles(
  bloques: unknown,
  conCodigo = true,
  conJavascript = true,
): true | string[] {
  const tipos = Array.isArray(bloques)
    ? bloques.map((b) =>
        typeof b === "object" && b !== null ? ((b as { blockType?: string }).blockType ?? "") : "",
      )
    : [];
  if (tipos.some((t) => BLOQUES_RETIRADOS.includes(t))) return true;
  const sinHtml = !conCodigo && !tipos.includes(BloqueHtml.slug);
  const sinWidget = !conJavascript && !tipos.includes(BloqueWidget.slug);
  return BLOQUES_PAGINA.map((b) => b.slug).filter(
    (slug) =>
      !BLOQUES_RETIRADOS.includes(slug) &&
      !(sinHtml && slug === BloqueHtml.slug) &&
      !(sinWidget && slug === BloqueWidget.slug),
  );
}
