import type { CollectionConfig, Field } from "payload";
import { ocultoSinUso } from "../lib/fields/ocultoSinUso";

import {
  alineacionTextoField,
  alineacionTituloField,
  anchoTextoField,
  tamanoMaquinaField,
} from "../lib/fields/alineacionTexto";
import { avisoField } from "../lib/fields/avisoField";
import { validarEnlace } from "../lib/fields/reglasPortada";
import { validarMarcasSinRepetir, type FilaBanda } from "../lib/portada/marcasBanda";
import { seoField } from "../lib/fields/seoField";
import { SLUG_POLITICA_GARANTIA } from "../lib/politica/animaciones";
import { tipografiaTituloField } from "../lib/fields/tipografiaTitulo";
import { BLOQUE_BANDA_LOGO, BLOQUE_BANDA_MARCA } from "./bloques/bandaLogos";
import { BLOQUES_PAGINA, bloquesElegibles } from "./bloques/bloquesPagina";
import { validarYouTube } from "../lib/fields/youtube";
import { enlace, parrafo, texto } from "../lib/fields/textosPortada";
import { revalidarPagina, revalidarPaginaBorrada } from "./hooks/revalidateHooks";
import { slugEditable } from "../lib/fields/slugField";
import { conCopia, duplicarComoBorrador, slugDeCopia } from "../lib/fields/duplicar";
import { direccionDePaginaValida, enlacesDeTextoSeguros } from "./hooks/direccionDePagina";
import { slugUnicoFrenteA } from "./hooks/slugUnicoEntreColecciones";
import {
  borradoAdmin,
  escrituraContenido,
  lecturaFiltrada,
  soloPersonal,
} from "../lib/seguridad/acceso";
import { nacePublicado, PUBLICADO, VERSIONES_CON_BORRADORES } from "../lib/borradores";
import { conPestanas } from "../lib/fields/pestanasFicha";
import { camposDeCodigo } from "../lib/fields/codigoField";
import { campoCodigo, puedeUsarCodigo, puedeUsarJavascript } from "../lib/seguridad/acceso";
import { campoWidgets } from "../lib/fields/widgetsField";
import { widgetsDePagina } from "./hooks/widgetsPagina";
import { codigoDePagina } from "./hooks/codigoPagina";
import { VISTA_PREVIA_PAGINA } from "../lib/vistaPrevia/enVivo";

/** ¿La página se construye con código? (oculta lo que en ese modo no se pinta). */
const enModoCodigo = (data: unknown) =>
  (data as { construccion?: string } | undefined)?.construccion === "codigo";

/**
 * Páginas institucionales y legales (nosotros, contacto, servicio técnico,
 * políticas…). Una fila por URL del sitio.
 *
 * Sobre el `slug`: aquí es la **ruta completa** relativa a la raíz, porque estas
 * páginas no cuelgan de una jerarquía como el catálogo y alguna está anidada
 * (`nosotros/trabaja-con-nosotros`). Se copia literal del rastreo: la jerarquía
 * de URLs es intocable (CLAUDE.md §3.3).
 */
/** Descripción con aviso si la página tiene bloques (`src/components/admin/AvisoBloques`). */
/**
 * Una imagen del KIT DE LA PORTADA del cliente (2026-10-26): render recortado, su reflejo o la foto
 * de una tarjeta. Decorativa (`alt` vacío al pintarla) y opcional: sin ella, la sección se pinta sin
 * ese adorno, sin hueco. En Payload y no en el repositorio (assets nunca en `public/`).
 */
const imagenKit = (name: string, label: string, description: string) => ({
  name,
  type: "upload" as const,
  relationTo: "media" as const,
  label,
  admin: { description },
});

const AVISO_BLOQUES = (texto?: string) => ({
  path: "/components/admin/AvisoBloques",
  clientProps: texto ? { texto } : {},
});

const AYUDA_ANCHO_USADOS =
  "En esta sección la columna ya es estrecha: solo «Estrecho» cambia el aspecto.";

