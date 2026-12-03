import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";

import { ArticuloPropio } from "@/components/blog/ArticuloPropio";
import { PaginaConBloques } from "@/components/bloques/PaginaConBloques";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { ContactoPagina } from "@/components/indices/ContactoPagina";
import { FormularioSolicitud } from "@/components/forms/FormularioSolicitud";
import { PaginaCodigo } from "@/components/html/PaginaCodigo";
import { widgetsDePagina } from "@/lib/widgets/enPagina";
import { MarcoDePagina } from "@/components/layout/MarcoDePagina";
import { PieSinTarjeta } from "@/components/layout/PieSinTarjeta";
import { RichText } from "@/components/layout/RichText";
import { JsonLd } from "@/components/seo/JsonLd";
import { PaginaPolitica } from "@/components/politica/PaginaPolitica";
import { PlantillaServicioTecnico } from "@/components/servicioTecnico/PlantillaServicioTecnico";
import { idsDeVideos, vistaDeBloques } from "@/lib/bloques/desdePayload";
import { getArticuloPorSlug, getArticulos } from "@/lib/queries/getBlog";
import {
  SLUG_CONTACTO,
  SLUG_PORTADA,
  getPaginaPorSlug,
  getPaginas,
} from "@/lib/queries/getPaginas";
import { canalesDeContacto } from "@/lib/indices/paginasIndice";
import { getPaginasIndice } from "@/lib/queries/getPaginasIndice";
import { getEmpresa, getHorario } from "@/lib/queries/getSeo";
import { getVideoPorId } from "@/lib/queries/getVideos";
import { rutas, SLUGS_CON_RUTA_PROPIA } from "@/lib/routes";
import { metadataDe } from "@/lib/seo/metadata";
import { textoDias, textoHora } from "@/lib/seo/horario";
import { buildBreadcrumbJsonLd } from "@/lib/seo/jsonLd";
import { vistaServicioTecnico } from "@/lib/servicioTecnico/vista";
import { turnstileSiteKey } from "@/lib/turnstile";
import { SLUG_POLITICA_GARANTIA } from "@/lib/politica/animaciones";
import { imagenDeMedia } from "@/lib/utils/relations";
import { enlaceWhatsApp } from "@/lib/whatsapp";
import { METADATA_404 } from "@/lib/seo/noEncontrada";

/**
 * Ruta raíz comodín: sirve DOS cosas distintas.
 *
 *   1. Páginas institucionales y legales (`nosotros`, `contactanos`,
 *      `politica-de-garantia-de-repuestos`, `nosotros/trabaja-con-nosotros`…).
 *   2. Artículos del blog.
 *
 * Ambas viven en `/{slug}/`, en la raíz: el rastreo mide los 51 artículos en
 * profundidad 1, sin prefijo `/blog/`, sin fecha y sin categoría en la ruta
 * (permalink «nombre de la entrada» de WordPress). No es una elección de
 * diseño, es la jerarquía existente, que es intocable (CLAUDE.md §3.3).
 *
 * ═══ ORDEN DE PRECEDENCIA: PÁGINA INSTITUCIONAL PRIMERO, LUEGO ARTÍCULO ═══
 *
 * El orden importa y es deliberado. Las páginas institucionales son estructura
 * del sitio (contacto, legales, quiénes somos) y una colisión que las tapara
 * rompería navegación y enlaces del pie; un artículo tapado «solo» deja de ser
 * accesible. Ante la duda, gana lo más estructural.
 *
 * Dicho eso, **esa colisión no debería poder existir**: el hook
 * `slugUnicoFrenteA` la impide al guardar, en las dos direcciones, tanto desde
 * el panel como desde los scripts de importación. Este orden es la segunda
 * línea de defensa, no la primera.
 *
 * No canibaliza el catálogo: las rutas estáticas y dinámicas declaradas tienen
 * prioridad sobre un comodín, así que `/repuestos-…`, `/noticias/`, `/category/…`
 * y `/admin` siguen resueltas por sus propios segmentos.
 */
type Params = { slug: string[] };

