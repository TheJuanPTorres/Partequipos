import { DefaultTemplate } from "@payloadcms/next/templates";
import { Gutter } from "@payloadcms/ui";
import { notFound, redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";

import { ALMACEN_EN_USO } from "@/lib/acerca/almacenamiento";
import { cargarPlantillaIncidencia } from "@/lib/acerca/fuentes";
import { estadoDeLosServicios, type Nivel } from "@/lib/acerca/servicios";
import { cargarContactoSoporte } from "@/lib/acerca/soporte";
import { stackDeclarado, versionPublicada } from "@/lib/acerca/version";
import { esAdministrador } from "@/lib/seguridad/acceso";

import { Aviso } from "../aviso/Aviso";
import { ReportarIncidencia } from "./ReportarIncidencia";

/** Para que cada visita lea el estado de los servicios en ese momento. */
export const dynamic = "force-dynamic";

const TONO: Record<Nivel, "exito" | "aviso" | "error"> = {
  ok: "exito",
  aviso: "aviso",
  fallo: "error",
};
const NIVEL: Record<Nivel, string> = { ok: "Funciona", aviso: "Atención", fallo: "Falla" };

const fecha = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

/**
 * «ACERCA DEL SITIO» (tanda 31, T8): `/admin/acerca`, SOLO para el Administrador. El permiso se
 * comprueba AQUÍ, en el servidor (sin sesión, al acceso; con otro rol, 404), no solo ocultando
 * la entrada del menú. Lee en cada visita: versión publicada, stack, estado de la base, del
 * almacén y del correo, el almacén en uso y la plantilla de incidencia. Nunca pinta el valor de
 * una variable de entorno ni un token.
 *
 * Es una vista NUEVA (no sustituye a una de Payload), así que Payload no la envuelve en su
 * plantilla: lo hace ella con `DefaultTemplate` (menú, cabecera y migas).
 */
export default async function AcercaDelSitio(props: AdminViewServerProps) {
  const { initPageResult, params, searchParams, viewActions } = props;
  const { req, permissions, visibleEntities, locale } = initPageResult;
  const { payload, user, i18n } = req;
  if (!user) redirect(`${payload.config.routes.admin}/login`);
  if (!esAdministrador(user)) notFound();

  const [servicios, plantilla, soporte] = await Promise.all([
    estadoDeLosServicios(payload),
    cargarPlantillaIncidencia(),
    cargarContactoSoporte(payload),
  ]);
  const version = versionPublicada();
  const stack = stackDeclarado();
  const textoVersion = `${version.commit ?? "sin commit"} (${version.entorno})`;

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
      <Gutter className="pq-acerca">
        <h1 className="pq-acerca__titulo">Acerca del sitio</h1>
        <p className="pq-acerca__entradilla">
          Datos técnicos del sitio para soporte. Solo los ve el Administrador.
        </p>

        <section aria-labelledby="pq-acerca-version" className="pq-acerca__seccion">
          <h2 id="pq-acerca-version">Versión publicada</h2>
          <dl className="pq-acerca__datos">
            <dt>Entorno</dt>
            <dd>{version.entorno}</dd>
            <dt>Commit</dt>
            <dd>
              {version.commit ? <code>{version.commit}</code> : "No disponible (build local)"}
            </dd>
            <dt>Desplegado</dt>
            <dd>
              {version.fecha ? (
                <time dateTime={version.fecha}>{fecha.format(new Date(version.fecha))}</time>
              ) : (
                "No disponible"
              )}
            </dd>
          </dl>
        </section>

        <section aria-labelledby="pq-acerca-servicios" className="pq-acerca__seccion">
          <h2 id="pq-acerca-servicios">Estado de los servicios</h2>
          <p className="pq-acerca__nota">
            Comprobado al abrir esta página. Recárgala para repetirlo.
          </p>
          <ul className="pq-acerca__servicios">
            {servicios.map((s) => (
              <li key={s.nombre}>
                <Aviso
                  tono={TONO[s.nivel]}
                  titulo={`${s.nombre}: ${NIVEL[s.nivel]}${s.ms !== undefined ? ` · ${s.ms} ms` : ""}`}
                >
                  <p>{s.detalle}</p>
                </Aviso>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="pq-acerca-stack" className="pq-acerca__seccion">
          <h2 id="pq-acerca-stack">Stack y versiones</h2>
          <dl className="pq-acerca__datos">
            <div className="pq-acerca__par">
              <dt>Alojamiento</dt>
              <dd>Vercel</dd>
            </div>
            <div className="pq-acerca__par">
              <dt>Almacén de archivos</dt>
              <dd>{ALMACEN_EN_USO.nombre}</dd>
            </div>
            {stack.map((p) => (
              <div className="pq-acerca__par" key={p.nombre}>
                <dt>{p.nombre}</dt>
                <dd>{p.version}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="pq-acerca-soporte" className="pq-acerca__seccion">
          <h2 id="pq-acerca-soporte">Soporte</h2>
          {soporte ? (
            <dl className="pq-acerca__datos">
              {soporte.correo ? (
                <div className="pq-acerca__par">
                  <dt>Correo</dt>
                  <dd>
                    <a href={`mailto:${soporte.correo}`}>{soporte.correo}</a>
                  </dd>
                </div>
              ) : null}
              {soporte.whatsapp ? (
                <div className="pq-acerca__par">
                  <dt>WhatsApp</dt>
                  <dd>
                    <a href={soporte.whatsapp.href} rel="noopener noreferrer" target="_blank">
                      {soporte.whatsapp.numero}
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : (
            <Aviso tono="info" titulo="Soporte sin configurar">
              <p>
                Escribe el correo y el WhatsApp de soporte en{" "}
                <a href={`${payload.config.routes.admin}/globals/soporte`}>Soporte</a>. Mientras
                tanto, «Reportar incidencia» prepara el texto para copiarlo.
              </p>
            </Aviso>
          )}
          {plantilla ? (
            <ReportarIncidencia
              correoSoporte={soporte?.correo ?? null}
              plantilla={plantilla}
              version={textoVersion}
            />
          ) : (
            <Aviso tono="aviso" titulo="Plantilla de incidencia no disponible">
              <p>No se encontró la plantilla de incidencia del manual.</p>
            </Aviso>
          )}
        </section>
      </Gutter>
    </DefaultTemplate>
  );
}
