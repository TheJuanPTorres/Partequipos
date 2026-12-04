import { cache } from "react";
import { unstable_cache } from "next/cache";
import config from "@payload-config";
import { getPayload } from "payload";

/*
 * Las consultas de este módulo van envueltas en `cache()` de React.
 *
 * Sin ello cada página resolvía DOS VECES la misma cadena: una en
 * `generateMetadata` y otra en el componente, que no comparten resultado por
 * sí solos. `cache()` memoiza por petición y elimina esa duplicación. El coste
 * medido está en CLAUDE.md §10.10.
 *
 * Transparente para quien llama: las firmas no cambian. No memoiza cuando el
 * argumento es un array (identidad distinta en cada llamada); no empeora nada
 * respecto de antes, simplemente no ayuda ahí.
 */

import type {
  CategoriasMaquinaria,
  CategoriasUsada,
  EquiposNuevo,
  EquiposUsado,
  MarcasMaquinaria,
  MarcasUsada,
  Media,
  TiposMaquinaria,
} from "@/payload-types";

import { CLAVE_DESPLIEGUE, ETIQUETAS_DATOS } from "../cacheDatos";
import { ordenDe } from "../ordenArrastre";
import { rutas } from "../routes";
import type { UnidadFiltrable } from "../usados/filtros";
import { idsDePrimeraImagen } from "../usados/primeraImagen";
import { MARCA_CON_PAGINA } from "../nueva/enlaceExterno";
import {
  conEquipoVisible,
  conMarcaVisible,
  conProductoVisible,
  DE_MARCA_VISIBLE,
  MARCA_VISIBLE,
} from "../nueva/visibilidad";

/**
 * Acceso a datos de la sección maquinaria (API local de Payload, CLAUDE.md §3.2).
 * Separado de las consultas de repuestos porque son colecciones distintas
 * (ADR 0007).
 */

// --- Marcas -----------------------------------------------------------------
export const getMarcasMaquinaria = cache(async (): Promise<MarcasMaquinaria[]> => {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "marcas-maquinaria",
    where: MARCA_VISIBLE,
    depth: 1,
    limit: 0,
    // En el orden del panel (arrastrando, 2026-11-19; el inicial, por nombre).
    sort: ordenDe("marcas-maquinaria"),
  });
  return docs;
});

export const getMarcaMaquinariaPorSlug = cache(
  async (slug: string): Promise<MarcasMaquinaria | null> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "marcas-maquinaria",
      where: { and: [{ slug: { equals: slug } }, MARCA_VISIBLE, MARCA_CON_PAGINA] },
      depth: 1,
      limit: 1,
    });
    return docs[0] ?? null;
  },
);

// --- Tipos ------------------------------------------------------------------
export const getTiposMaquinaria = cache(async (): Promise<TiposMaquinaria[]> => {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "tipos-maquinaria",
    where: DE_MARCA_VISIBLE,
    depth: 1,
    limit: 0,
    // El orden de cada marca (arrastrando dentro de la marca): entre marcas no significa nada.
    sort: ordenDe("tipos-maquinaria"),
  });
  return docs;
});

export const getTiposDeMarcaMaquinaria = cache(
  async (marcaId: number): Promise<TiposMaquinaria[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "tipos-maquinaria",
      where: conMarcaVisible({ marca: { equals: marcaId } }),
      // `depth: 1` puebla la imagen de la tarjeta del tipo.
      depth: 1,
      limit: 0,
      // En el orden del panel: arrastrando en la ficha de la marca (2026-11-19).
      sort: ordenDe("tipos-maquinaria"),
    });
    return docs;
  },
);

/**
 * Un tipo por slug DENTRO de una marca. La unicidad es compuesta (marca+slug),
 * así que buscar solo por slug devolvería el tipo de otra marca.
 */
export const getTipoMaquinariaPorSlug = cache(
  async (marcaId: number, slug: string): Promise<TiposMaquinaria | null> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "tipos-maquinaria",
      where: conMarcaVisible({ and: [{ marca: { equals: marcaId } }, { slug: { equals: slug } }] }),
      depth: 1,
      limit: 1,
    });
    return docs[0] ?? null;
  },
);