export async function generateStaticParams(): Promise<Params[]> {
  const [paginas, articulos] = await Promise.all([getPaginas(), getArticulos()]);

  return [
    ...paginas
      .filter((p) => p.slug !== SLUG_PORTADA) // la portada la sirve `/`
      // «Trabaja con nosotros» y las demás con ruta propia las sirve su ruta.
      .filter((p) => !SLUGS_CON_RUTA_PROPIA.includes(p.slug))
      .map((p) => ({ slug: p.slug.split("/").filter(Boolean) })),
    // Los artículos son siempre de un solo segmento.
    ...articulos.map((a) => ({ slug: [a.slug] })),
  ];
}

/**
 * Resuelve qué documento sirve esta URL, respetando la precedencia explicada
 * arriba. Devuelve `null` si no hay ninguno, y la ruta responde 404.
 */
async function resolver(clave: string) {
  const pagina = await getPaginaPorSlug(clave);
  if (pagina) return { tipo: "pagina" as const, pagina };

  // Los artículos son de un solo segmento: `a/b` nunca puede serlo.
  if (clave.includes("/")) return null;

  const articulo = await getArticuloPorSlug(clave);
  if (articulo) return { tipo: "articulo" as const, articulo };

  return null;
}

/** Une los segmentos en el slug tal como se guarda en Payload. */
const aSlug = (segs: string[]) => segs.filter(Boolean).join("/");

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const resuelto = await resolver(aSlug(slug));
  // Sin registro, la página termina en la 404: su título y descripción (I3).
  if (!resuelto) return METADATA_404;

  if (resuelto.tipo === "articulo") {
    const { articulo } = resuelto;
    return metadataDe({
      nombre: articulo.titulo,
      path: rutas.articulo(articulo.slug),
      descripcion: articulo.entradilla,
      seo: articulo.seo,
      imageUrl: imagenDeMedia(articulo.imagenDestacada, articulo.titulo)?.url,
      // `article`, no `website`: es lo que distingue una entrada de blog para
      // los agregadores y las tarjetas sociales.
      ogType: "article",
    });
  }

  const { pagina } = resuelto;
  return metadataDe({
    nombre: pagina.titulo,
    path: `/${pagina.slug}`,
    descripcion: pagina.entradilla,
    seo: pagina.seo,
    imageUrl: imagenDeMedia(pagina.seo?.ogImage, pagina.titulo)?.url,
  });
}

/**
 * La página con su marco: si es una página (no un artículo) que oculta la cabecera o el pie del
 * sitio, sus marcadores y la línea mínima del pie (`MarcoDePagina`, tanda 28, tarea 2). Las
 * consultas van memoizadas por petición: resolver dos veces no repite nada.
 */
export default async function PaginaRaizPage({ params }: { params: Promise<Params> }) {
  const cuerpo = await cuerpoDePagina({ params });
  const clave = aSlug((await params).slug);
  const resuelto = await resolver(clave);
  const pagina = resuelto?.tipo === "pagina" && clave !== SLUG_PORTADA ? resuelto.pagina : null;
  if (!pagina || (pagina.mostrarCabecera !== false && pagina.mostrarPie !== false)) return cuerpo;
  return (
    <>
      {cuerpo}
      <MarcoDePagina
        mostrarCabecera={pagina.mostrarCabecera !== false}
        mostrarPie={pagina.mostrarPie !== false}
      />
    </>
  );
}

