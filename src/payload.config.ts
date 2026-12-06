import path from "path";
import { fileURLToPath } from "url";

import { postgresAdapter } from "@payloadcms/db-postgres";
import { BlocksFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { endurecerSubidaDirecta } from "./lib/blob/rutaSubidaDirecta";
/*
 * @payloadcms/translations NO está en package.json a propósito. Payload 3.88.0
 * la declara como dependencia exacta en su misma versión, así que su presencia
 * está garantizada. Añadirla a mano obligaría a tocar el lock desde Windows, que
 * es exactamente el riesgo de CLAUDE.md §10.5.
 */
import { es } from "@payloadcms/translations/languages/es";
import {
  buildConfig,
  type CollectionConfig,
  type CollectionSlug,
  type GlobalConfig,
} from "payload";
import sharp from "sharp";

import { conUltimoEditor } from "./lib/fields/ultimoEditor";
import { conRegistro, conRegistroGlobal } from "./lib/registro/ganchos";
import { RegistroActividad } from "./collections/RegistroActividad";
import { pushPermitido } from "./lib/db/pushEsquema";
import { fusionarTraducciones, traduccionesEnOracion } from "./lib/panel/oracion";
import { seoConfig } from "./lib/seo/config";
import { RUTAS_EN_EL_SITIO, verEnElSitio } from "./lib/panel/verEnElSitio";
import { fijarZonaDelPanel } from "./lib/panel/zonaHoraria";

import { Articulo } from "./collections/Articulo";
import { Cabecera } from "./globals/Cabecera";
import { Pie } from "./globals/Pie";
import { Seo } from "./globals/Seo";
import { CategoriaBlog } from "./collections/CategoriaBlog";
import { CategoriaLubricante } from "./collections/CategoriaLubricante";
import { CategoriaMaquinaria } from "./collections/CategoriaMaquinaria";
import { CategoriaTecnica } from "./collections/CategoriaTecnica";
import { CategoriaUsada } from "./collections/CategoriaUsada";
import { MarcaUsada } from "./collections/MarcaUsada";
import { EquipoNuevo } from "./collections/EquipoNuevo";
import { EquipoUsado } from "./collections/EquipoUsado";
import { Marca } from "./collections/Marca";
import { MarcaLubricante } from "./collections/MarcaLubricante";
import { MarcaMaquinaria } from "./collections/MarcaMaquinaria";
import { Media } from "./collections/Media";
import { ModeloRepuesto } from "./collections/ModeloRepuesto";
import { PaginaInstitucional } from "./collections/PaginaInstitucional";
import { PreguntaFrecuente } from "./collections/PreguntaFrecuente";
import { Redirects } from "./collections/Redirects";
import { BusquedaSinResultado } from "./collections/BusquedaSinResultado";
import { Sede } from "./collections/Sede";
import { Solicitud } from "./collections/Solicitud";
import { Testimonio } from "./collections/Testimonio";
import { TipoEquipo } from "./collections/TipoEquipo";
import { TipoMaquinaria } from "./collections/TipoMaquinaria";
import { Users } from "./collections/Users";
import { Video } from "./collections/Video";
import { Animacion } from "./collections/Animacion";
import { AtributoFicha } from "./collections/AtributoFicha";
import { Fuente } from "./collections/Fuente";
import { Documento } from "./collections/Documento";
import { FichaProducto } from "./globals/FichaProducto";
import { PaginasIndice } from "./globals/PaginasIndice";
import { RepuestosMarca } from "./globals/RepuestosMarca";
import { Buscador } from "./globals/Buscador";
import { AparienciaPanel } from "./globals/AparienciaPanel";
import { Soporte } from "./globals/Soporte";
import { VacantesBuk } from "./globals/VacantesBuk";
import { CorreoFormularios } from "./globals/CorreoFormularios";
import { adaptadorCorreo } from "./lib/correo/adaptador";
import { BLOQUES_DE_TEXTO } from "./lib/panel/archivos/consultaUsos";
import {
  conIntegridadDeArchivos,
  conLimpiezaDeFormularios,
  conLimpiezaDeFormulariosGlobal,
} from "./lib/panel/archivos/limpiarReferencias";
import { LIMITE_AVISOS } from "./lib/panel/avisosApilados";
import { conListados } from "./lib/panel/listados";
import { colaSoloPersonal, ejecutarColaSoloCron } from "./lib/publicacionProgramada";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// La hora del panel, también la que formatea el servidor, es la de Colombia (ver el módulo).
fijarZonaDelPanel();

/*
 * Adaptador de correo (SMTP con nodemailer), SIEMPRE montado desde el 2026-10-27: decide en cada
 * envío entre el SMTP del panel («Correo y formularios», si está completo) y el de las variables
 * de Vercel (`src/lib/correo/adaptador.ts`). Sin ninguno, no envía y lo registra sin el contenido
 * (antes, sin adaptador, Payload escribía el correo entero en la consola). Nunca crea la cuenta
 * de prueba de ethereal.email: el adaptador oficial solo se llama con opciones completas.
 *
 * DEGRADACIÓN: el aviso nunca cuesta un lead. Si el correo falla, la solicitud
 * ya está guardada y el gancho solo lo registra (`notificarSolicitud.ts`).
 */
const email = adaptadorCorreo;

/*
 * «Ver en el sitio»: en las colecciones con página pública, el formulario
 * enseña un enlace a esa página que abre en una pestaña nueva
 * (`admin.preview` de Payload). Ver `src/lib/panel/verEnElSitio.ts`.
 */
function conVerEnElSitio(colecciones: CollectionConfig[]): CollectionConfig[] {
  return colecciones.map((c) =>
    c.slug in RUTAS_EN_EL_SITIO
      ? {
          ...c,
          admin: {
            ...c.admin,
            preview: verEnElSitio(c.slug as CollectionSlug),
            components: {
              ...c.admin?.components,
              edit: {
                ...c.admin?.components?.edit,
                PreviewButton: "/components/admin/VerEnElSitio",
              },
            },
          },
        }
      : c,
  );
}

/*
 * Sin la pestaña «API» en los formularios del panel: enseñaba al editor el
 * JSON en bruto del documento, sin nada que hacer con él. La API REST sigue
 * igual; solo se quita la pestaña (`admin.hideAPIURL` de Payload).
 */
function sinPestanaApi<T extends CollectionConfig | GlobalConfig>(configs: T[]): T[] {
  return configs.map((c) => ({ ...c, admin: { ...c.admin, hideAPIURL: true } }));
}

export default buildConfig({
  admin: {
    user: Users.slug,
    /*
     * Fechas del panel como «15 sep 2026, 23:56». El formato por defecto de
     * Payload («MMMM do yyyy, h:mm a») salía «septiembre 15° 2026, 11:56 PM»
     * con la traducción al español: ordinal raro y reloj de 12 horas.
     */
    dateFormat: "d MMM yyyy, HH:mm",
    /*
     * Avisos emergentes (tanda 30, T2): los pinta la pila propia `avisos/PilaAvisos`, que lee de
     * aquí el límite (5 a la vez; el resto espera en cola). La vista de Sonner de Payload queda
     * oculta; `duration` larga para que ESA vista no cierre los avisos que esperan (la duración
     * real la lleva la pila: `src/lib/panel/avisosApilados.ts`). `expand`, por si la vista de
     * Payload vuelve a verse: así al menos no se superponen.
     */
    toast: { limit: LIMITE_AVISOS, expand: true },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    /*
     * Identidad del cliente en el panel. Verificado contra la documentación
     * vigente de Payload 3 (`admin/metadata` y `custom-components/root-components`):
     * `meta` acepta title, description, titleSuffix, icons y openGraph, y las
     * gráficas se sustituyen por RUTA DE FICHERO, no por import — el panel las
     * resuelve por su cuenta a través del import map.
     */
    /*
     * Avatar de la cuenta (tanda 22, 2026-11-23): el icono de Payload. Por
     * defecto Payload pide la foto a Gravatar con el hash del correo de quien
     * edita: un dato personal enviado a un tercero en cada pantalla, y una
     * imagen de otro dominio que la política de contenido no admite.
     */
    avatar: "default",
    meta: {
      title: "Panel",
      titleSuffix: "· Partequipos",
      description: "Gestión de contenido de partequipos.com",
      /*
       * Al compartir el enlace del panel (tanda 22, punto 34): sin esto Payload
       * rellena Open Graph con sus valores («Payload App», su descripción) y una
       * imagen generada cuya URL sale con `http://localhost:3000`, porque la
       * config no fija `serverURL`. Aquí van el nombre, la descripción y la
       * imagen del sitio (URL completa), y se apaga la imagen generada.
       */
      defaultOGImageType: "off",
      openGraph: {
        siteName: seoConfig.siteName,
        description: "Gestión de contenido de partequipos.com",
        images: [{ url: seoConfig.defaultOgImagePath, alt: seoConfig.siteName }],
      },
      /*
       * Icono de la pestaña: el favicon del cliente (2026-10-27), el mismo del
       * sitio (`src/app/favicon.ico` e `icon0.png`), del MISMO origen que el
       * panel. Antes, el logo apaisado de `public/` (2026-10-15), y antes aún
       * la URL fija del Blob de producción, que el navegador bloqueaba por
       * ORB en las pantallas con sesión (§10.8).
       */
      icons: [
        { rel: "icon", url: "/favicon.ico", sizes: "48x48" },
        { rel: "icon", type: "image/png", url: "/icon0.png", sizes: "32x32" },
        { rel: "apple-touch-icon", type: "image/png", url: "/apple-icon.png", sizes: "180x180" },
      ],
      // El panel nunca debe indexarse, esté abierto el sitio o no.
      robots: "noindex, nofollow",
    },
    components: {
      graphics: {
        Logo: "/components/admin/Logo",
        Icon: "/components/admin/Icon",
      },
      /*
       * Menú lateral propio: los iconos del sistema del cliente van en los
       * grupos, y `NavGroup` de Payload no tiene sitio para un icono ni emite
       * `aria-expanded`. Payload solo permite reemplazar el menú COMPLETO, así
       * que el componente replica lo que se perdería (permisos por rol, estado
       * del menú, página activa, `inert` con el menú cerrado) y lo documenta,
       * incluidas las piezas que Payload marca `@internal`.
       *
       * NO configurar `settingsMenu` sin leer antes ese fichero: su componente
       * no se exporta y este menú no lo pinta. Hay una prueba que lo vigila.
       */
      Nav: "/components/admin/Nav",
      /*
       * «¿Cómo se usa?» en la cabecera de cada lista y ficha: enlace a su apartado del manual
       * (`<!-- ayuda: slug -->` en `docs/entregables/`; `src/lib/ayuda/manual.test.ts`).
       */
      actions: ["/components/admin/ayuda/ComoSeUsa"],
      /*
       * Traduce los avisos emergentes que Payload escribe en inglés en su código (el de reordenar
       * filas del orden por arrastre, errores de petición): `src/lib/panel/avisosEnIngles.ts`.
       */
      providers: [
        "/components/admin/TraducirAvisos",
        "/components/admin/avisos/PilaAvisos",
        // Tema del panel (tanda 29 t5): Claro, Oscuro, Automático o «Según la hora» (por defecto).
        "/components/admin/tema/TemaPanel",
        // Eliminar un archivo en uso: aviso antes y el campo vacío al instante (tanda 30, T1).
        "/components/admin/archivos/AvisoEliminarArchivo",
      ],
      /*
       * Pantalla de acceso con el diseño `login-screen` del sistema del cliente.
       * La autenticación sigue siendo la de Payload; ver el componente y
       * docs/diseno/decisiones-panel.md §17.
       */
      views: {
        login: { Component: "/components/admin/acceso/Acceso" },
        /*
         * Portada propia (F2 del rediseño): avisos, una tarjeta por grupo del
         * menú, accesos rápidos y lo último modificado. Respeta los permisos;
         * de «solicitudes» solo cuenta. docs/diseno/decisiones-panel.md §23.
         */
        dashboard: { Component: "/components/admin/portada/Portada" },
        /*
         * «Acerca del sitio» (tanda 31, T8): versión, stack, estado de los servicios y
         * «Reportar incidencia». Solo el Administrador: lo comprueba la propia vista.
         */
        acerca: { Component: "/components/admin/acerca/AcercaDelSitio", path: "/acerca" },
        /*
         * «Ayuda» (tanda 31, T7): el manual del panel de D (`docs/entregables/`), navegable y con
         * buscador, para todo el personal.
         */
        ayuda: { Component: "/components/admin/ayuda/AyudaDelPanel", path: "/ayuda" },
      },
    },
  },
  /*
   * ORDEN DEL MENÚ: lo fija `src/lib/panel/menu.ts` (organización del panel,
   * 2026-11-18), con 10 grupos: Mensajes recibidos · Portada · Maquinaria ·
   * Repuestos · Lubricantes · Servicio técnico · Blog · Empresa y sedes ·
   * Fotos y archivos · Configuración.
   * Este array sigue el mismo orden para que la portada de Payload —que agrupa
   * por orden de aparición— salga igual; los globales van siempre detrás. No
   * afecta al esquema: las tablas se generan por slug. Ninguna colección ni
   * global puede quedar sin `admin.group` aprobado (`grupos.test.ts`).
   */
  // Último editor en las de contenido (§25), nunca en Solicitudes ni Usuarios.
  // Columnas, búsqueda y miniaturas de las listas (organización del panel, PR 5): `listados.ts`.
  /*
   * Registro de actividad (2026-11-28): quién cambió qué y cuándo, solo para el Administrador
   * (`src/lib/registro/`). Va por fuera, sobre las colecciones ya completas.
   */
  // Integridad al eliminar un archivo (tanda 30, T1): `src/lib/panel/archivos/limpiarReferencias.ts`.
  collections: conLimpiezaDeFormularios(
    conIntegridadDeArchivos(
      conRegistro(
        conListados(
          sinPestanaApi(
            conUltimoEditor(
              conVerEnElSitio([
                // Leads de los formularios publicos. Unica coleccion con datos personales:
                // su control de acceso de lectura es privado, no publico como el catalogo.
                // Primero en el menu: es lo mas urgente de revisar (CLAUDE.md §10.11).
                Solicitud,
                // Repuestos: la ficha primero, luego sus clasificaciones.
                ModeloRepuesto,
                Marca,
                TipoEquipo,
                CategoriaTecnica,
                // Maquinaria (ADR 0007): colecciones propias, separadas de las de repuestos.
                EquipoNuevo,
                EquipoUsado,
                MarcaMaquinaria,
                TipoMaquinaria,
                CategoriaMaquinaria,
                AtributoFicha,
                CategoriaUsada,
                MarcaUsada,
                // Lubricantes: marca -> categoria de aplicacion. Dos niveles, no tres.
                MarcaLubricante,
                CategoriaLubricante,
                // Páginas y blog. Los articulos se sirven en la raiz /{slug}/, igual que las
                // paginas institucionales: de ahi el guardarrail de unicidad entre ambas.
                PaginaInstitucional,
                Articulo,
                CategoriaBlog,
                PreguntaFrecuente,
                Testimonio,
                Sede,
                BusquedaSinResultado,
                // Archivos. Los PDF (ficha técnica de los equipos nuevos) nunca en Media.
                Media,
                Documento,
                Video,
                Animacion,
                Fuente,
                // Configuracion (el global de SEO va el primero del grupo en el menú).
                Redirects,
                Users,
                RegistroActividad,
              ]),
            ),
          ),
        ),
      ),
    ),
  ),
  // Globales: contenido único, no listas. El pie de todas las páginas (§13 de
  // docs/diseno/decisiones-home-ux9.md).
  globals: conLimpiezaDeFormulariosGlobal(
    conRegistroGlobal(
      sinPestanaApi([
        Cabecera,
        Pie,
        Seo,
        FichaProducto,
        RepuestosMarca,
        PaginasIndice,
        VacantesBuk,
        Buscador,
        CorreoFormularios,
        AparienciaPanel,
        Soporte,
      ]),
    ),
  ),
  // El «Documento en visor» también dentro del texto (2026-10-20): un PDF que se
  // lee como libro entre dos párrafos de una sección (`documentoVisor.ts`).
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      BlocksFeature({ blocks: BLOQUES_DE_TEXTO }),
    ],
  }),
  /*
   * Panel en español (CLAUDE.md §5: textos de interfaz en español).
   *
   * Solo se declara `es` en `supportedLanguages`, así que el inglés deja de
   * existir como opción: nadie puede cambiar el idioma desde su cuenta ni
   * recibirlo por la cabecera Accept-Language del navegador. Es deliberado — el
   * panel lo usa un equipo hispanohablante y dos idiomas duplicarían la
   * superficie a revisar. Opción verificada en los tipos instalados
   * (`I18nOptions` de @payloadcms/translations), no de memoria.
   */
  i18n: {
    fallbackLanguage: "es",
    supportedLanguages: { es },
    /*
     * «o» en minúscula: la traducción de Payload dice «O», y el buscador de
     * las listas la usa en mitad de frase («Buscar por Nombre O Código»).
     * Donde empieza línea (filtros) la mayúscula vuelve por CSS: custom.scss.
     */
    translations: {
      /*
       * Mayúscula solo al inicio (fundamento «Contenido» del cliente, F1 del
       * rediseño): «Panel de control», «Guardar cambios»… sobre TODA la
       * traducción de Payload (`src/lib/panel/oracion.ts`), y encima los
       * cambios a mano de siempre.
       */
      es: fusionarTraducciones(traduccionesEnOracion(es.translations), {
        general: { or: "o" },
        // El botón de `admin.preview`: abre la página pública, no un borrador.
        version: { preview: "Ver en el sitio" },
      }),
    },
  },
  email,
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
    /*
     * Fuera de producción, cada `getPayload` LANZA un proceso hijo
     * `payload generate:types` y no lo espera (leído en Payload 3.89,
     * `dist/index.js`). En un script eso deja un huérfano reescribiendo
     * `payload-types.ts` mientras el script sale; en CI, además, durante el
     * guardarraíl de deriva (CLAUDE.md §10.25, cuelgue del run 36806029786).
     * Los scripts lo apagan con esta variable; `next dev` y el panel, no.
     */
    autoGenerate: process.env.PAYLOAD_SIN_GENERAR_TIPOS !== "true",
  },
  db: postgresAdapter({
    pool: {
      // Neon: usar SIEMPRE la cadena de conexión POOLED (host con `-pooler`).
      // Drizzle mantiene un pool pensado para servidor persistente; en serverless
      // la cadena directa satura los límites de conexión. Ver .env.example.
      connectionString: process.env.DATABASE_URI || "",
    },
    /*
     * PUSH DE ESQUEMA: APAGADO salvo que se pida con `PAYLOAD_PERMITIR_PUSH=true`
     * (desde el 2026-10-02). `npm run dev` va SIEMPRE sin push: el esquema se
     * cambia con migraciones en todos los entornos. La decisión y su historia
     * (§10.9, §10.34), en `src/lib/db/pushEsquema.ts`, con pruebas.
     */
    push: pushPermitido(process.env),
    migrationDir: path.resolve(dirname, "migrations"),
  }),
  sharp,
  /*
   * GraphQL APAGADO (2026-10-15): nadie lo usa —el panel de Payload 3 va por
   * REST y el sitio por la API local— y era otra puerta para bajarse el
   * catálogo entero en una petición. Con `disable`, `/api/graphql` responde
   * 404 (`@payloadcms/next`, `routes/graphql/handler.js`).
   */
  graphQL: { disable: true },
  /*
   * La cola de trabajos (publicación programada, `src/lib/publicacionProgramada.ts`): ejecutarla
   * por HTTP, solo el cron de Vercel con `CRON_SECRET`; encolar y cancelar, solo el personal.
   */
  jobs: {
    access: { run: ejecutarColaSoloCron, queue: colaSoloPersonal, cancel: colaSoloPersonal },
  },
  plugins: [
    // Almacenamiento de `media` en Vercel Blob. El plugin desactiva el
    // almacenamiento en disco local (Vercel = FS de solo lectura en producción).
    vercelBlobStorage({
      enabled: true,
      collections: {
        // Las animaciones Lottie las pide el navegador con `fetch` desde el CDN
        // (el Blob responde con `Access-Control-Allow-Origin: *`).
        [Animacion.slug]: { disablePayloadAccessControl: true },
        // Las fuentes del hero, igual: el navegador las pide al CDN con CORS (`@font-face`).
        [Fuente.slug]: { disablePayloadAccessControl: true },
      },
      token: process.env.BLOB_READ_WRITE_TOKEN || "",
    }),
    /*
     * SUBIDA DIRECTA (§10.39): imágenes (hasta 15 MB), PDF (hasta 30 MB) y,
     * desde el 2026-10-17, vídeos (hasta 10 MB) suben del navegador al Blob sin pasar por una función, que corta en
     * 4,5 MB. Instancia aparte para poner `clientUploads` y el sufijo aleatorio
     * SOLO aquí; la ruta del permiso y el manejador del navegador los
     * sustituye el plugin siguiente por los endurecidos.
     */
    vercelBlobStorage({
      enabled: true,
      clientUploads: true,
      addRandomSuffix: true,
      collections: {
        // `disablePayloadAccessControl: true` hace que `doc.url` sea la URL
        // pública del CDN del Blob en vez de la ruta interna /api/media/file/...
        // Las imágenes de catálogo son públicas (la API de Media se lee con
        // `lecturaContenido`, pero el fichero no pasa por ella), y servirlas
        // desde el CDN evita dos saltos de serverless por foto,
        // lo que pesa en Core Web Vitals y por tanto en SEO. Ver ADR 0003.
        [Media.slug]: { disablePayloadAccessControl: true },
        // Los PDF se descargan desde el CDN, sin pasar por una función.
        [Documento.slug]: { disablePayloadAccessControl: true },
        // Los vídeos también, y aquí es OBLIGATORIO: servidos por /api/videos/file/…
        // pasarían por una función, que corta la RESPUESTA en 4,5 MB igual que la
        // petición (docs de Vercel, «Request body size»).
        [Video.slug]: { disablePayloadAccessControl: true },
      },
      token: process.env.BLOB_READ_WRITE_TOKEN || "",
    }),
    endurecerSubidaDirecta(process.env.BLOB_READ_WRITE_TOKEN || ""),
  ],
});