// --- Equipos nuevos ---------------------------------------------------------
export const getEquiposNuevos = cache(async (): Promise<EquiposNuevo[]> => {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "equipos-nuevos",
    where: conEquipoVisible(),
    depth: 1,
    limit: 0,
    // El orden de cada tipo (arrastrando en la ficha del tipo, 2026-11-19).
    sort: ordenDe("equipos-nuevos"),
  });
  return docs;
});

export const getEquiposDeTipo = cache(async (tipoId: number): Promise<EquiposNuevo[]> => {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "equipos-nuevos",
    where: conEquipoVisible({ tipo: { equals: tipoId } }),
    depth: 1,
    limit: 0,
    // El orden de cada tipo (arrastrando en la ficha del tipo, 2026-11-19).
    sort: ordenDe("equipos-nuevos"),
  });
  return docs;
});

/** Un equipo por slug DENTRO de un tipo. `depth: 2` puebla galería y marca. */
export const getEquipoNuevoPorSlug = cache(
  async (tipoId: number, slug: string): Promise<EquiposNuevo | null> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "equipos-nuevos",
      // Trae también el oculto (producto-oculto-ok): la ficha lo redirige a su tipo.
      where: conMarcaVisible({ and: [{ tipo: { equals: tipoId } }, { slug: { equals: slug } }] }),
      depth: 2,
      limit: 1,
    });
    return docs[0] ?? null;
  },
);

/**
 * «Otras referencias de esta categoría» de la ficha V2: hasta 3 equipos del
 * mismo tipo, sin el de la página. `depth: 1` puebla la primera imagen y el PDF.
 */
export const getOtrasReferencias = cache(
  async (tipoId: number, excluirId: number): Promise<EquiposNuevo[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "equipos-nuevos",
      where: conEquipoVisible({
        and: [{ tipo: { equals: tipoId } }, { id: { not_equals: excluirId } }],
      }),
      // El orden de cada tipo (arrastrando en la ficha del tipo, 2026-11-19).
      sort: ordenDe("equipos-nuevos"),
      depth: 1,
      limit: 3,
    });
    return docs;
  },
);

/** Equipos de varios tipos a la vez: alimenta las categorías transversales. */
export const getEquiposDeTipos = cache(async (tipoIds: number[]): Promise<EquiposNuevo[]> => {
  if (tipoIds.length === 0) return [];
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "equipos-nuevos",
    where: conEquipoVisible({ tipo: { in: tipoIds } }),
    depth: 1,
    limit: 0,
    // El orden de cada tipo (arrastrando en la ficha del tipo, 2026-11-19).
    sort: ordenDe("equipos-nuevos"),
  });
  return docs;
});

// --- Categorías de la línea nueva -------------------------------------------
/** Una categoría mezcla tipos de varias marcas: se quitan los de marcas ocultas. */
async function sinTiposOcultos(docs: CategoriasMaquinaria[]): Promise<CategoriasMaquinaria[]> {
  const payload = await getPayload({ config });
  const { docs: visibles } = await payload.find({
    collection: "tipos-maquinaria",
    where: DE_MARCA_VISIBLE,
    depth: 0,
    limit: 0,
    pagination: false,
    // orden-libre: solo los ids, para filtrar.
    select: {},
  });
  const ids = new Set(visibles.map((t) => t.id));
  return docs.map((c) => ({
    ...c,
    tiposIncluidos: (c.tiposIncluidos ?? []).filter((t) =>
      ids.has(typeof t === "number" ? t : t.id),
    ),
  }));
}

export const getCategoriasMaquinaria = cache(async (): Promise<CategoriasMaquinaria[]> => {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "categorias-maquinaria",
    depth: 1,
    limit: 0,
    // En el orden del panel (arrastrando, `orderable`, 2026-11-09).
    sort: ordenDe("categorias-maquinaria"),
  });
  return sinTiposOcultos(docs);
});

