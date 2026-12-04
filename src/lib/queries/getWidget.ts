import config from "@payload-config";
import { getPayload } from "payload";

import { soloPublicado } from "@/lib/borradores";
import { nombreWidgetValido } from "@/lib/widgets/aislado";

export type WidgetPublicado = {
  nombre: string;
  titulo: string;
  html: string;
  css: string;
  js: string;
};

/**
 * Un widget de una página PUBLICADA, por la dirección de la página y el nombre del widget
 * (tanda 28, tarea 2). Sin la página publicada o sin ese widget, `null`: la ruta da 404.
 * Solo lo publicado (`soloPublicado`): un borrador no se sirve por la ruta pública.
 */
export async function getWidget(
  slugPagina: string,
  nombre: string,
): Promise<WidgetPublicado | null> {
  if (!nombreWidgetValido(nombre) || !/^[a-z0-9][a-z0-9/-]{0,199}$/.test(slugPagina)) return null;
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "paginas",
    where: soloPublicado({ slug: { equals: slugPagina } }),
    depth: 0,
    limit: 1,
    select: { widgets: true },
  });
  const w = docs[0]?.widgets?.find((x) => x.nombre === nombre);
  if (!w) return null;
  return {
    nombre: w.nombre,
    titulo: w.titulo,
    html: w.html ?? "",
    css: w.css ?? "",
    js: w.js ?? "",
  };
}
