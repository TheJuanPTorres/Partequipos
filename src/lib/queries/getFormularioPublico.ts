import config from "@payload-config";
import { cache } from "react";
import { getPayload } from "payload";

import { definicionDeDoc, type DocFormulario } from "@/lib/formulariosPublicos/definicion";
import type { FormularioDef } from "@/lib/formulariosPublicos/tipos";

/**
 * La definición de un formulario del constructor, lista para pintar y validar: por su id o por su
 * dirección (slug). `null` si no existe o está apagado. Lee con la API local (la colección es
 * privada para la API pública). Sin caché propia: la página que lo lleva se refresca cuando se
 * cambia el formulario (`revalidarTodoElSitio` en su gancho), y el servidor lo vuelve a leer al
 * validar cada envío.
 */
export const getFormularioPublico = cache(
  async (id: string | number): Promise<FormularioDef | null> => {
    const payload = await getPayload({ config });
    const clave = String(id).trim();
    if (!clave || clave.length > 80) return null;
    const porId = /^\d{1,12}$/.test(clave);
    const { docs } = await payload.find({
      collection: "formularios",
      where: porId ? { id: { equals: Number(clave) } } : { slug: { equals: clave } },
      depth: 0,
      limit: 1,
    });
    const doc = docs[0];
    return doc ? definicionDeDoc(doc as unknown as DocFormulario) : null;
  },
);
