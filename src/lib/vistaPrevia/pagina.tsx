import type { ReactNode } from "react";

import { PaginaConBloques } from "@/components/bloques/PaginaConBloques";
import { PaginaCodigo } from "@/components/html/PaginaCodigo";
import { idsDeVideos, vistaDeBloques } from "@/lib/bloques/desdePayload";
import { getEmpresa } from "@/lib/queries/getSeo";
import { getVideoPorId } from "@/lib/queries/getVideos";
import { turnstileSiteKey } from "@/lib/turnstile";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import type { Pagina } from "@/payload-types";

/**
 * LA PÁGINA EN LA VISTA PREVIA EN VIVO (tanda 27, tarea 4, punto 7): la MISMA componente que la
 * página publicada, con lo que el editor está escribiendo. En modo «Código» el HTML y el CSS se
 * limpian en el servidor también aquí (`HtmlSeguro`), así que se ve lo que de verdad se publicará.
 *
 * Las páginas de bloques se ven con la composición de bloques de siempre; las de plantilla propia
 * (Contáctanos, garantías, Servicio técnico) no tienen vista previa en vivo: se ven publicadas.
 */
export async function paginaEnVivo(pagina: Pagina): Promise<ReactNode> {
  const empresa = await getEmpresa();
  const migas = [
    { nombre: "Inicio", path: "/" },
    { nombre: pagina.titulo || "Página", path: `/${pagina.slug ?? ""}` },
  ];
  const origen = `/${pagina.slug ?? ""}`;

  if (pagina.construccion === "codigo") {
    return (
      <PaginaCodigo
        id={pagina.id}
        titulo={pagina.titulo || "Sin título"}
        mostrarTitulo={pagina.codigo?.mostrarTitulo !== false}
        html={pagina.codigo?.html ?? ""}
        css={pagina.codigo?.css ?? ""}
        migas={migas}
        contexto={{ origen, siteKey: turnstileSiteKey(), whatsapp: empresa.whatsapp || null }}
      />
    );
  }

  if (pagina.bloques?.length) {
    const videos = await Promise.all(idsDeVideos(pagina.bloques).map((id) => getVideoPorId(id)));
    const porId = new Map(videos.flatMap((v) => (v ? [[v.id, v] as const] : [])));
    return (
      <PaginaConBloques
        titulo={pagina.titulo || "Sin título"}
        migas={migas}
        bloques={vistaDeBloques(pagina.bloques, porId)}
        formulario={{
          origen,
          siteKey: turnstileSiteKey(),
          whatsapp: enlaceWhatsApp(empresa.whatsapp),
        }}
        numeroWhatsApp={empresa.whatsapp || null}
      />
    );
  }

  return (
    <main style={{ padding: "48px 16px", maxWidth: 720, margin: "0 auto" }}>
      <h1>{pagina.titulo}</h1>
      <p>
        Esta página usa su plantilla de siempre: la vista previa en vivo está disponible para las
        páginas en modo «Código» o con bloques. Guarda y ábrela en la web para verla.
      </p>
    </main>
  );
}
