import { almacenDeToken } from "@/lib/blob/almacen";
import { getWidget } from "@/lib/queries/getWidget";
import { cabecerasWidget, documentoWidget, origenAlmacen } from "@/lib/widgets/aislado";

/*
 * DOCUMENTO DE UN WIDGET (tanda 28, tarea 2): `/widget/<dirección de la página>/<nombre>/`.
 * Lo pinta el iframe con `sandbox="allow-scripts"` de `WidgetAislado`. La respuesta lleva su
 * PROPIA CSP (`politicaWidget`, con `sandbox allow-scripts`), `noindex` y nada externo. Ver
 * `src/lib/widgets/aislado.ts`.
 *
 * La CSP del sitio (`next.config.ts`) se envía también en esta ruta: con dos políticas, el
 * navegador aplica las DOS, así que el resultado nunca es más permisivo que la del widget.
 */
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ ruta: string[] }> },
): Promise<Response> {
  const { ruta } = await params;
  const partes = ruta.map((p) => decodeURIComponent(p));
  const nombre = partes.pop();
  const slug = partes.join("/");
  const widget = nombre && slug ? await getWidget(slug, nombre) : null;
  const almacen = origenAlmacen(almacenDeToken(process.env.BLOB_READ_WRITE_TOKEN));
  if (!widget) {
    return new Response("No encontrado", {
      status: 404,
      headers: { ...cabecerasWidget(almacen), "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(documentoWidget(widget, new URL(request.url).origin), {
    status: 200,
    headers: cabecerasWidget(almacen),
  });
}
