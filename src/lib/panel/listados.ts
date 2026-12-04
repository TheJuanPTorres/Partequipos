import type { CollectionConfig, Field } from "payload";

import { conAccionesDeArchivo } from "./archivos/acciones";
import { conVistaRapida } from "./vistaRapida/endpoint";

/**
 * LISTADOS DEL PANEL (organización del panel, fase 2, PR 5, 2026-11-19; plan
 * `2026-11-18-panel-organizacion-fase1.md` §5): qué columnas salen por defecto en la lista de cada
 * colección y por qué campos busca su buscador. Una sola tabla para todas, aplicada en
 * `payload.config.ts` con `conListados`: así un cambio de columnas no toca la colección (ni choca
 * con quien trabaja en sus campos). Es el ÚNICO sitio de `defaultColumns` y `listSearchableFields`
 * de estas colecciones: las suyas propias se quitaron (2026-11-19). Sin esquema.
 *
 * - La primera columna es la imagen cuando la hay: las de subida sin celda propia se pintan como
 *   miniatura (`CeldaMiniatura`, la de la F3).
 * - «Mostrar en la web» ya trae su insignia (`mostrarEnWeb.ts`).
 * - El orden por arrastre (`orderable`, de B) añade su asa solo; no hace falta columna. El campo
 *   «Orden» antiguo ya no lo lee la web (#514), así que no sale como columna.
 * - El código («320D») va en el buscador: es como busca un comercial; el nombre solo no basta.
 * - Los artículos llevan «Estado» (`_status`: borrador o publicado), que Payload añade con los
 *   borradores (#521).
 * - Cada columna y cada campo de búsqueda tiene que existir (`listados.test.ts`).
 */
export type Listado = {
  columnas: string[];
  busqueda?: string[];
};

export const LISTADOS: Record<string, Listado> = {
  // Tarea 3 (prototipo): el nombre lleva la miniatura y los dos abren la ficha; «Estado» y los
  // dos interruptores directos.
  "equipos-usados": {
    columnas: [
      "nombre",
      "estadoWeb",
      "categoria",
      "marcaUsada",
      "anio",
      "mostrarEnWeb",
      "disponible",
      "fechaPublicacion",
    ],
    busqueda: ["nombre", "marca", "modelo"],
  },
  // Fase 2 de la tarea 3: miniatura con el nombre (abren la ficha), «Estado» e interruptor directo.
  "equipos-nuevos": {
    columnas: ["nombre", "estadoWeb", "marca", "tipo", "mostrarEnWeb"],
    busqueda: ["nombre", "codigo"],
  },
  "modelos-repuesto": {
    columnas: ["nombre", "estadoWeb", "codigo", "marca", "tipo", "mostrarEnWeb"],
    busqueda: ["nombre", "codigo"],
  },
  marcas: { columnas: ["logo", "nombre"], busqueda: ["nombre"] },
  "marcas-maquinaria": { columnas: ["logo", "nombre", "mostrarEnWeb"], busqueda: ["nombre"] },
  "marcas-usada": { columnas: ["logo", "nombre"], busqueda: ["nombre"] },
  "marcas-lubricante": { columnas: ["logo", "nombre"], busqueda: ["nombre"] },
  // «Nombre · Marca» (`etiqueta`): hay un tipo con el mismo nombre por marca, y así también se busca por marca.
  // Tanda 29, T1: con la foto de la tarjeta delante (miniatura con vista rápida), como el resto.
  "tipos-equipo": {
    columnas: ["imagen", "etiqueta", "marca", "tipoPadre"],
    busqueda: ["etiqueta"],
  },
  "tipos-maquinaria": { columnas: ["imagen", "nombre", "marca"], busqueda: ["nombre"] },
  "categorias-maquinaria": { columnas: ["imagen", "nombre"], busqueda: ["nombre"] },
  "categorias-usada": {
    columnas: ["imagen", "nombre", "enOtros", "mostrarEnWeb"],
    busqueda: ["nombre"],
  },
  "categorias-tecnicas": { columnas: ["imagen", "nombre", "padre"], busqueda: ["nombre"] },
  "categorias-lubricante": {
    columnas: ["imagen", "nombre", "marca"],
    busqueda: ["nombre"],
  },
  articulos: {
    columnas: ["imagenDestacada", "titulo", "_status", "categoria", "fechaPublicacion"],
    busqueda: ["titulo", "entradilla"],
  },
  solicitudes: {
    // «Autorizó» (2026-11-27): quién autorizó el tratamiento de datos (Ley 1581).
    columnas: [
      "estado",
      "tipo",
      "nombre",
      "correo",
      "autorizacionDatos",
      "referenciaTexto",
      "createdAt",
    ],
    // Teléfono y producto (tanda 29 t6): un comercial busca por ellos cuando le llaman.
    busqueda: ["nombre", "correo", "empresa", "mensaje", "telefono", "referenciaTexto"],
  },
  sedes: { columnas: ["foto", "nombre", "tipo", "orden"], busqueda: ["nombre"] },
  testimonios: {
    columnas: ["foto", "nombre", "empresa", "autorizacionUso", "publicado"],
    busqueda: ["nombre", "empresa"],
  },
  media: { columnas: ["filename", "alt", "width", "updatedAt"], busqueda: ["filename", "alt"] },
  paginas: { columnas: ["titulo", "slug", "diseno"], busqueda: ["titulo"] },
  // Tanda 29 t6: las mismas columnas que ya tenían; el buscador mira también el destino y las notas
  // (antes solo «Desde») y, en vídeos, el nombre del fichero.
  redirects: {
    columnas: ["desde", "hacia", "estadoDestino", "tipo", "origen"],
    busqueda: ["desde", "hacia", "notas"],
  },
  videos: {
    columnas: ["filename", "descripcion", "decorativo"],
    busqueda: ["descripcion", "filename"],
  },
};