export const getCategoriaMaquinariaPorSlug = cache(
  async (slug: string): Promise<CategoriasMaquinaria | null> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "categorias-maquinaria",
      where: { slug: { equals: slug } },
      depth: 1,
      limit: 1,
    });
    return docs[0] ? ((await sinTiposOcultos([docs[0]]))[0] ?? null) : null;
  },
);

// --- Línea usada ------------------------------------------------------------
/*
 * Los listados de usada se pintan en cada petición (leen los filtros de la
 * URL), así que sus datos van en la caché de datos (`src/lib/cacheDatos.ts`),
 * etiquetada: la invalidan los ganchos de `equipos-usados` y
 * `categorias-usada`. Dentro de `unstable_cache` no se puede usar `cache()`
 * de React, y no hace falta: la entrada ya se comparte entre peticiones.
 */
const categoriasUsadaEnCache = unstable_cache(
  async (): Promise<CategoriasUsada[]> => {
    const payload = await getPayload({ config });
    // `depth: 1` para la «Imagen de la tarjeta» del índice de usados, con
    // `populate` acotado a lo que pinta `next/image`.
    const { docs } = await payload.find({
      collection: "categorias-usada",
      depth: 1,
      limit: 0,
      // En el orden del panel (arrastrando, 2026-11-19; el inicial, «Orden en el primer nivel»
      // y nombre). Los índices reordenan por unidades donde toca (`usados/indice.ts`).
      sort: ordenDe("categorias-usada"),
      populate: {
        // `filename` hace falta: sin él, la URL sale null (Payload la calcula con él).
        media: {
          url: true,
          filename: true,
          _objectKey: true,
          alt: true,
          width: true,
          height: true,
          focalX: true,
          focalY: true,
        },
      },
    });
    return docs;
  },
  ["categorias-usada", CLAVE_DESPLIEGUE],
  { tags: [ETIQUETAS_DATOS.usados] },
);

/** «Mostrar en la web» desmarcada: la categoría no existe para el público (se queda en el panel). */
export const categoriaUsadaVisible = (c: { mostrarEnWeb?: boolean | null }) =>
  c.mostrarEnWeb !== false;

/**
 * Las categorías de usada VISIBLES. Las ocultas (`mostrarEnWeb`, 2026-10-20) no
 * salen en ninguna parte ni dan página: `getCategoriaUsadaPorSlug` las trata
 * como inexistentes. El inventario las lee SIN filtrar para resolver sus
 * referencias y después descarta las unidades de una oculta.
 */
export const getCategoriasUsada = cache(async () =>
  (await categoriasUsadaEnCache()).filter(categoriaUsadaVisible),
);

export const getCategoriaUsadaPorSlug = cache(
  async (slug: string): Promise<CategoriasUsada | null> =>
    (await getCategoriasUsada()).find((c) => c.slug === slug) ?? null,
);

const marcasUsadaEnCache = unstable_cache(
  async (): Promise<MarcasUsada[]> => {
    const payload = await getPayload({ config });
    // `depth: 1` con `populate` acotado: de la marca de nueva y de la de
    // repuestos solo hace falta la dirección para enlazarlas, y del logo, lo
    // que pinta `next/image`.
    const { docs } = await payload.find({
      collection: "marcas-usada",
      depth: 1,
      limit: 0,
      // En el orden del panel (arrastrando, 2026-11-19; el inicial, por nombre).
      sort: ordenDe("marcas-usada"),
      populate: {
        // `mostrarEnWeb`: una marca de nueva oculta no se enlaza (`marcaVisible`); con
        // `enlaceExterno`, tampoco: no tiene página (`tienePaginaPropia`).
        "marcas-maquinaria": { slug: true, nombre: true, mostrarEnWeb: true, enlaceExterno: true },
        marcas: { slug: true, nombre: true },
        // `filename` hace falta: sin él, la URL del logo sale null (Payload la calcula con él).
        media: {
          url: true,
          filename: true,
          _objectKey: true,
          alt: true,
          width: true,
          height: true,
        },
      },
    });
    return docs;
  },
  ["marcas-usada", CLAVE_DESPLIEGUE],
  { tags: [ETIQUETAS_DATOS.usados] },
);

/** Las marcas de usada (paso b del marketplace), en el orden del panel. */
export const getMarcasUsada = cache(() => marcasUsadaEnCache());

