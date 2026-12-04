import { IconHelpCircle } from "@tabler/icons-react";
import Link from "next/link";
import type { Payload } from "payload";

import { cargarManual, rutaDeAyuda } from "@/lib/ayuda/manual";

/**
 * «¿CÓMO SE USA?» (tanda 31, T7): en la cabecera de cada lista y cada ficha de una colección o
 * un global (`admin.components.actions`), el enlace a su apartado del manual, según el comentario
 * `<!-- ayuda: slug -->` de D. Sin apartado (o sin manual), no se pinta.
 */
export default async function ComoSeUsa({
  collectionSlug,
  globalSlug,
  payload,
}: {
  collectionSlug?: string;
  globalSlug?: string;
  payload: Payload;
}) {
  const slug = collectionSlug ?? globalSlug;
  if (!slug) return null;
  const manual = await cargarManual();
  const destino = manual?.ayuda[slug];
  if (!destino) return null;
  return (
    <Link
      className="pq-como-se-usa"
      title="¿Cómo se usa?"
      href={rutaDeAyuda(payload.config.routes.admin, destino.capitulo, destino.ancla)}
      prefetch={false}
    >
      <IconHelpCircle aria-hidden="true" size={16} />
      {/* En móvil solo el icono (el texto queda para lectores de pantalla): `custom.scss`. */}
      <span className="pq-como-se-usa__texto">¿Cómo se usa?</span>
    </Link>
  );
}
