"use client";

import { IconChevronDown, type Icon } from "@tabler/icons-react";
import { AnimateHeight, useNav } from "@payloadcms/ui";
import { useState } from "react";

import { idDeGrupo } from "@/lib/panel/menu";

import { TAMANO_ICONO } from "./iconos";

/**
 * Grupo desplegable del menú lateral (con la barra desplegada; plegada, cada grupo es un icono que
 * pinta `MenuCliente`). Sustituye a `NavGroup` de Payload para tener:
 *
 * 1. **Icono del grupo** (Tabler, del sistema de diseño del cliente) y su contador.
 * 2. **`aria-expanded` y `aria-controls`**, que el botón de Payload no lleva.
 * 3. **Acordeón** (tanda 30, T3 v2): el grupo abierto lo decide `MenuCliente` (uno a la vez) y se
 *    guarda por usuario en `pq-menu-grupo`.
 *
 * `AnimateHeight` es el de Payload: al cerrar pone `display: none`, así que los enlaces de un grupo
 * cerrado no se alcanzan con el teclado. Con `estatico` (resultados del buscador) va sin animar.
 */
export function GrupoNav({
  abierto,
  alAlternar,
  children,
  contador,
  contieneActiva,
  estatico = false,
  Icono,
  nombre,
}: {
  abierto: boolean;
  alAlternar: () => void;
  children: React.ReactNode;
  contador?: number;
  contieneActiva: boolean;
  estatico?: boolean;
  Icono: Icon;
  nombre: string;
}) {
  const [animar, setAnimar] = useState(false);
  const { navOpen } = useNav();
  // Sin espacios ni tildes: `aria-controls` es una LISTA de ids separados por espacios.
  const clave = idDeGrupo(nombre);
  const idContenido = `nav-grupo-contenido-${clave}`;

  return (
    <div
      className={["nav-group", `nav-group--${clave}`, !abierto && "nav-group--collapsed"]
        .filter(Boolean)
        .join(" ")}
      id={`nav-group-${clave}`}
    >
      <button
        aria-controls={idContenido}
        aria-expanded={abierto}
        className={`nav-group__toggle nav-group__toggle--${abierto ? "open" : "collapsed"}`}
        data-contiene-activa={contieneActiva ? "true" : undefined}
        data-grupo={nombre}
        data-nav-foco=""
        onClick={() => {
          setAnimar(true);
          alAlternar();
        }}
        tabIndex={!navOpen ? -1 : 0}
        type="button"
      >
        <span className="pq-nav__cuerpo">
          <span className="nav__link-icono">
            <Icono aria-hidden="true" size={TAMANO_ICONO + 2} stroke={1.75} />
          </span>
          <span className="nav-group__label">{nombre}</span>
          {contador ? (
            <span className="pq-nav-contador">
              {contador}
              <span className="sr-only"> sin atender</span>
            </span>
          ) : null}
        </span>
        <span className="nav-group__indicator">
          <IconChevronDown
            aria-hidden="true"
            className={`nav-group__chevron${abierto ? " nav-group__chevron--abierto" : ""}`}
            size={TAMANO_ICONO}
          />
        </span>
      </button>
      {estatico ? (
        <div className="nav-group__content" id={idContenido} hidden={!abierto}>
          {children}
        </div>
      ) : (
        <AnimateHeight duration={animar ? 200 : 0} height={abierto ? "auto" : 0} id={idContenido}>
          <div className="nav-group__content">{children}</div>
        </AnimateHeight>
      )}
    </div>
  );
}