export const getMarcaUsadaPorSlug = cache(
  async (slug: string): Promise<MarcasUsada | null> =>
    (await getMarcasUsada()).find((m) => m.slug === slug) ?? null,
);

/** La primera foto de una unidad, lo justo para la tarjeta. */
export type FotoDeTarjeta = Pick<
  Media,
  "id" | "url" | "alt" | "width" | "height" | "focalX" | "focalY"
>;

/** Una unidad usada DISPONIBLE, con lo que pintan la tarjeta y los filtros. */
export type UnidadUsada = UnidadFiltrable & {
  nombre: string;
  /** Dirección web de la unidad (su página); `null` si aún no la tiene. */
  slug: string | null;
  updatedAt: string;
  categoria: number;
  marcaUsada: number | null;
  modelo?: string | null;
  ubicacion?: string | null;
  descripcion?: string | null;
  /** Solo aditamentos (2026-10-23): se pintan con `camposDeAditamento`. */
  serial?: string | null;
  descripcionCorta?: string | null;
  foto: FotoDeTarjeta | null;
};

/**
 * TODAS las unidades usadas DISPONIBLES (las vendidas no se listan), con su
 * primera foto ya resuelta. Dos consultas por entrada de caché, no por
 * petición: el listado filtra, cuenta, ordena y pagina en memoria
 * (`src/lib/filtros/`). Con ~150 unidades (y ~500 previstas) la entrada
 * sigue muy por debajo del límite de la caché de datos.
 *
 * Solo la primera foto: `depth: 1` traía todas (1.247 registros de `Media`
 * para pintar 113 tarjetas, `src/lib/usados/primeraImagen.ts`).
 */
const inventarioUsadosEnCache = unstable_cache(
  async (): Promise<UnidadUsada[]> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "equipos-usados",
      where: conProductoVisible({ disponible: { equals: true } }),
      depth: 0,
      limit: 0,
      pagination: false,
      select: {
        nombre: true,
        slug: true,
        updatedAt: true,
        createdAt: true,
        fechaPublicacion: true,
        categoria: true,
        marcaUsada: true,
        marca: true,
        modelo: true,
        anio: true,
        horometro: true,
        pesoOperativo: true,
        ubicacion: true,
        descripcion: true,
        serial: true,
        descripcionCorta: true,
        imagenes: true,
      },
    });
    const ids = idsDePrimeraImagen(docs);
    const fotos = ids.length
      ? (
          await payload.find({
            collection: "media",
            where: { id: { in: ids } },
            depth: 0,
            limit: 0,
            pagination: false,
            // Con `select`, la URL de la foto sale null si no se pide `filename`
            // (Payload la calcula con él): las tarjetas se quedaban sin foto.
            select: {
              url: true,
              filename: true,
              _objectKey: true,
              alt: true,
              width: true,
              height: true,
              focalX: true,
              focalY: true,
            },
          })
        ).docs
      : [];
    const porId = new Map(fotos.map((f) => [f.id, f]));
    const [categorias, marcas] = await Promise.all([
      categoriasUsadaEnCache(),
      marcasUsadaEnCache(),
    ]);
    const ref = (d: { slug: string; nombre: string } | undefined) =>
      d ? { slug: d.slug, nombre: d.nombre } : null;
    const categoriaPorId = new Map(categorias.map((c) => [c.id, c]));
    const marcaPorId = new Map(marcas.map((m) => [m.id, m]));
    const idRel = (v: unknown): number | null =>
      typeof v === "number"
        ? v
        : v && typeof v === "object" && "id" in v
          ? (v as { id: number }).id
          : null;
    return docs
      .filter((u) => {
        const c = categoriaPorId.get(idRel(u.categoria)!);
        return !c || categoriaUsadaVisible(c);
      })
      .map((u) => {
        const categoriaId = idRel(u.categoria)!;
        const marcaId = idRel(u.marcaUsada);
        const primera = Array.isArray(u.imagenes) ? u.imagenes[0] : null;
        const idFoto = primera == null ? null : typeof primera === "object" ? primera.id : primera;
        const foto = idFoto == null ? undefined : porId.get(idFoto);
        return {
          id: u.id,
          nombre: u.nombre,
          slug: u.slug ?? null,
          updatedAt: u.updatedAt,
          fechaPublicacion: u.fechaPublicacion ?? u.createdAt,
          categoria: categoriaId,
          categoriaRef: ref(categoriaPorId.get(categoriaId)),
          marcaUsada: marcaId,
          marcaRef: marcaId === null ? null : ref(marcaPorId.get(marcaId)),
          marca: u.marca,
          modelo: u.modelo,
          anio: u.anio,
          horometro: u.horometro,
          pesoOperativo: u.pesoOperativo,
          ubicacion: u.ubicacion,
          descripcion: u.descripcion,
          serial: u.serial,
          descripcionCorta: u.descripcionCorta,
          foto: foto
            ? {
                id: foto.id,
                url: foto.url,
                alt: foto.alt,
                width: foto.width,
                height: foto.height,
                focalX: foto.focalX,
                focalY: foto.focalY,
              }
            : null,
        };
      });
  },
  ["inventario-usados", CLAVE_DESPLIEGUE],
  { tags: [ETIQUETAS_DATOS.usados] },
);

