import { DefaultTemplate } from "@payloadcms/next/templates";
import { Gutter } from "@payloadcms/ui";
import { IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";

import { buscarEnManual } from "@/lib/ayuda/buscar";
import { cargarManual, rutaDeAyuda } from "@/lib/ayuda/manual";

import { Aviso } from "../aviso/Aviso";
import { Bloques } from "./Bloques";

const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/**
 * «AYUDA» (tanda 31, T7): el manual del panel de D, navegable, en `/admin/ayuda`. Lo lee de
 * `docs/entregables/` (la misma fuente que el PDF y el Word). Para todo el personal con sesión.
 *
 * - Sin parámetros: el índice de capítulos.
 * - `?c=<capítulo>`: ese capítulo, con anterior y siguiente.
 * - `?q=<palabras>`: el buscador (en el servidor; funciona sin JavaScript).
 *
 * Vista NUEVA: se envuelve ella misma en `DefaultTemplate` (menú, cabecera y migas), con `req` y
 * `viewActions` como hace Payload: sin `req`, el menú consultaba sin usuario y daba «Forbidden».
 */
export default async function AyudaDelPanel(props: AdminViewServerProps) {
  const { initPageResult, params, searchParams, viewActions } = props;
  const { req, permissions, visibleEntities, locale } = initPageResult;
  const { payload, user, i18n } = req;
  const adminRoute = payload.config.routes.admin;
  if (!user) redirect(`${adminRoute}/login`);

  const manual = await cargarManual();
  const consulta = primero(searchParams?.q).slice(0, 100).trim();
  const idCapitulo = primero(searchParams?.c);
  const indice = manual?.capitulos.findIndex((c) => c.id === idCapitulo) ?? -1;
  const capitulo = indice >= 0 ? manual?.capitulos[indice] : undefined;
  const resultados = manual && consulta ? buscarEnManual(manual.apartados, consulta) : [];
  const anterior = indice > 0 ? manual?.capitulos[indice - 1] : undefined;
  const siguiente = indice >= 0 ? manual?.capitulos[indice + 1] : undefined;

  return (
    <DefaultTemplate
      i18n={i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={user}
      viewActions={viewActions}
      visibleEntities={visibleEntities}
    >
      <Gutter className="pq-ayuda">
        {!manual ? (
          <>
            <h1 className="pq-ayuda__titulo">Ayuda</h1>
            <Aviso tono="aviso" titulo="El manual no está disponible">
              <p>No se pudo leer el manual del panel en este despliegue.</p>
            </Aviso>
          </>
        ) : (
          <div className="pq-ayuda__cuerpo">
            <nav aria-label="Capítulos del manual" className="pq-ayuda__indice">
              <form
                action={rutaDeAyuda(adminRoute)}
                className="pq-ayuda__buscar"
                method="get"
                role="search"
              >
                <label htmlFor="pq-ayuda-q">Buscar en la ayuda</label>
                <div className="pq-ayuda__caja">
                  <input defaultValue={consulta} id="pq-ayuda-q" name="q" type="search" />
                  <button aria-label="Buscar" type="submit">
                    <IconSearch aria-hidden="true" size={16} />
                  </button>
                </div>
              </form>
              <details className="pq-ayuda__capitulos" open>
                <summary>Capítulos</summary>
                <ol>
                  {manual.capitulos.map((c) => (
                    <li key={c.id}>
                      <Link
                        aria-current={c.id === capitulo?.id ? "page" : undefined}
                        href={rutaDeAyuda(adminRoute, c.id)}
                        prefetch={false}
                      >
                        {c.titulo}
                      </Link>
                    </li>
                  ))}
                </ol>
              </details>
            </nav>

            <article className="pq-ayuda__contenido">
              {consulta ? (
                <>
                  <h1 className="pq-ayuda__titulo">Resultados para «{consulta}»</h1>
                  <p aria-live="polite" className="pq-ayuda__nota-busqueda" role="status">
                    {resultados.length === 0
                      ? "No hay apartados con todas esas palabras. Prueba con menos o con otras."
                      : `${resultados.length} ${resultados.length === 1 ? "apartado" : "apartados"}.`}
                  </p>
                  <ol className="pq-ayuda__resultados">
                    {resultados.map((r) => (
                      <li key={`${r.capitulo}#${r.ancla}`}>
                        <Link href={rutaDeAyuda(adminRoute, r.capitulo, r.ancla)} prefetch={false}>
                          {r.titulo}
                        </Link>
                        <span className="pq-ayuda__en"> · {r.capituloTitulo}</span>
                        <p>{r.fragmento}</p>
                      </li>
                    ))}
                  </ol>
                </>
              ) : capitulo ? (
                <>
                  <Bloques adminRoute={adminRoute} bloques={capitulo.bloques} />
                  <nav aria-label="Capítulos vecinos" className="pq-ayuda__vecinos">
                    {anterior ? (
                      <Link href={rutaDeAyuda(adminRoute, anterior.id)} prefetch={false}>
                        ← {anterior.titulo}
                      </Link>
                    ) : (
                      <span />
                    )}
                    {siguiente ? (
                      <Link href={rutaDeAyuda(adminRoute, siguiente.id)} prefetch={false}>
                        {siguiente.titulo} →
                      </Link>
                    ) : null}
                  </nav>
                </>
              ) : (
                <>
                  <h1 className="pq-ayuda__titulo">{manual.titulo}</h1>
                  <p>
                    Elige un capítulo o busca lo que necesitas. En cada lista y cada ficha del
                    panel, «¿Cómo se usa?» te trae directamente a su apartado.
                  </p>
                </>
              )}
            </article>
          </div>
        )}
      </Gutter>
    </DefaultTemplate>
  );
}
