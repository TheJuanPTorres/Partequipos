import {
  IconAdjustments,
  IconArrowsSplit2,
  IconArticle,
  IconBox,
  IconBriefcase,
  IconBuildingFactory2,
  IconCategory,
  IconCategory2,
  IconFileDescription,
  IconFileTypePdf,
  IconFolder,
  IconForklift,
  IconHelpCircle,
  IconHierarchy2,
  IconHistory,
  IconLayoutBottombar,
  IconLayoutList,
  IconLayoutNavbar,
  IconLifebuoy,
  IconListDetails,
  IconMail,
  IconMapPin,
  IconMessageStar,
  IconPalette,
  IconRecycle,
  IconSearch,
  IconSeo,
  IconSparkles,
  IconTag,
  IconTags,
  IconTruck,
  IconTypography,
  IconUsers,
  IconVideo,
  IconZoomCancel,
  IconBuilding,
  IconBulldozer,
  IconDroplet,
  IconFiles,
  IconHome,
  IconInfoCircle,
  IconInbox,
  IconNews,
  IconPhoto,
  IconSettingsCog,
  IconTool,
  type Icon,
} from "@tabler/icons-react";

import type { GrupoDelMenu } from "@/lib/panel/menu";

/**
 * Iconos de los grupos del menú, del sistema de diseño del cliente
 * (`@tabler/icons-react`, ver docs/design-tokens.md). La regla del sistema es
 * **no mezclar familias**, así que el chevron de los grupos y el botón de salir
 * también son de Tabler, no los de Payload.
 *
 * Desde la tanda 30 (T3, rediseño del menú, 2026-12-03) también llevan icono las ENTRADAS
 * (`ICONOS_DE_ENTRADA`): con el menú plegado en barra de iconos son lo único que se ve. Antes no
 * llevaban (eran ruido con el menú siempre desplegado); JP lo pidió con la barra plegada.
 *
 * La clave es el NOMBRE del grupo, que es el `admin.group` de las colecciones
 * y los globales. Los grupos y su orden están en `src/lib/panel/menu.ts`
 * (fase 2 de la organización del panel, 2026-11-18); el tipo obliga a que estén todos.
 * `src/collections/grupos.test.ts` comprueba que todo grupo aprobado tiene su
 * icono aquí: si alguien renombra un grupo, CI lo para en vez de dejar una
 * entrada sin icono.
 */
export const ICONOS_DE_GRUPO: Record<GrupoDelMenu, Icon> = {
  "Mensajes recibidos": IconInbox,
  Portada: IconHome,
  Maquinaria: IconBulldozer,
  Repuestos: IconTool,
  Lubricantes: IconDroplet,
  "Servicio técnico": IconSettingsCog,
  Blog: IconNews,
  Páginas: IconFiles,
  "Empresa y sedes": IconBuilding,
  "Fotos y archivos": IconPhoto,
  Configuración: IconAdjustments,
};

/** Tamaño del icono: `size-4` del sistema, en px porque la raíz del panel mide 13. */
export const TAMANO_ICONO = 16;

/**
 * Icono de cada entrada del menú (tanda 30, T3): de línea, todos de Tabler. La clave es el slug de
 * la colección o el global, o la `clave` de una entrada directa (`ENTRADAS_DIRECTAS` de `menu.ts`).
 * `iconos.test.ts` exige uno para cada entrada de `ORDEN_DE_ENTRADAS` y cada entrada directa.
 */
export const ICONOS_DE_ENTRADA: Record<string, Icon> = {
  // Mensajes recibidos
  solicitudes: IconInbox,
  testimonios: IconMessageStar,
  "preguntas-frecuentes": IconHelpCircle,
  // Portada
  "pagina-inicio": IconHome,
  // Maquinaria
  "equipos-nuevos": IconBulldozer,
  "equipos-usados": IconRecycle,
  "marcas-maquinaria": IconTag,
  "tipos-maquinaria": IconForklift,
  "categorias-maquinaria": IconCategory,
  "categorias-usada": IconCategory2,
  "marcas-usada": IconTags,
  "ficha-producto": IconFileDescription,
  "atributos-ficha": IconListDetails,
  // Repuestos
  "modelos-repuesto": IconBox,
  marcas: IconBuildingFactory2,
  "tipos-equipo": IconTruck,
  "categorias-tecnicas": IconHierarchy2,
  "repuestos-marca": IconLayoutList,
  // Lubricantes
  "marcas-lubricante": IconDroplet,
  "categorias-lubricante": IconCategory,
  // Servicio técnico
  "pagina-servicio-tecnico": IconTool,
  // Blog
  articulos: IconArticle,
  "categorias-blog": IconFolder,
  // Páginas
  paginas: IconFiles,
  // Empresa y sedes
  "global-seo-empresa": IconBuilding,
  sedes: IconMapPin,
  "vacantes-buk": IconBriefcase,
  // Fotos y archivos
  media: IconPhoto,
  documentos: IconFileTypePdf,
  videos: IconVideo,
  // Configuración
  cabecera: IconLayoutNavbar,
  pie: IconLayoutBottombar,
  "paginas-indice": IconLayoutList,
  seo: IconSeo,
  buscador: IconSearch,
  "busquedas-sin-resultado": IconZoomCancel,
  "correo-formularios": IconMail,
  redirects: IconArrowsSplit2,
  users: IconUsers,
  "registro-actividad": IconHistory,
  animaciones: IconSparkles,
  fuentes: IconTypography,
  "apariencia-panel": IconPalette,
  soporte: IconLifebuoy,
  "vista-acerca": IconInfoCircle,
  "vista-ayuda": IconHelpCircle,
};

/** Icono de una entrada por su `clave` del menú (`coleccion-<slug>`, `global-<slug>` o directa). */
export function iconoDeEntrada(clave: string): Icon {
  const slug = clave.replace(/^(coleccion|global)-/, "");
  return ICONOS_DE_ENTRADA[clave] ?? ICONOS_DE_ENTRADA[slug] ?? IconFiles;
}

/**
 * Icono de un grupo del MENÚ LATERAL (tanda 30, T3 v2): los de `ICONOS_DE_GRUPO` y el de «Ajustes
 * del sitio», que solo existe en el menú (`repartirConfiguracion` de `menu.ts`).
 */
export function iconoDeGrupo(nombre: string): Icon {
  if (nombre === "Ajustes del sitio") return IconAdjustments;
  return (ICONOS_DE_GRUPO as Record<string, Icon>)[nombre] ?? IconFiles;
}