export const getInventarioUsados = cache(() => inventarioUsadosEnCache());

/** Las unidades disponibles de una marca. */
export const getUnidadesDeMarcaUsada = cache(async (marcaId: number): Promise<UnidadUsada[]> =>
  (await getInventarioUsados()).filter((u) => u.marcaUsada === marcaId),
);

/** Las unidades disponibles de una categoría. */
export const getUnidadesDeCategoriaUsada = cache(
  async (categoriaId: number): Promise<UnidadUsada[]> =>
    (await getInventarioUsados()).filter((u) => u.categoria === categoriaId),
);

// --- Listado de nueva («Categoría secundaria» de ux-9) -----------------------
/*
 * El índice de nueva y sus categorías se pintan en cada petición (leen los
 * filtros de la URL, como usados), así que sus datos van en la caché de datos
 * con la etiqueta `datos:nueva`, que invalidan los ganchos de
 * `equipos-nuevos`, `marcas-maquinaria`, `tipos-maquinaria` y
 * `categorias-maquinaria` (`src/lib/cacheDatos.ts`).
 */

/** Un equipo nuevo del listado: lo que pintan sus tarjetas y sugerencias. */
export type EquipoNuevoListado = {
  id: number;
  nombre: string;
  /** Código del fabricante («ZX75US-7»). */
  codigo?: string | null;
  marcaRef: { slug: string; nombre: string } | null;
  tipoRef: { slug: string; nombre: string } | null;
  /** Peso operativo en KILOGRAMOS (`pesoOperativoKg`, #136). */
  pesoKg?: number | null;
  /** Su puesto en el listado (el orden de cada tipo, arrastrando en su ficha). */
  orden?: number;
  slug: string;
  /** La ficha, con su barra final. */
  href: string;
  tipoId: number;
  foto: FotoDeTarjeta | null;
  /** El logo de la marca, que va sobre la foto (se resuelve con `logoDeMarca` al pintar). */
  logo: FotoDeTarjeta | null;
  /** «Pintar el logo en oscuro en el menú» de la marca. */
  logoOscuro: boolean;
  /** Los tres datos de la tarjeta, tal como los escribe la ficha técnica. */
  datos: { peso: string | null; potencia: string | null; motor: string | null };
  /** El PDF de la ficha técnica, si lo hay. */
  pdf: string | null;
};

/** La fila de la ficha técnica que corresponde a un dato de la tarjeta. */
export function datoDeFicha(
  filas: { etiqueta?: string | null; valor?: string | null }[] | null | undefined,
  patron: RegExp,
): string | null {
  const fila = (filas ?? []).find((f) => f.etiqueta && patron.test(f.etiqueta));
  return fila?.valor?.trim() || null;
}

const PATRONES_TARJETA = {
  peso: /^peso\s+(operativo|operacional|de\s+operaci[oó]n|en\s+funcionamiento)/i,
  potencia: /potencia/i,
  motor: /^motor\b/i,
};

