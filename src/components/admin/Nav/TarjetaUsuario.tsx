"use client";

import { IconLogout } from "@tabler/icons-react";
import { Link, useConfig, useTranslation } from "@payloadcms/ui";
import { formatAdminURL } from "payload/shared";

import { propsDeGlobo, useBarraLateral } from "./BarraLateral";
import { TAMANO_ICONO } from "./iconos";

/**
 * TARJETA DEL USUARIO al pie del menú (tanda 30, T3): avatar con las iniciales, nombre y rol. La
 * tarjeta lleva a «Mi cuenta» (donde está el tema del panel) y el botón de al lado cierra la
 * sesión, con la ruta y la etiqueta de Payload (como `Salir.tsx`, al que sustituye en el pie).
 * Plegada, solo el avatar y el botón de salir, cada uno con su globo.
 */
export function TarjetaUsuario({
  iniciales,
  nombre,
  rol,
}: {
  iniciales: string;
  nombre: string;
  rol: string;
}) {
  const barra = useBarraLateral();
  const { t } = useTranslation();
  const {
    config: {
      admin: {
        routes: { account: rutaCuenta, logout: rutaSalir },
      },
      routes: { admin: adminRoute },
    },
  } = useConfig();
  const salir = t("authentication:logOut");

  return (
    <div className="pq-usuario">
      <Link
        aria-label={`Mi cuenta: ${nombre}, ${rol}`}
        className="pq-usuario__cuenta"
        href={formatAdminURL({ adminRoute, path: rutaCuenta })}
        prefetch={false}
        {...propsDeGlobo(barra, `Mi cuenta · ${nombre}`)}
      >
        <span aria-hidden="true" className="pq-usuario__avatar">
          {iniciales}
        </span>
        <span aria-hidden="true" className="pq-usuario__datos">
          <span className="pq-usuario__nombre">{nombre}</span>
          <span className="pq-usuario__rol">{rol}</span>
        </span>
      </Link>
      <Link
        aria-label={salir}
        className="pq-usuario__salir"
        href={formatAdminURL({ adminRoute, path: rutaSalir })}
        prefetch={false}
        {...propsDeGlobo(barra, salir)}
      >
        <IconLogout aria-hidden="true" size={TAMANO_ICONO + 2} />
      </Link>
    </div>
  );
}
