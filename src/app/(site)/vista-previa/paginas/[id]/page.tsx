import { METADATA_VISTA_PREVIA, PaginaVistaPreviaServidor } from "../../paginaServidor";

/*
 * Vista previa en vivo de «paginas» (tanda 27, tarea 4): la página en modo «Código» o con bloques,
 * con lo que el editor escribe. Solo con sesión del personal, noindex y fuera del sitemap: lo hace
 * `PaginaVistaPreviaServidor`. También la usa la comprobación de desbordamiento a 390 px del panel.
 */

export const dynamic = "force-dynamic";

export const metadata = METADATA_VISTA_PREVIA;

export default async function VistaPreviaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaginaVistaPreviaServidor coleccion="paginas" id={id} />;
}