export const CELDA_MINIATURA = "/components/admin/celdas/CeldaMiniatura";
export const CELDA_TITULO_ENLACE = "/components/admin/celdas/CeldaTituloEnlace";

/** Los campos con datos en el primer nivel (los de pestañas, filas y plegables sin nombre, también). */
export function camposDeDatos(campos: Field[]): Field[] {
  return campos.flatMap((c) => {
    if (c.type === "tabs")
      return c.tabs.flatMap((t) => ("name" in t && t.name ? [] : camposDeDatos(t.fields)));
    if (!("name" in c) && "fields" in c && Array.isArray(c.fields)) return camposDeDatos(c.fields);
    return [c];
  });
}

/** Una columna de subida sin celda propia se pinta como miniatura. */
function conMiniatura(campos: Field[], columnas: Set<string>): Field[] {
  return campos.map((c) => {
    if (c.type === "tabs") {
      return {
        ...c,
        tabs: c.tabs.map((t) => ({
          ...t,
          fields: "name" in t && t.name ? t.fields : conMiniatura(t.fields, columnas),
        })),
      };
    }
    if (!("name" in c) && "fields" in c && Array.isArray(c.fields)) {
      return { ...c, fields: conMiniatura(c.fields, columnas) } as Field;
    }
    if (c.type !== "upload" || !columnas.has(c.name)) return c;
    const admin = c.admin ?? {};
    if (admin.components?.Cell) return c;
    return {
      ...c,
      admin: { ...admin, components: { ...admin.components, Cell: CELDA_MINIATURA } },
    } as Field;
  });
}

/**
 * El TÍTULO (`useAsTitle`) abre la ficha aunque no sea la primera columna (2026-11-24, urgente):
 * Payload solo enlaza la primera, y en las listas que empiezan por el logo o la imagen el nombre
 * no abría nada. Solo si el campo no trae ya su celda (la del nombre con miniatura, p. ej.).
 */
function conTituloEnlazado(campos: Field[], titulo: string): Field[] {
  return campos.map((c) => {
    if (c.type === "tabs") {
      return {
        ...c,
        tabs: c.tabs.map((t) => ({
          ...t,
          fields: "name" in t && t.name ? t.fields : conTituloEnlazado(t.fields, titulo),
        })),
      };
    }
    if (!("name" in c) && "fields" in c && Array.isArray(c.fields)) {
      return { ...c, fields: conTituloEnlazado(c.fields, titulo) } as Field;
    }
    if (!("name" in c) || c.name !== titulo) return c;
    const admin = ("admin" in c && c.admin) || {};
    if ((admin as { components?: { Cell?: unknown } }).components?.Cell) return c;
    return {
      ...c,
      admin: {
        ...admin,
        components: {
          ...(admin as { components?: object }).components,
          Cell: CELDA_TITULO_ENLACE,
        },
      },
    } as Field;
  });
}

/** Los botones de «cambios en bloque» (tanda 21, `accionesEnBloque.ts`), con su colección. */
const enBloque = (coleccion: string) => ({
  path: "/components/admin/listados/AccionesEnBloque",
  clientProps: { coleccion },
});

/**
 * Componentes encima de la tabla: el filtro rápido de las imágenes pequeñas y los cambios en
 * bloque (mostrar/ocultar y, en usadas, vendida) de los productos.
 */
const ENCIMA_DE_LA_TABLA: Record<string, string | ReturnType<typeof enBloque>> = {
  media: "/components/admin/listados/FiltroFotosPequenas",
  "equipos-nuevos": enBloque("equipos-nuevos"),
  "equipos-usados": enBloque("equipos-usados"),
  "modelos-repuesto": enBloque("modelos-repuesto"),
};

/**
 * Al final, la columna «Acciones» de «Fotos y archivos» (la vista previa, tanda 27 t5;
 * `archivos/acciones.ts`): va detrás de las columnas de esta tabla.
 */
export function conListados(colecciones: CollectionConfig[]): CollectionConfig[] {
  return conAccionesDeArchivo(conVistaRapida(colecciones.map(conListado)));
}

function conListado(c: CollectionConfig): CollectionConfig {
  {
    const listado = LISTADOS[c.slug];
    if (!listado) return c;
    const encima = ENCIMA_DE_LA_TABLA[c.slug];
    return {
      ...c,
      admin: {
        ...c.admin,
        defaultColumns: listado.columnas,
        ...(listado.busqueda ? { listSearchableFields: listado.busqueda } : {}),
        ...(encima
          ? {
              components: {
                ...c.admin?.components,
                beforeListTable: [...(c.admin?.components?.beforeListTable ?? []), encima],
              },
            }
          : {}),
      },
      fields: ((campos) => {
        const titulo = c.admin?.useAsTitle;
        // Si el título no es la primera columna, enlaza él también.
        return titulo && listado.columnas.includes(titulo) && listado.columnas[0] !== titulo
          ? conTituloEnlazado(campos, titulo)
          : campos;
      })(conMiniatura(c.fields, new Set(listado.columnas))),
    };
  }
}