async function cuerpoDePagina({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const clave = aSlug(slug);

  // La portada vive en `/`; servirla también aquí duplicaría contenido.
  if (clave === SLUG_PORTADA) notFound();

  const resuelto = await resolver(clave);
  if (!resuelto) notFound();

  if (resuelto.tipo === "articulo") {
    // El diseño del artículo que se publica (`ArticuloPropio`, 2026-10-21). El de antes
    // (`ArticuloCuerpo`) y el interruptor que elegía entre los dos se retiraron el 2026-11-18
    // (dirección, limpieza del panel); quedan en git.
    return <ArticuloPropio articulo={resuelto.articulo} />;
  }

  const { pagina } = resuelto;
  const secciones = pagina.secciones ?? [];
  const horario = clave === SLUG_CONTACTO ? await getHorario() : [];
  const empresa = clave === SLUG_CONTACTO ? await getEmpresa() : null;

  const breadcrumbs = [
    { nombre: "Inicio", path: "/" },
    { nombre: pagina.titulo, path: `/${pagina.slug}` },
  ];

  /*
   * PÁGINA EN MODO «CÓDIGO» (tanda 27, tarea 4): su HTML y su CSS propios, limpios y encerrados.
   * Manda sobre los bloques y la plantilla de siempre (que se quedan guardados, sin pintarse).
   */
  if (pagina.construccion === "codigo") {
    const datosEmpresa = await getEmpresa();
    return (
      <PaginaCodigo
        id={pagina.id}
        titulo={pagina.titulo}
        mostrarTitulo={pagina.codigo?.mostrarTitulo !== false}
        html={pagina.codigo?.html ?? ""}
        css={pagina.codigo?.css ?? ""}
        migas={breadcrumbs}
        contexto={{
          origen: `/${pagina.slug}`,
          siteKey: turnstileSiteKey(),
          whatsapp: datosEmpresa.whatsapp || null,
          widgets: widgetsDePagina(pagina.slug, pagina.widgets),
        }}
      />
    );
  }

  /*
   * PÁGINA CON BLOQUES (docs/diseno/decisiones-nosotros.md): migas, bloques y
   * JSON-LD; su «Contenido» y sus «Secciones con ancla» no se pintan. Sin
   * bloques, la plantilla de siempre, sin ningún cambio.
   */
  if (pagina.bloques?.length) {
    const videos = await Promise.all(idsDeVideos(pagina.bloques).map((id) => getVideoPorId(id)));
    const porId = new Map(videos.flatMap((v) => (v ? [[v.id, v] as const] : [])));
    const vistas = vistaDeBloques(pagina.bloques, porId);
    /*
     * DISEÑO «SERVICIO TÉCNICO» (aprobado el 2026-10-19): los mismos bloques,
     * compuestos con su plantilla propia. Migas (solo para lectores) y JSON-LD,
     * como cualquier página con bloques.
     */
    if (pagina.diseno === "servicioTecnico") {
      const datosEmpresa = await getEmpresa();
      return (
        <main>
          <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
          <div className="sr-only focus-within:not-sr-only">
            <Breadcrumbs items={breadcrumbs} />
          </div>
          <PlantillaServicioTecnico
            vista={vistaServicioTecnico(vistas)}
            whatsapp={enlaceWhatsApp(
              datosEmpresa.whatsapp,
              "Hola, necesito un técnico para mi maquinaria.",
            )}
            siteKey={turnstileSiteKey()}
            origen={`/${pagina.slug}`}
          />
        </main>
      );
    }
    // El WhatsApp solo se pide si la página lleva el formulario o un bloque «HTML».
    const conFormulario = vistas.some(
      (b) => b.blockType === "formularioContacto" || b.blockType === "codigoHtml",
    );
    const datosEmpresa = conFormulario ? await getEmpresa() : null;
    return (
      <PaginaConBloques
        titulo={pagina.titulo}
        migas={breadcrumbs}
        bloques={vistas}
        formulario={{
          origen: `/${pagina.slug}`,
          siteKey: turnstileSiteKey(),
          whatsapp: datosEmpresa ? enlaceWhatsApp(datosEmpresa.whatsapp) : undefined,
        }}
        numeroWhatsApp={datosEmpresa?.whatsapp || null}
        widgets={widgetsDePagina(pagina.slug, pagina.widgets)}
      />
    );
  }

  /*
   * /contactanos/: la plantilla «Contáctanos» de Andrés
   * (docs/diseno/decisiones-indices-contacto.md). Los datos de contacto salen del
   * global de la empresa y los textos y fotos, de `paginas-indice`. El pie SÍ
   * pinta su tarjeta roja, como en la plantilla.
   */
  if (clave === SLUG_CONTACTO && empresa) {
    const indice = await getPaginasIndice();
    const c = indice.contacto;
    return (
      <main>
        <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
        <ContactoPagina
          antetitulo={c?.antetitulo?.trim() ?? ""}
          titulo={c?.titulo?.trim() || pagina.titulo}
          tituloCanales={c?.tituloCanales?.trim() ?? ""}
          tituloHorario={c?.tituloHorario?.trim() ?? ""}
          foto={imagenDeMedia(c?.foto, "")}
          decorativa={imagenDeMedia(c?.imagenDecorativa, "")}
          canales={canalesDeContacto(c, empresa)}
          horario={horario}
          formulario={{
            origen: `/${pagina.slug}`,
            siteKey: turnstileSiteKey(),
            whatsapp: enlaceWhatsApp(empresa.whatsapp),
          }}
        />
      </main>
    );
  }

  /*
   * La página de garantías (dirección, 2026-10-23): cabecera baja, títulos de sección y el
   * selector «Garantía · Devolución», con los mismos visores. Las demás, como siempre.
   */
  if (clave === SLUG_POLITICA_GARANTIA) {
    return (
      <PaginaPolitica
        titulo={pagina.titulo}
        entradilla={pagina.entradilla}
        contenido={pagina.contenido}
        secciones={secciones}
        migas={breadcrumbs}
        fondo={imagenDeMedia(pagina.fotoCabecera, "")}
      />
    );
  }

  return (
    // Sin relleno abajo: el aire hasta el pie ya es el común (antes, 40 px de más: 67–91).
    <main className="mx-auto max-w-4xl px-4 pt-10">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      {/* /contactanos/ ya tiene su formulario: el pie no pinta la tarjeta roja. */}
      {clave === SLUG_CONTACTO ? <PieSinTarjeta /> : null}
      <Breadcrumbs items={breadcrumbs} />

      <h1 className="text-3xl font-semibold text-gray-900">{pagina.titulo}</h1>
      {pagina.entradilla ? (
        <p className="mt-3 max-w-2xl text-gray-600">{pagina.entradilla}</p>
      ) : null}

      {pagina.contenido ? (
        <div className="mt-6">
          <RichText data={pagina.contenido} />
        </div>
      ) : null}

      {/* Índice de secciones: hace visibles y navegables las anclas. */}
      {secciones.length > 1 ? (
        <nav
          className="mt-8 rounded-lg border border-gray-200 p-4"
          aria-labelledby="indice-heading"
        >
          <h2 id="indice-heading" className="text-sm font-semibold text-gray-900">
            En esta página
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {secciones.map((seccion) => (
              <li key={seccion.ancla}>
                <a
                  href={`#${seccion.ancla}`}
                  className="text-gray-700 underline hover:text-gray-900"
                >
                  {seccion.titulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {/* Las anclas son secciones de ESTA página, no rutas propias. */}
      {secciones.map((seccion) => (
        <section key={seccion.ancla} id={seccion.ancla} className="mt-10 scroll-mt-8">
          <h2 className="text-xl font-medium text-gray-900">{seccion.titulo}</h2>
          <div className="mt-3">
            <RichText data={seccion.contenido} />
          </div>
        </section>
      ))}

      {/* Horario de atención (global `seo`), solo en /contactanos/. Sin tramos, no se pinta. */}
      {clave === SLUG_CONTACTO && horario.length > 0 ? (
        <section className="mt-10" aria-labelledby="horario-heading">
          <h2 id="horario-heading" className="text-xl font-medium text-gray-900">
            Horario de atención
          </h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-gray-700">
            {horario.map((t) => (
              <Fragment key={`${t.dias.join("-")}-${t.abre}`}>
                <dt className="first-letter:uppercase">{textoDias(t.dias)}</dt>
                <dd>
                  <time dateTime={t.abre}>{textoHora(t.abre)}</time> a{" "}
                  <time dateTime={t.cierra}>{textoHora(t.cierra)}</time>
                </dd>
              </Fragment>
            ))}
          </dl>
        </section>
      ) : null}

      {/*
       * Formulario de contacto. Solo en /contactanos/: es la página que el
       * usuario busca cuando quiere escribirnos, y meterlo en todas las
       * institucionales (garantías, ética…) sería ruido.
       */}
      {clave === SLUG_CONTACTO ? (
        <FormularioSolicitud
          tipo="contacto"
          origen={`/${pagina.slug}`}
          siteKey={turnstileSiteKey()}
          whatsapp={empresa ? enlaceWhatsApp(empresa.whatsapp) : undefined}
          titulo="Escríbenos"
          descripcion="Cuéntanos qué necesitas y te respondemos en horario de oficina."
          textoBoton="Enviar solicitud"
        />
      ) : null}
    </main>
  );
}