type CategoriaNueva = Pick<
  CategoriasMaquinaria,
  "id" | "slug" | "nombre" | "descripcion" | "seo"
> & {
  tipos: number[];
  /** «Imagen de la tarjeta» de la categoría (índice de tipos), o null. */
  foto: FotoDeTarjeta | null;
};

/**
 * Un tipo con «Pestaña en el índice de maquinaria nueva» y con equipos (2026-10-17). Desde el
 * 2026-10-22, una tarjeta del índice de tipos: con su id y la «Imagen de la tarjeta» del tipo.
 */
export type PestanaDeTipoNueva = {
  id: number;
  nombre: string;
  href: string;
  foto: FotoDeTarjeta | null;
  /** Él y, si es un «paraguas» (Pavimentadoras de Dynapac), los tipos que agrupa. */
  tipos: number[];
};

const listadoNuevaEnCache = unstable_cache(
  async (): Promise<{
    equipos: EquipoNuevoListado[];
    categorias: CategoriaNueva[];
    pestanasTipos: PestanaDeTipoNueva[];
  }> => {
    const payload = await getPayload({ config });
    const [equipos, marcas, tipos, categorias] = await Promise.all([
      payload.find({
        collection: "equipos-nuevos",
        // En el orden del panel de cada tipo (`orden`, más abajo): lo usan las sugerencias de la
        // página de una categoría de usados vacía. Los de marcas ocultas tampoco.
        where: conEquipoVisible(),
        sort: ordenDe("equipos-nuevos"),
        depth: 0,
        limit: 0,
        pagination: false,
        select: {
          nombre: true,
          slug: true,
          marca: true,
          tipo: true,
          codigo: true,
          pesoOperativoKg: true,
          imagenes: true,
          fichaTecnica: true,
          fichaTecnicaPdf: true,
        },
      }),
      payload.find({
        collection: "marcas-maquinaria",
        where: MARCA_VISIBLE,
        depth: 0,
        limit: 0,
        pagination: false,
        // orden-libre: un índice por id (opciones de los filtros y tarjetas).
        select: { slug: true, nombre: true, logo: true, logoOscuroEnMenu: true },
      }),
      payload.find({
        collection: "tipos-maquinaria",
        where: DE_MARCA_VISIBLE,
        depth: 0,
        limit: 0,
        pagination: false,
        // El orden del panel de cada marca (los tipos sueltos del índice de tipos; hoy ninguno).
        sort: ordenDe("tipos-maquinaria"),
        select: {
          slug: true,
          nombre: true,
          marca: true,
          pestanaIndiceNueva: true,
          imagen: true,
          subtipos: true,
        },
      }),
      payload.find({
        collection: "categorias-maquinaria",
        depth: 0,
        limit: 0,
        pagination: false,
        // En el orden del panel (arrastrando, `orderable`, 2026-11-09).
        sort: ordenDe("categorias-maquinaria"),
        select: {
          slug: true,
          nombre: true,
          descripcion: true,
          seo: true,
          tiposIncluidos: true,
          imagen: true,
        },
      }),
    ]);
    const idRel = (v: unknown): number | null =>
      typeof v === "number"
        ? v
        : v && typeof v === "object" && "id" in v
          ? (v as { id: number }).id
          : null;

    // Solo las fotos que se pintan: la primera de cada equipo, los logos y las de los tipos.
    const idsFotos = new Set<number>(idsDePrimeraImagen(equipos.docs));
    for (const m of marcas.docs) {
      const id = idRel(m.logo);
      if (id !== null) idsFotos.add(id);
    }
    // Y la «Imagen de la tarjeta» de los tipos con pestaña (índice de tipos, 2026-10-22).
    for (const t of tipos.docs) {
      const id = t.pestanaIndiceNueva ? idRel(t.imagen) : null;
      if (id !== null) idsFotos.add(id);
    }
    // Y la de las categorías (índice de tipos, 2026-10-23).
    for (const c of categorias.docs) {
      const id = idRel(c.imagen);
      if (id !== null) idsFotos.add(id);
    }
    const idsPdf = [
      ...new Set(equipos.docs.map((e) => idRel(e.fichaTecnicaPdf)).filter((x) => x !== null)),
    ];
    const [fotos, pdfs] = await Promise.all([
      idsFotos.size
        ? payload.find({
            collection: "media",
            where: { id: { in: [...idsFotos] } },
            depth: 0,
            limit: 0,
            pagination: false,
            // Con `select`, la URL de un fichero sale null si no se pide `filename`
            // (Payload la calcula con él).
            select: {
              url: true,
              filename: true,
              _objectKey: true,
              alt: true,
              width: true,
              height: true,
              focalX: true,
              focalY: true,
            },
          })
        : Promise.resolve({ docs: [] as Media[] }),
      idsPdf.length
        ? payload.find({
            collection: "documentos",
            where: { id: { in: idsPdf } },
            depth: 0,
            limit: 0,
            pagination: false,
            select: { url: true, filename: true, _objectKey: true },
          })
        : Promise.resolve({ docs: [] as { id: number; url?: string | null }[] }),
    ]);
    const foto = (id: number | null): FotoDeTarjeta | null => {
      const f = id === null ? undefined : fotos.docs.find((x) => x.id === id);
      return f
        ? {
            id: f.id,
            url: f.url,
            alt: f.alt,
            width: f.width,
            height: f.height,
            focalX: f.focalX,
            focalY: f.focalY,
          }
        : null;
    };
    const pdfPorId = new Map(pdfs.docs.map((d) => [d.id, d.url ?? null]));
    const marcaPorId = new Map(marcas.docs.map((m) => [m.id, m]));
    const tipoPorId = new Map(tipos.docs.map((t) => [t.id, t]));

    const lista: EquipoNuevoListado[] = [];
    for (const [orden, e] of equipos.docs.entries()) {
      const marca = marcaPorId.get(idRel(e.marca) ?? -1);
      const tipo = tipoPorId.get(idRel(e.tipo) ?? -1);
      if (!marca || !tipo) continue; // sin marca o tipo no hay URL de la ficha
      const primera = Array.isArray(e.imagenes) ? e.imagenes[0] : null;
      lista.push({
        id: e.id,
        nombre: e.nombre,
        slug: e.slug,
        href: `${rutas.equipoNuevo(marca.slug, tipo.slug, e.slug)}/`,
        codigo: e.codigo,
        marcaRef: { slug: marca.slug, nombre: marca.nombre },
        tipoRef: { slug: tipo.slug, nombre: tipo.nombre },
        tipoId: tipo.id,
        orden,
        pesoKg: e.pesoOperativoKg ?? null,
        foto: foto(primera == null ? null : idRel(primera)),
        logo: foto(idRel(marca.logo)),
        logoOscuro: marca.logoOscuroEnMenu === true,
        datos: {
          peso: datoDeFicha(e.fichaTecnica, PATRONES_TARJETA.peso),
          potencia: datoDeFicha(e.fichaTecnica, PATRONES_TARJETA.potencia),
          motor: datoDeFicha(e.fichaTecnica, PATRONES_TARJETA.motor),
        },
        pdf: pdfPorId.get(idRel(e.fichaTecnicaPdf) ?? -1) ?? null,
      });
    }
    return {
      equipos: lista,
      categorias: categorias.docs.map((c) => ({
        id: c.id,
        slug: c.slug,
        nombre: c.nombre,
        descripcion: c.descripcion,
        seo: c.seo,
        foto: foto(idRel(c.imagen)),
        // Sin los tipos de marcas ocultas (`tipoPorId` ya no los tiene).
        tipos: (c.tiposIncluidos ?? [])
          .map(idRel)
          .filter((x): x is number => x !== null && tipoPorId.has(x)),
      })),
      // Pestañas de tipo del índice: los marcados en el panel que tienen equipos (un «paraguas»,
      // los de los tipos que agrupa: índice de tipos, 2026-10-22).
      pestanasTipos: tipos.docs
        .filter((t) => t.pestanaIndiceNueva)
        .flatMap((t) => {
          const marca = marcaPorId.get(idRel(t.marca) ?? -1);
          const ids = [t.id, ...(t.subtipos ?? []).map(idRel).filter((x) => x !== null)];
          if (!marca || !lista.some((e) => ids.includes(e.tipoId))) return [];
          return [
            {
              id: t.id,
              nombre: t.nombre,
              href: `${rutas.tipoMaquinaria(marca.slug, t.slug)}/`,
              foto: foto(idRel(t.imagen)),
              tipos: ids,
            },
          ];
        }),
    };
  },
  ["listado-nueva", CLAVE_DESPLIEGUE],
  { tags: [ETIQUETAS_DATOS.nueva] },
);

