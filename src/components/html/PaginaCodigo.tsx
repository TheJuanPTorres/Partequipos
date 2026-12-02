import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd, type BreadcrumbItem } from "@/lib/seo/jsonLd";

import { HtmlSeguro, type ContextoHtml } from "./HtmlSeguro";
import estilos from "./paginaCodigo.module.css";

type Props = {
  /** El id de la página: encierra su CSS (`#pt-pagina-<id>`). */
  id: number | string;
  titulo: string;
  /** «Mostrar el título (h1) de la plantilla». Desmarcado, el h1 sigue, solo para lectores. */
  mostrarTitulo: boolean;
  html: string;
  css: string;
  migas: BreadcrumbItem[];
  contexto: ContextoHtml;
};

/**
 * UNA PÁGINA EN MODO «CÓDIGO» (tanda 27, tarea 4): migas (solo para lectores, como las páginas de
 * bloques) y su JSON-LD, UN SOLO `<h1>` —el título de la página; el HTML del editor no puede
 * llevar h1— y el HTML y el CSS propios, limpios y encerrados.
 */
export function PaginaCodigo({ id, titulo, mostrarTitulo, html, css, migas, contexto }: Props) {
  return (
    <main className={estilos.pagina}>
      <JsonLd data={buildBreadcrumbJsonLd(migas)} />
      <div className={`sr-only focus-within:not-sr-only ${estilos.migas}`}>
        <Breadcrumbs items={migas} />
      </div>
      <h1 className={mostrarTitulo ? estilos.titulo : "sr-only"}>{titulo}</h1>
      <HtmlSeguro
        html={html}
        css={css}
        ambito={`pt-pagina-${String(id).replace(/[^\w-]/g, "")}`}
        contexto={contexto}
      />
    </main>
  );
}
