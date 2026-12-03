import { cache } from "react";
import { unstable_cache } from "next/cache";
import config from "@payload-config";
import { getPayload } from "payload";

import { CLAVE_DESPLIEGUE, ETIQUETAS_DATOS } from "@/lib/cacheDatos";

import { construirMegamenu, type PanelMenu } from "@/lib/megamenu";
import { selectDelMenu } from "@/lib/megamenuCampos";
import {
  conEquipoVisible,
  conProductoVisible,
  DE_MARCA_VISIBLE,
  MARCA_VISIBLE,
} from "@/lib/nueva/visibilidad";
import { ordenDe } from "@/lib/ordenArrastre";

/**
 * Datos del megamenú (`src/lib/megamenu.ts`): doce consultas LIGERAS (con las
 * categorías técnicas, los apartados de cada desplegable del global `cabecera` y las
 * marcas y categorías de lubricante) —solo
 * nombre, slug y marca, `depth: 0`— porque la cabecera va en todas las
 * páginas y esto se ejecuta en cada una al construir el sitio (CLAUDE.md
 * §10.10). Las dos de MARCAS llevan además el logo con `depth: 1` (y las categorías
 * técnicas, su foto), pero de
 * la imagen solo url, ancho y alto (`populate`).
 *
 * En la caché de datos del MARCO (`datos:marco`, `src/lib/cacheDatos.ts`): sin
 * ella, cada visita a una página dinámica repetía las 7 consultas. La
 * invalidan los ganchos de las 6 colecciones (`megamenuHooks.ts`) a través de
 * `revalidarTodoElSitio`.
 */
const megamenuEnCache = unstable_cache(
  async (): Promise<Record<string, PanelMenu>> => {
    const payload = await getPayload({ config });
    const base = { depth: 0, limit: 0, pagination: false, sort: "nombre" } as const;
    // Los campos de cada consulta salen de `CAMPOS_MENU` (`megamenuCampos.ts`), la misma
    // lista con la que el gancho decide si refresca el menú de todo el sitio.
    const conLogo = {
      ...base,
      depth: 1,
      // `filename` hace falta aunque no se pinte: la `url` la calcula un gancho
      // de lectura a partir de él, y sin él sale `null` (medido en el preview).
      populate: {
        media: { url: true, filename: true, _objectKey: true, width: true, height: true },
        // La categoría de la que cuelga una página (Filtros Donaldson): solo su dirección.
        "categorias-tecnicas": { slug: true },
      },
    } as const;

    const [
      marcasMaquinaria,
      tiposMaquinaria,
      categoriasNueva,
      categoriasUsada,
      marcasRepuestos,
      tiposRepuestos,
      equiposNuevos,
      equiposUsados,
      categoriasTecnicas,
      cabecera,
      marcasLubricante,
      categoriasLubricante,
    ] = await Promise.all([
      // Sin las marcas de nueva ocultas, ni sus tipos ni sus equipos (`visibilidad.ts`).
      payload.find({
        collection: "marcas-maquinaria",
        ...conLogo,
        where: MARCA_VISIBLE,
        // En el orden del panel (arrastrando, 2026-11-19), y así salen en el menú.
        sort: ordenDe("marcas-maquinaria"),
        select: selectDelMenu("marcas-maquinaria"),
      }),
      payload.find({
        collection: "tipos-maquinaria",
        ...base,
        where: DE_MARCA_VISIBLE,
        // El orden de cada marca (arrastrando en su ficha): el menú agrupa por marca y lo conserva.
        sort: ordenDe("tipos-maquinaria"),
        // La casilla «Tarjeta en el índice de tipos»: «Por tipo de máquina» del menú (2026-10-22).
        select: selectDelMenu("tipos-maquinaria"),
      }),
      payload.find({
        collection: "categorias-maquinaria",
        ...base,
        // En el orden del panel (arrastrando, `orderable`, 2026-11-09).
        sort: ordenDe("categorias-maquinaria"),
        select: selectDelMenu("categorias-maquinaria"),
      }),
      payload.find({
        collection: "categorias-usada",
        ...base,
        sort: ordenDe("categorias-usada"),
        // Sin las ocultas (`mostrarEnWeb`, 2026-10-20).
        where: { mostrarEnWeb: { not_equals: false } },
        select: selectDelMenu("categorias-usada"),
      }),
      // En el orden del panel (arrastrando, `orderable`, 2026-11-19).
      payload.find({
        collection: "marcas",
        ...conLogo,
        sort: ordenDe("marcas"),
        select: selectDelMenu("marcas"),
      }),
      payload.find({
        collection: "tipos-equipo",
        ...base,
        // En el orden de cada marca (join «Tipos», arrastrando, 2026-11-19).
        sort: ordenDe("tipos-equipo"),
        select: selectDelMenu("tipos-equipo"),
      }),
      // Solo el tipo de cada equipo: el menú no enlaza a los tipos de maquinaria nueva sin equipos.
      payload.find({
        collection: "equipos-nuevos",
        ...base,
        where: conEquipoVisible(),
        // orden-libre: solo el tipo de cada equipo, para saber qué tipos tienen.
        select: { tipo: true },
      }),
      // Solo la categoría de las unidades disponibles: «Sin unidades por ahora» en las vacías.
      payload.find({
        collection: "equipos-usados",
        ...base,
        where: conProductoVisible({ disponible: { equals: true } }),
        select: { categoria: true },
      }),
      // «Repuestos por categoría técnica» (2026-10-20): nombre, dirección, orden y la
      // foto de la tarjeta (de la imagen, solo url y medidas, como los logos).
      payload.find({
        collection: "categorias-tecnicas",
        ...conLogo,
        sort: ordenDe("categorias-tecnicas"),
        select: selectDelMenu("categorias-tecnicas"),
      }),
      // Los apartados de cada desplegable (orden, nombre y «Mostrar»), del global de la cabecera.
      payload.findGlobal({
        slug: "cabecera",
        depth: 0,
        select: { menuMaquinaria: true, menuRepuestos: true, menuLubricantes: true },
      }),
      // «Lubricantes» (2026-10-20): las marcas y sus categorías con su enlace del menú.
      payload.find({
        collection: "marcas-lubricante",
        ...base,
        sort: ordenDe("marcas-lubricante"),
        select: selectDelMenu("marcas-lubricante"),
      }),
      payload.find({
        collection: "categorias-lubricante",
        ...base,
        // El orden de cada marca (arrastrando en su ficha, 2026-11-19).
        sort: ordenDe("categorias-lubricante"),
        select: selectDelMenu("categorias-lubricante"),
      }),
    ]);

    return construirMegamenu({
      marcasMaquinaria: marcasMaquinaria.docs,
      tiposMaquinaria: tiposMaquinaria.docs,
      categoriasNueva: categoriasNueva.docs,
      categoriasUsada: categoriasUsada.docs,
      marcasRepuestos: marcasRepuestos.docs,
      tiposRepuestos: tiposRepuestos.docs,
      equiposNuevos: equiposNuevos.docs,
      equiposUsados: equiposUsados.docs,
      categoriasTecnicas: categoriasTecnicas.docs,
      apartados: {
        maquinaria: cabecera.menuMaquinaria,
        repuestos: cabecera.menuRepuestos,
        lubricantes: cabecera.menuLubricantes,
      },
      marcasLubricante: marcasLubricante.docs,
      categoriasLubricante: categoriasLubricante.docs,
    });
  },
  ["megamenu", CLAVE_DESPLIEGUE],
  { tags: [ETIQUETAS_DATOS.marco] },
);

export const getMegamenu = cache(() => megamenuEnCache());