export const getListadoNueva = cache(() => listadoNuevaEnCache());

/** Los equipos de una categoría de nueva: los de los tipos que incluye. */
export const getCategoriaNuevaConEquipos = cache(async (slug: string) => {
  const { equipos, categorias } = await getListadoNueva();
  const categoria = categorias.find((c) => c.slug === slug);
  if (!categoria) return null;
  const tipos = new Set(categoria.tipos);
  return { categoria, equipos: equipos.filter((e) => tipos.has(e.tipoId)) };
});

// --- Portada (fase D: secciones 2 y 3 de ux-9) --------------------------------
/**
 * Las marcas de nueva VISIBLES para «Maquinaria pesada nueva» de la portada (diseño del cliente,
 * 2026-10-27): todas menos la de aditamentos (no es una marca de máquinas), por «Posición en la
 * portada» y, sin ella, al final por nombre. Desde el diseño v2 (2026-11-08) TAMBIÉN las que no
 * tienen página propia («Enlace externo», LiuGong): su tarjeta lleva a su distribuidor. `depth: 1`
 * trae el logo, la máquina y el distribuidor de «Tarjeta en la portada» y las fotos de respaldo.
 */
export const getMarcasDePortada = cache(async (): Promise<MarcasMaquinaria[]> => {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "marcas-maquinaria",
    where: {
      and: [{ disenoPagina: { not_equals: "aditamentos" } }, MARCA_VISIBLE],
    },
    depth: 1,
    limit: 0,
    // orden-libre: la portada tiene su propio «Orden en la portada».
    sort: ["ordenPortada", "nombre"],
  });
  return docs;
});