export const PaginaInstitucional: CollectionConfig = {
  slug: "paginas",
  labels: {
    singular: "Página",
    plural: "Páginas",
  },
  admin: {
    useAsTitle: "titulo",
    group: "Páginas",
    description:
      "Páginas del sitio: institucionales, legales y páginas nuevas (campañas, avisos…).",
    // Vista previa en vivo a 390, 768 y 1440 (tanda 27, tarea 4): la página con lo que se escribe.
    livePreview: VISTA_PREVIA_PAGINA,
  },
  access: {
    // Con el token de lectura (runbooks), solo lo publicado: nunca un borrador.
    read: lecturaFiltrada(PUBLICADO),
    readVersions: soloPersonal,
    create: escrituraContenido,
    update: escrituraContenido,
    delete: borradoAdmin,
  },
  // Borradores y versiones (PR 8b): la web solo lee lo publicado (`soloPublicado`), salvo la vista
  // previa del borrador, que pide el personal con sesión.
  versions: VERSIONES_CON_BORRADORES,
  hooks: {
    // Al duplicar, la copia nace en borrador (`duplicar.ts`).
    beforeOperation: [duplicarComoBorrador, nacePublicado],
    // Lado inverso del guardarraiz: una pagina no puede tapar un articulo del
    // blog, que vive en el mismo espacio de nombres raiz.
    beforeValidate: [
      slugUnicoFrenteA("articulos", "un artículo del blog"),
      // Formato, rutas propias de la web y origen de una redirección (tanda 26, tarea 6).
      direccionDePaginaValida,
      enlacesDeTextoSeguros,
    ],
    // Modo «Código» y bloques «HTML»: permiso y limpieza en el servidor (tanda 27, tarea 4).
    beforeChange: [codigoDePagina, widgetsDePagina],
    afterChange: [revalidarPagina],
    afterDelete: [revalidarPaginaBorrada],
  },
  fields: conPestanas(
    [
      {
        name: "titulo",
        type: "text",
        required: true,
        label: "Título",
        // Al duplicar, «(copia)» (`duplicar.ts`).
        hooks: { beforeDuplicate: [conCopia] },
      },
      {
        name: "slug",
        type: "text",
        required: true,
        unique: true,
        index: true,
        label: "Dirección web",
        admin: {
          position: "sidebar",
          description:
            "La dirección de la página: minúsculas sin tildes ni ñ, números y guiones, con «/» entre tramos y sin barras al principio ni al final. Ej.: «nosotros» o «nosotros/trabaja-con-nosotros». La portada usa «inicio». " +
            "No puede empezar por una sección propia de la web (maquinaria-pesada, repuestos-maquinaria-pesada-colombia, lubricantes, noticias, buscar…) ni ser el origen de una redirección. " +
            "Después de crearla ya no se puede cambiar; si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva.",
        },
        // Igual que el resto de slugs (ADR 0005, parte B): solo al crear, o con el
        // permiso. El 301 desde la ruta anterior ya lo crea `revalidarPagina`.
        access: { update: slugEditable },
        // Al duplicar, una dirección libre: «<dirección>-copia», «-copia-2»… (`duplicar.ts`).
        hooks: { beforeDuplicate: [slugDeCopia] },
      },
      // Sin uso en la web: solo era una columna del panel (limpieza, paso 1).
      ocultoSinUso({
        name: "tipoPagina",
        type: "select",
        defaultValue: "institucional",
        label: "Tipo",
        options: [
          { label: "Institucional", value: "institucional" },
          { label: "Legal / cumplimiento", value: "legal" },
          { label: "Portada", value: "portada" },
        ],
        admin: {
          position: "sidebar",
          description:
            "«Legal / cumplimiento» para tratamiento de datos, términos y similares: tienen que estar siempre en el sitio, así que no se borran.",
        },
      }),
      /*
       * CÓMO SE CONSTRUYE LA PÁGINA (tanda 27, tarea 4, punto 1). «Bloques» es lo de siempre (y el
       * valor de todas las páginas que ya existen); «Código», HTML y CSS propios. «Editor visual»
       * (Puck) ya está en el esquema para no necesitar otra migración, pero no se ofrece todavía.
       */
      /*
       * CABECERA Y PIE DEL SITIO (tanda 28, tarea 2): una landing en modo Código o en modo Bloques
       * puede ocultarlos. Sin cabecera siguen «Saltar al contenido» y el WhatsApp; sin pie, una
       * línea con © y la política de datos (`MarcoDePagina.tsx`). La portada no los tiene.
       */
      {
        name: "mostrarCabecera",
        type: "checkbox",
        label: "Mostrar la cabecera del sitio",
        defaultValue: true,
        admin: {
          position: "sidebar",
          condition: (data) => data?.slug !== "inicio",
          description:
            "Desmarcada, la página se ve sin la cabecera (logo y menú), por ejemplo en una landing de campaña. Siguen «Saltar al contenido» y el botón de WhatsApp.",
        },
      },
      {
        name: "mostrarPie",
        type: "checkbox",
        label: "Mostrar el pie del sitio",
        defaultValue: true,
        admin: {
          position: "sidebar",
          condition: (data) => data?.slug !== "inicio",
          description:
            "Desmarcada, en lugar del pie queda una línea con © y el enlace a la política de tratamiento de datos.",
        },
      },
      {
        name: "construccion",
        type: "select",
        label: "Cómo se construye esta página",
        defaultValue: "bloques",
        options: [
          { label: "Bloques (el editor de siempre)", value: "bloques" },
          { label: "Código (HTML y CSS)", value: "codigo" },
          { label: "Editor visual", value: "visual" },
        ],
        filterOptions: ({ options }) =>
          options.filter((o) => (typeof o === "string" ? o : o.value) !== "visual"),
        access: { create: campoCodigo, update: campoCodigo },
        admin: {
          condition: (data) => data?.slug !== "inicio",
          description:
            "«Código» sirve para páginas que no encajan en los bloques, como las de una campaña. Solo lo cambian un administrador o quien tenga el permiso «Puede usar código».",
        },
      },
      {
        name: "codigo",
        type: "group",
        label: "Código de la página",
        admin: { condition: (data) => enModoCodigo(data) && data?.slug !== "inicio" },
        fields: [
          {
            name: "mostrarTitulo",
            type: "checkbox",
            label: "Mostrar el título (h1) de la plantilla",
            defaultValue: true,
            access: { create: campoCodigo, update: campoCodigo },
            admin: {
              description:
                "Desmarcado, el título sigue en la página para Google y los lectores de pantalla, pero no se ve: tu HTML pone la portada. En el HTML no se puede usar h1 (solo h2 a h6).",
            },
          },
          ...camposDeCodigo(),
          {
            name: "comprobacion",
            type: "ui",
            admin: { components: { Field: "/components/admin/codigo/ComprobarDesborde" } },
          },
        ],
      },
      {
        name: "entradilla",
        type: "textarea",
        label: "Entradilla",
        admin: { description: "Párrafo introductorio bajo el título." },
      },
      /*
       * FOTO DE LA CABECERA de la página de garantías (dirección, 2026-10-23): Juan Pablo cambia el
       * fondo del encabezado él mismo. Con foto, el velo de las páginas índice para que el título
       * se lea; sin ella, la tarjeta oscura de siempre. Solo se ve en esa página: es la única
       * plantilla que la pinta (`PaginaPolitica`).
       */
      {
        name: "fotoCabecera",
        type: "upload",
        relationTo: "media",
        label: "Foto de fondo del encabezado",
        admin: {
          condition: (data) => data?.slug === SLUG_POLITICA_GARANTIA,
          description:
            "Opcional. Foto a todo el ancho detrás del título, con un velo oscuro para que se lea. Sin ella, el encabezado queda en un tono oscuro.",
        },
      },
      {
        name: "contenido",
        type: "richText",
        label: "Contenido",
        admin: {
          condition: (data) => !enModoCodigo(data),
          components: { Description: AVISO_BLOQUES() },
        },
      },
      /*
       * Secciones con ancla. Las anclas (#taller, #GARANTIA…) NO son páginas:
       * son partes de ESTA página. Modelarlas como un array evita crear rutas de
       * más y permite que el editor añada o reordene secciones sin tocar código.
       */
      {
        name: "secciones",
        type: "array",
        label: "Secciones con ancla",
        labels: { singular: "Sección", plural: "Secciones" },
        admin: {
          condition: (data) => !enModoCodigo(data),
          components: {
            Description: AVISO_BLOQUES(
              "Bloques enlazables dentro de la página, p. ej. /servicio-tecnico/#taller. No generan URLs nuevas.",
            ),
          },
        },
        fields: [
          {
            name: "titulo",
            type: "text",
            required: true,
            label: "Título de la sección",
          },
          {
            name: "ancla",
            type: "text",
            required: true,
            label: "Ancla",
            admin: {
              description:
                "Identificador del enlace, sin '#'. Debe copiarse EXACTO del sitio actual (distingue mayúsculas): 'taller', 'GARANTIA', 'Devoluciones'.",
            },
          },
          {
            name: "contenido",
            type: "richText",
            label: "Contenido de la sección",
          },
        ],
      },
      /*
       * BLOQUES DE PÁGINA (decisión de dirección, 2026-10-02): si una página los
       * tiene, se compone SOLO con ellos (más migas y JSON-LD); su «Contenido» y
       * sus «Secciones con ancla» no se pintan, y el panel lo avisa en esos dos
       * campos. Sin bloques, la página se pinta como siempre. No en la portada,
       * que tiene sus propias secciones. Ver docs/diseno/decisiones-nosotros.md.
       */
      {
        /*
         * DISEÑO (2026-10-19): cómo se pintan los bloques. «Bloques» los pone uno
         * tras otro, como siempre; «Servicio técnico» los compone con su plantilla
         * propia (`PlantillaServicioTecnico`), que toma cada bloque por su ancla
         * (taller, alistamiento, posventa, siniestros y contacto).
         */
        name: "diseno",
        type: "select",
        label: "Diseño",
        defaultValue: "bloques",
        options: [
          { label: "Bloques, uno tras otro", value: "bloques" },
          { label: "Servicio técnico", value: "servicioTecnico" },
        ],
        admin: {
          condition: (data) => data?.slug !== "inicio" && !enModoCodigo(data),
          description:
            "«Servicio técnico» compone los bloques con su diseño propio, por su ancla: taller, alistamiento, posventa, Siniestros y contacto.",
        },
      },
      {
        name: "bloques",
        type: "blocks",
        label: "Bloques de la página",
        labels: { singular: "Bloque", plural: "Bloques" },
        blocks: BLOQUES_PAGINA,
        filterOptions: ({ siblingData, user }) =>
          bloquesElegibles(
            (siblingData as { bloques?: unknown } | undefined)?.bloques,
            puedeUsarCodigo(user),
            puedeUsarJavascript(user),
          ),
        admin: {
          condition: (data) => data?.slug !== "inicio" && !enModoCodigo(data),
          description:
            "Opcional. Si añades bloques, la página se compone con ellos y dejan de mostrarse «Contenido» y «Secciones con ancla».",
        },
      },
      /*
       * WIDGETS INTERACTIVOS (tanda 28, tarea 2): JavaScript aislado, en modo Código y en modo
       * Bloques. La portada no los tiene.
       */
      campoWidgets(),
      /*
       * HERO DE LA PORTADA (ADR 0009, revisado el 2026-09-23): N diapositivas.
       * Solo aparece en la página con slug `inicio`; en las institucionales sería
       * un campo huérfano invitando a rellenarse.
       *
       * SIN `minRows`. El ADR proponía 1, pero la portada YA EXISTE sin hero: con
       * mínimo 1, el próximo guardado de `inicio` fallaría hasta que alguien
       * añadiera una diapositiva. Con 0 el hero simplemente no se pinta.
       */
      {
        name: "hero",
        type: "group",
        label: "Hero de la portada",
        admin: {
          condition: (data) => data?.slug === "inicio",
          description: "Carrusel del inicio. Con una sola diapositiva no se muestran las flechas.",
        },
        fields: [
          {
            name: "diapositivas",
            type: "array",
            // En las versiones (PR 8b), tabla con nombre corto: con el de siempre, sus claves
            // foráneas pasaban de 63 bytes. La tabla principal conserva su nombre.
            dbName: ({ tableName }: { tableName?: string }) =>
              tableName?.startsWith("_paginas_v")
                ? "paginas_hero_diap"
                : `${tableName}_diapositivas`,
            label: "Diapositivas",
            labels: { singular: "Diapositiva", plural: "Diapositivas" },
            fields: [
              {
                /*
                 * SOLO LA IMAGEN DE FONDO (dirección, 2026-10-15): cada pieza de
                 * texto de la diapositiva se puede quitar. MARCADAS por defecto:
                 * las diapositivas que ya existían no cambian (la migración rellena
                 * `true`). El título oculto se queda en el HTML para lectores de
                 * pantalla (lo pintado reserva su sitio, invisible, para que nada salte
                 * entre diapositivas); el texto circular y el recuadro, fuera del HTML.
                 */
                type: "row",
                fields: [
                  {
                    name: "mostrarTitulo",
                    type: "checkbox",
                    label: "Mostrar título",
                    defaultValue: true,
                    admin: {
                      width: "33%",
                      description:
                        "Desmárcalo para dejar la foto limpia. El título sigue siendo obligatorio: no se ve, pero lo leen los lectores de pantalla y nombra la diapositiva.",
                    },
                  },
                  {
                    name: "mostrarTextoCircular",
                    type: "checkbox",
                    label: "Mostrar texto circular",
                    defaultValue: true,
                    admin: {
                      width: "33%",
                      description:
                        "El texto que gira. Desmarcado, no se pinta aunque esté escrito.",
                    },
                  },
                  {
                    name: "mostrarDescripcion",
                    type: "checkbox",
                    label: "Mostrar recuadro de descripción",
                    defaultValue: true,
                    admin: {
                      width: "33%",
                      description:
                        "El recuadro de vidrio con el párrafo y el «+». Desmarcado, no se pinta ninguno de los dos.",
                    },
                  },
                ],
              },
              {
                name: "titulo",
                type: "textarea",
                required: true,
                label: "Título",
                admin: {
                  rows: 2,
                  description:
                    "Ej. «Potencia Hitachi LANDCROS». Se pinta en mayúsculas por diseño. Un salto de línea parte el título en varias líneas. Obligatorio aunque esté oculto: lo usan los lectores de pantalla.",
                },
              },
              {
                /*
                 * TÍTULO PARTIDO EN ESCRITORIO (hero de sliders de Andrés, 2026-10-14):
                 * en la diapositiva de CASE, a ≥ 1025 px el título va en dos piezas,
                 * una arriba y otra abajo, sobre la máquina. Por debajo, el «Título».
                 * Lo que lee un lector de pantalla es siempre el «Título».
                 */
                type: "row",
                admin: {
                  condition: (_: unknown, hermanos: { mostrarTitulo?: boolean }) =>
                    hermanos?.mostrarTitulo !== false,
                },
                fields: [
                  {
                    name: "tituloArriba",
                    type: "text",
                    label: "Escritorio: parte de arriba",
                    admin: {
                      width: "50%",
                      description: "Opcional. Solo a 1025 px o más, encima de la máquina.",
                    },
                  },
                  {
                    name: "tituloAbajo",
                    type: "text",
                    label: "Escritorio: parte de abajo",
                    admin: {
                      width: "50%",
                      description: "Opcional. Solo a 1025 px o más, abajo, sobre la máquina.",
                    },
                  },
                ],
              },
              // Fuente, tamaños, color, posición… del título (2026-10-17). Todo opcional.
              tipografiaTituloField,
              {
                name: "parrafo",
                type: "textarea",
                label: "Párrafo",
                admin: {
                  condition: (_: unknown, hermanos: { mostrarDescripcion?: boolean }) =>
                    hermanos?.mostrarDescripcion !== false,
                  description: "El texto del recuadro de vidrio. No se muestra en móvil.",
                },
              },
              {
                name: "imagenFondo",
                type: "upload",
                relationTo: "media",
                required: true,
                label: "Imagen de fondo",
              },
              // Aviso en vivo si hay fondo y falta el recorte para móvil (2026-10-14).
              avisoField("avisoRecorteMovil", "AvisoRecorteMovil"),
              {
                /*
                 * RECORTE VERTICAL PARA MÓVIL (CLAUDE.md §10.36): por debajo de
                 * 768 px el fondo ocupa todo el alto del hero y el navegador pedía
                 * la foto de escritorio a 1920 px. Con un recorte vertical pide
                 * ~750 px. Opcional: sin él se usa la de escritorio, como antes.
                 */
                name: "imagenFondoMovil",
                type: "upload",
                relationTo: "media",
                label: "Imagen de fondo para móvil (vertical)",
                admin: {
                  description:
                    "Opcional. Recorte vertical (p. ej. 1080 × 1620) que se usa por debajo de 768 px. Si se deja vacío, se usa la de escritorio con su punto focal.",
                },
              },
              {
                name: "imagenFrontal",
                type: "upload",
                relationTo: "media",
                label: "Máquina recortada (PNG transparente)",
                admin: { description: "Opcional: va delante del título." },
              },
              {
                type: "row",
                fields: [
                  {
                    name: "posicionMaquina",
                    type: "select",
                    label: "Posición de la máquina",
                    defaultValue: "debajo",
                    options: [
                      { label: "Debajo del título", value: "debajo" },
                      { label: "Sobre el título (lo cruza, en escritorio)", value: "sobre" },
                    ],
                    admin: {
                      width: "50%",
                      description:
                        "«Sobre» cruza el título a 1025 px o más; en tablet y móvil va debajo. El título sigue en el texto de la página.",
                    },
                  },
                  {
                    name: "textoCircular",
                    type: "text",
                    label: "Texto circular",
                    maxLength: 60,
                    admin: {
                      condition: (_: unknown, hermanos: { mostrarTextoCircular?: boolean }) =>
                        hermanos?.mostrarTextoCircular !== false,
                      width: "50%",
                      description:
                        "Opcional. Gira despacio (quieto con «reducir movimiento» o al pausar). Decorativo: los lectores de pantalla no lo leen.",
                    },
                  },
                ],
              },
              {
                type: "row",
                admin: {
                  condition: (_: unknown, hermanos: { mostrarDescripcion?: boolean }) =>
                    hermanos?.mostrarDescripcion !== false,
                },
                fields: [
                  {
                    name: "enlace",
                    type: "text",
                    label: "Enlace del «+»",
                    validate: validarEnlace,
                    admin: { width: "50%", description: "Ruta del sitio (/…) o https://" },
                  },
                  {
                    name: "enlaceNombre",
                    type: "text",
                    label: "Nombre accesible del enlace",
                    validate: (
                      valor: unknown,
                      { siblingData }: { siblingData: { enlace?: string } },
                    ) =>
                      siblingData?.enlace && !valor
                        ? "El «+» no tiene texto visible: di adónde lleva (p. ej. «Ver maquinaria Hitachi LANDCROS»)."
                        : true,
                    admin: { width: "50%" },
                  },
                ],
              },
            ],
          },
        ],
      },
      /*
       * BARRA DE SECCIONES (diseño del cliente, 2026-11-03; `NavSecciones`): el panel blanco sobre
       * el borde de abajo del hero, con un enlace a cada sección principal de la portada. Vacía,
       * los tres botones de siempre (`botonesNav`). El destino es una lista cerrada con las anclas
       * que existen en la portada, para que ningún botón lleve a un ancla rota.
       */
      {
        name: "barraSecciones",
        type: "group",
        label: "Barra de secciones (bajo el hero)",
        admin: {
          condition: (data) => data?.slug === "inicio",
          description:
            "Los botones del panel blanco que monta sobre el borde de abajo del hero. Sin ninguno, salen los tres de siempre: «Maquinaria pesada nueva», «Maquinaria pesada usada» y «Repuestos para maquinaria pesada».",
        },
        fields: [
          {
            name: "botones",
            type: "array",
            // Nombre corto solo en las versiones (PR 8b), como `hero.diapositivas`.
            dbName: ({ tableName }: { tableName?: string }) =>
              tableName?.startsWith("_paginas_v")
                ? "paginas_barra_botones"
                : `${tableName}_botones`,
            label: "Botones",
            labels: { singular: "Botón", plural: "Botones" },
            maxRows: 3,
            admin: { initCollapsed: true },
            fields: [
              {
                name: "texto",
                type: "text",
                label: "Texto",
                required: true,
                admin: { width: "50%" },
              },
              {
                name: "ancla",
                type: "select",
                label: "Lleva a la sección",
                required: true,
                options: [
                  { label: "Maquinaria pesada nueva", value: "nueva" },
                  { label: "Maquinaria pesada usada", value: "maquinaria-usada" },
                  { label: "Venta de repuestos", value: "repuestos" },
                ],
                admin: { width: "50%" },
              },
              imagenKit(
                "imagen",
                "Máquina del botón (PNG o WebP transparente)",
                "Decorativa: la máquina recortada encima del texto. Vacía, la máquina de la sección a la que lleva.",
              ),
            ],
          },
        ],
      },
      /*
       * SECCIÓN 2 DE LA PORTADA: textos. Las tarjetas salen de
       * `marcas-maquinaria` (las que tienen posición en la portada y foto).
       */
      {
        name: "seccionNueva",
        type: "group",
        label: "Sección «Maquinaria pesada nueva» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          texto("antetitulo", "Antetítulo", "Venta de maquinaria"),
          texto("titulo", "Título", "Maquinaria pesada nueva"),
          texto("botonTexto", "Texto del botón", "Ver todo"),
          enlace(
            "botonEnlace",
            "Enlace del botón",
            "/maquinaria-pesada/maquinaria-pesada-nueva/marcas/",
          ),
          // Diseño del cliente (2026-10-27): la máquina y la foto de obra, decorativas y opcionales.
          imagenKit(
            "maquina",
            "Máquina de la sección (PNG o WebP transparente)",
            "La retroexcavadora de perfil que va junto a las tarjetas (en el kit del cliente, la Case Utility Plus). Decorativa. Vacía, la sección sale sin máquina.",
          ),
          imagenKit(
            "fondo",
            "Foto de obra del fondo",
            "Foto horizontal grande (1920 px o más), con el lado izquierdo ya fundido en blanco: título y tarjetas van encima. Decorativa. Vacía, fondo blanco.",
          ),
          imagenKit(
            "fondoTarjetas",
            "Paisaje de las tarjetas de marca",
            "Foto horizontal de montañas y terreno (2000 px o más) que va al pie de cada tarjeta, bajo la máquina, fundida con el color de la marca. Decorativa. Vacía, las tarjetas van solo con su color.",
          ),
        ],
      },
      /*
       * SECCIÓN 3 DE LA PORTADA (fase D): la máquina recortada que asoma sobre la
       * sección 2. Es decorativa (`alt` vacío al pintarla) y OPCIONAL: sin ella la
       * columna se pinta igual, solo sin imagen. En Payload y no en el repositorio
       * porque la foto de ux-9 es de banco y su licencia está pendiente (L3).
       */
      {
        name: "seccionUsada",
        type: "group",
        label: "Sección «Maquinaria pesada usada» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          {
            name: "imagen",
            type: "upload",
            relationTo: "media",
            label: "Máquina de la cabecera (PNG o WebP transparente)",
            admin: {
              description:
                "Decorativa: la máquina sobre el piso, con su reflejo (la misma imagen volteada). Opcional.",
            },
          },
          texto("antetitulo", "Antetítulo", "Venta de maquinaria"),
          texto("titulo", "Título", "Maquinaria pesada usada"),
          parrafo(
            "descripcion",
            "Texto de la cabecera",
            "Encuentra excavadoras, retrocargadoras, cargadores, minicargadores, motoniveladoras y más para construcción, infraestructura y movimiento de tierra en Colombia.",
          ),
          alineacionTextoField("descripcionAlineacion", "Alineación del texto de la cabecera"),
          anchoTextoField(
            "descripcionAncho",
            "Ancho del texto de la cabecera",
            "columna",
            AYUDA_ANCHO_USADOS,
          ),
          // Nombre corto (PR 8b): con `imagenExcavadoras`, la clave foránea de la tabla de
          // versiones pasaba de 63 bytes. `RENAME COLUMN` en la migración: el valor se conserva.
          imagenKit(
            "imgExcavadoras",
            "Imagen del filtro «Excavadora»",
            "La máquina recortada (PNG o WebP transparente) de la tarjeta de tipo. Opcional.",
          ),
          imagenKit(
            "imagenOtros",
            "Imagen del filtro «Otros»",
            "La máquina recortada (PNG o WebP transparente) de la tarjeta del filtro. Opcional.",
          ),
          imagenKit(
            "imgAditamentos", // nombre corto (PR 8b), como `imgExcavadoras`
            "Imagen del filtro de los aditamentos",
            "El aditamento recortado (PNG o WebP transparente) de la tarjeta del filtro. Opcional.",
          ),
          texto(
            "pestanaExcavadoras",
            "Filtro «Excavadora»",
            // El valor por defecto sigue en plural: cambiarlo cambia el DEFAULT de la columna y pide
            // migración. El texto se pone en el panel (runbook del singular, 2026-10-23).
            "Excavadoras",
            "Tarjeta de tipo de la sección; lleva a la categoría «Excavadora» de usados. Vacío: «Excavadora».",
          ),
          texto(
            "pestanaOtros",
            "Filtro «Otros»",
            "Otros",
            "Tarjeta de tipo de la sección; lleva a la página «Otros» de usados. Vacío: «Otros».",
          ),
          texto(
            "pestanaAditamentos",
            "Filtro de los aditamentos",
            "Aditamentos",
            "Tarjeta de tipo de la sección; lleva a la categoría «Aditamentos» de usados. Vacío: «Aditamentos».",
          ),
          ocultoSinUso(
            texto(
              "verProductoTexto",
              "Texto del botón de cada equipo (ya no se usa)",
              "Ver más",
              "Sin efecto desde el 2026-10-20: cada equipo lleva «Ver producto» y «Cotizar».",
            ),
          ),
          ocultoSinUso(
            texto(
              "marcasTitulo",
              "Subtítulo de la cabecera (ya no se usa)",
              "Marcas que Respaldan Nuestro Trabajo",
              "Sin efecto desde el 2026-10-26 (diseño del cliente): la cabecera lleva el «Texto de la cabecera».",
            ),
          ),
          {
            name: "marcasTexto",
            type: "textarea",
            label: "Frase de la cabecera",
            defaultValue:
              "Trabajamos con fabricantes líderes a nivel internacional para ofrecerle calidad, rendimiento y respaldo",
            admin: {
              description:
                "Bajo el título, antes del «Texto de la cabecera». Respeta los saltos de línea. Vacía, no se pinta.",
            },
          },
          alineacionTextoField("marcasTextoAlineacion", "Alineación de la frase de la cabecera"),
          anchoTextoField(
            "marcasTextoAncho",
            "Ancho de la frase de la cabecera",
            "estrecho",
            AYUDA_ANCHO_USADOS,
          ),
          texto(
            "botonTexto",
            "Texto del botón de la cabecera",
            "Ver todo",
            "El botón lleva a la página de maquinaria usada.",
          ),
        ],
      },
      /*
       * SECCIÓN 4 DE LA PORTADA (fase E): carrusel de logos. Lista PROPIA y no
       * `marcas` ni `marcas-maquinaria`: ux-9 mezcla fabricantes de las dos y
       * uno que no está en ninguna (Donaldson), y meterlos en `marcas` crearía
       * URLs de repuestos. Sin logos, la sección no se pinta.
       */
      {
        name: "seccionLogos",
        type: "group",
        label: "Sección «Logos de marcas» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          texto("titulo", "Título", "Marcas que mueven"),
          texto("tituloResaltado", "Final del título, en rojo", "tu operación"),
          imagenKit(
            "maquina",
            "Máquina (PNG o WebP transparente)",
            "Decorativa: la máquina sobre el piso, por delante de la banda de logos. Opcional.",
          ),
          imagenKit(
            "maquinaReflejo",
            "Reflejo de la máquina",
            "La imagen del reflejo, del kit del cliente (más alta que la máquina). Opcional.",
          ),
          {
            name: "logos",
            type: "array",
            label: "Logos",
            labels: { singular: "Logo", plural: "Logos" },
            admin: {
              description:
                "En este orden en el carrusel. PNG transparente, con el logo centrado en su lienzo. Si el nombre es el de una marca de repuestos, la portada usa el logo de esa marca (uno solo en todo el sitio).",
            },
            fields: [
              {
                name: "logo",
                type: "upload",
                relationTo: "media",
                required: true,
                label: "Logo",
              },
              {
                name: "nombre",
                type: "text",
                required: true,
                label: "Nombre de la marca",
                admin: { description: "Es el texto alternativo del logo." },
              },
            ],
          },
        ],
      },
      /*
       * SECCIÓN 5 DE LA PORTADA: textos. Las tarjetas salen de
       * `categorias-tecnicas` (las que tienen posición en la portada).
       */
      {
        name: "seccionRepuestos",
        type: "group",
        label: "Sección «Venta de repuestos» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          texto("antetitulo", "Antetítulo", "Venta de repuestos"),
          texto("titulo", "Título", "Encuentra Maquinaria y Repuestos Rápido y Fácil"),
          texto(
            "tituloResaltado",
            "Palabra del título en rojo",
            "Repuestos",
            "Se pinta en rojo donde aparezca en el título (la primera vez). Vacía, o si el título no la lleva, todo el título va en negro.",
          ),
          alineacionTituloField("tituloAlineacion", "Alineación del título"),
          texto(
            "botonTexto",
            "Texto del botón bajo el título",
            "Ver todos los repuestos",
            "Botón rojo entre el título y el texto, con la alineación del título. Vacío, no se pinta.",
          ),
          enlace(
            "botonEnlace",
            "Enlace del botón bajo el título",
            "/repuestos-maquinaria-pesada-colombia/",
          ),
          {
            // Campo nuevo (2026-10-26): los «ya no se usa» de esta sección son de una línea y con un
            // valor por defecto que saldría en la web, así que no sirven para un párrafo.
            name: "descripcion",
            type: "textarea",
            label: "Texto bajo el título",
            admin: {
              description:
                "Bajo el título. Cada línea es un párrafo (el diseño lleva dos: qué repuestos y para qué marcas). Vacío, no se pinta.",
            },
          },
          {
            ...alineacionTextoField("descripcionAlineacion", "Alineación del texto bajo el título"),
            // En la tabla de versiones (`_paginas_v_version_…`) el nombre del enum pasaría de 63
            // caracteres: se acorta solo ahí; el de la tabla principal es el de siempre.
            enumName: ({ tableName }: { tableName: string }) =>
              tableName.startsWith("_paginas_v")
                ? "enum__paginas_v_version_secc_rep_desc_alineacion"
                : `enum_${tableName}_descripcion_alineacion`,
          } as Field,
          anchoTextoField("descripcionAncho", "Ancho del texto bajo el título", "ancho"),
          ocultoSinUso({
            ...tamanoMaquinaField(),
            label: "Tamaño de la máquina (%) (ya no se usa)",
            admin: {
              description:
                "Sin efecto desde el 2026-11-03 (diseño v3 del cliente): la sección ya no lleva máquina.",
            },
          } as Field),
          ocultoSinUso(
            texto(
              "whatsappTexto",
              "Texto del botón de WhatsApp (ya no se usa)",
              "Encuentra la referencia que tu máquina necesita",
              "Sin efecto desde el 2026-11-03: la sección no lleva botón de WhatsApp (decisión de Juan Pablo). El texto va en «Texto bajo el título».",
            ),
          ),
          ocultoSinUso(
            texto(
              "whatsappMensaje",
              "Mensaje ya escrito en WhatsApp (ya no se usa)",
              "Hola, busco la referencia de un repuesto para mi máquina.",
              "Sin efecto desde el 2026-11-03: la sección no lleva botón de WhatsApp.",
            ),
          ),
          ocultoSinUso(
            texto(
              "verMasTexto",
              "Texto del botón de cada tarjeta (ya no se usa)",
              "Ver más",
              "Sin efecto desde el 2026-11-03 (diseño v3 del cliente): el botón de cada tarjeta es una flecha redonda, sin texto.",
            ),
          ),
          // NO está sin uso: es la máquina de reserva del tercer botón de la barra de secciones cuando
          // ese botón no tiene imagen propia (`app/(site)/page.tsx`, `botonesNav`). No se oculta.
          imagenKit(
            "maquina",
            "Máquina de reserva de la barra de secciones",
            "Ya no se pinta en esta sección (diseño v3 del cliente). Solo la usa el botón «Repuestos» de la barra de secciones de la portada cuando ese botón no tiene imagen propia.",
          ),
          ocultoSinUso(
            imagenKit(
              "reflejo", // antes `maquinaReflejo` (nombre corto, PR 8b)
              "Reflejo de la máquina (ya no se usa)",
              "Sin efecto desde el 2026-11-03 (diseño v3 del cliente): la sección ya no lleva máquina.",
            ),
          ),
        ],
      },
      /*
       * «Marcas de repuestos» (2026-11-03, diseño del cliente): justo debajo de «Venta de repuestos»,
       * la sección de marcas en espejo. Los LOGOS no se eligen aquí: salen de las marcas de repuestos
       * (el «Logo» de cada una, uno solo en todo el sitio) y cada uno enlaza a su página de marca.
       */
      {
        name: "seccionMarcasRepuestos",
        type: "group",
        label: "Sección «Marcas de repuestos» de la portada",
        admin: {
          condition: (data) => data?.slug === "inicio",
          description:
            "Los logos son los de las marcas de repuestos (se cambian en cada marca) y cada uno lleva a la página de su marca.",
        },
        fields: [
          texto("antetitulo", "Antetítulo", "Repuestos"),
          texto("titulo", "Título", "Repuestos para"),
          texto("tituloResaltado", "Final del título, en rojo", "las marcas que trabajas"),
          /*
           * Qué logos salen y en qué orden (2026-11-05, dirección; logos libres desde el
           * 2026-11-08): filas de marca de repuestos o de LOGO LIBRE en la misma lista. Vacía, todas
           * las marcas por orden alfabético, como hasta ahora. La decisión, en
           * `src/lib/portada/marcasBanda.ts`.
           */
          {
            name: "marcasBanda",
            type: "blocks",
            label: "Marcas de la banda",
            labels: { singular: "Logo de la banda", plural: "Logos de la banda" },
            blocks: [BLOQUE_BANDA_MARCA, BLOQUE_BANDA_LOGO],
            validate: (valor: unknown) =>
              validarMarcasSinRepetir(Array.isArray(valor) ? (valor as FilaBanda[]) : null),
            admin: {
              initCollapsed: false,
              description:
                "Qué logos salen en la banda y en qué orden: de izquierda a derecha, el de esta lista (arrastra las filas para cambiarlo). Con «Añadir» eliges una «Marca de repuestos» (su logo y su página) o un «Logo libre» (un fabricante que no es marca de repuestos, como Donaldson: su logo, su nombre y un enlace si quieres). Si la dejas vacía, salen todas las marcas de repuestos por orden alfabético.",
            },
          },
          // Antes `maquina` (nombre corto, PR 8b: la clave foránea de las versiones pasaba de 63).
          imagenKit(
            "foto",
            "Máquina (PNG o WebP transparente)",
            "Decorativa: la máquina a la izquierda, por delante de la banda de logos (hoy, la Yanmar ViO80). Opcional.",
          ),
          tamanoMaquinaField(100),
        ],
      },
      /*
       * SECCIÓN 7 DE LA PORTADA (fase F): «Nuestra Compañía». El vídeo de fondo
       * y el de YouTube del botón de reproducir. Los dos opcionales: sin vídeo,
       * la tarjeta se pinta en oscuro con su texto; sin YouTube, sin botón.
       */
      {
        name: "seccionCompania",
        type: "group",
        label: "Sección «Nuestra Compañía» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          {
            name: "video",
            type: "upload",
            relationTo: "videos",
            label: "Vídeo de fondo",
            admin: { description: "En bucle y sin sonido. MP4 H.264 de 8 bits, máximo 4 MB." },
          },
          {
            name: "imagen",
            type: "upload",
            relationTo: "media",
            label: "Imagen de fondo (si no hay vídeo)",
            admin: {
              description:
                "Se ve solo cuando no hay vídeo. Una foto horizontal; se recorta para llenar la tarjeta.",
            },
          },
          {
            name: "youtube",
            type: "text",
            label: "Vídeo de YouTube del botón «reproducir»",
            validate: validarYouTube,
            admin: {
              description:
                "Opcional. Se abre en una ventana, desde youtube-nocookie.com, solo al pulsar.",
            },
          },
          texto("titulo", "Título", "Nuestra Compañía"),
          parrafo(
            "texto",
            "Texto",
            "En Partequipos somos expertos en repuestos y maquinaria pesada, con asesores en todo el país que marcan la diferencia en Colombia",
          ),
          texto("marquesina", "Texto en movimiento", "MAQUINARIA PESADA EN COLOMBIA"),
          enlace("marquesinaEnlace", "Enlace del texto en movimiento", "/nosotros/"),
        ],
      },
      /* SECCIÓN 8 DE LA PORTADA: la llamada a la acción sobre la tarjeta de la 7. */
      {
        name: "seccionCatalogo",
        type: "group",
        label: "Sección «Catálogo» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          texto("titulo", "Título", "Encuentra la maquinaria que tu operación necesita"),
          texto("catalogoTexto", "Texto del botón de catálogo", "Catálogo"),
          enlace("catalogoEnlace", "Enlace del botón de catálogo", "/maquinaria-pesada/"),
          texto(
            "whatsappTexto",
            "Texto del botón de WhatsApp",
            "WhatsApp",
            "El número sale de la configuración de la empresa.",
          ),
        ],
      },
      /* SECCIÓN 9 DE LA PORTADA: las sedes salen de la colección `sedes`. */
      {
        name: "seccionSedes",
        type: "group",
        label: "Sección «Sedes» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          texto(
            "titulo",
            "Título (solo para lectores de pantalla)",
            "Nuestras sedes",
            "ux-9 no pinta título en esta sección; este lo leen los lectores de pantalla.",
          ),
        ],
      },
      /* SECCIÓN 10 DE LA PORTADA: los testimonios salen de la colección `testimonios`. */
      {
        name: "seccionTestimonios",
        type: "group",
        label: "Sección «Testimonios» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          texto("titulo", "Título", "La confianza de nuestros clientes habla por nosotros"),
          texto("verVideoTexto", "Texto del botón de vídeo", "Ver Video"),
        ],
      },
      /*
       * SECCIÓN 11 DE LA PORTADA (fase H): la máquina decorativa junto a las
       * preguntas frecuentes. Opcional y decorativa (`alt` vacío); sin ella la
       * sección se pinta igual. En Payload y no en el repositorio porque la foto
       * de ux-9 tiene la licencia pendiente (L3).
       */
      {
        name: "seccionFaq",
        type: "group",
        label: "Sección «Preguntas frecuentes» de la portada",
        admin: { condition: (data) => data?.slug === "inicio" },
        fields: [
          {
            name: "imagen",
            type: "upload",
            relationTo: "media",
            label: "Imagen de la tarjeta",
            admin: {
              description:
                "La foto de fondo de la tarjeta de la izquierda, con el título, el texto y el botón encima (un velo oscuro asegura que se lean). Una foto, no un recorte; se ajusta a la tarjeta con su punto focal. Sin foto, la tarjeta va en oscuro.",
            },
          },
          texto("titulo", "Título", "Preguntas frecuentes"),
          parrafo(
            "intro",
            "Introducción",
            "Resuelve tus dudas sobre nuestros equipos, repuestos y servicios. En Partequipos estamos para ayudarte a encontrar las mejores soluciones para mantener tu maquinaria trabajando.",
          ),
          texto("botonTexto", "Texto del botón", "Solicita asesoría"),
          enlace("botonEnlace", "Enlace del botón", "/contactanos/"),
        ],
      },
      seoField(),
    ],
    { fotos: { fotoCabecera: "cabecera" }, avanzado: ["diseno"] },
  ),
};