/**
 * Una unidad usada por su dirección web DENTRO de su categoría, con lo que
 * pinta su página (fotos, PDF y marca ya poblados). Trae también las no
 * disponibles: la página las redirige a su categoría en vez de dar 404. Solo
 * una combinación categoría + unidad que no existe da `null`.
 */
/**
 * Una unidad usada por su id, con su categoría, para la VISTA PREVIA EN VIVO del panel
 * (`/vista-previa/equipos-usados/<id>/`, solo con sesión del personal: la comprueba la página).
 * Trae también la oculta y la vendida: el editor las previsualiza igual.
 */
export const getUnidadUsadaVistaPrevia = cache(
  async (id: number): Promise<{ unidad: EquiposUsado; categoria: CategoriasUsada } | null> => {
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "equipos-usados",
      // producto-oculto-ok: vista previa del panel, solo con sesión.
      where: { id: { equals: id } },
      depth: 1,
      limit: 1,
    });
    const unidad = docs[0];
    const categoria = unidad?.categoria;
    return unidad && categoria && typeof categoria === "object" ? { unidad, categoria } : null;
  },
);

export const getUnidadUsadaPorSlug = cache(
  async (
    categoriaSlug: string,
    slug: string,
  ): Promise<{ unidad: EquiposUsado; categoria: CategoriasUsada } | null> => {
    const categoria = await getCategoriaUsadaPorSlug(categoriaSlug);
    if (!categoria) return null;
    const payload = await getPayload({ config });
    const { docs } = await payload.find({
      collection: "equipos-usados",
      // Trae también la oculta y la vendida (producto-oculto-ok): la página las redirige.
      where: { and: [{ categoria: { equals: categoria.id } }, { slug: { equals: slug } }] },
      depth: 1,
      limit: 1,
    });
    const unidad = docs[0];
    return unidad ? { unidad, categoria } : null;
  },
);
