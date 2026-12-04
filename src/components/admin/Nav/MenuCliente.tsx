"use client";

import { IconArrowsSort } from "@tabler/icons-react";
import { Link, useNav, usePreferences } from "@payloadcms/ui";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

import { entradaActiva } from "@/lib/panel/menu";
import {
  aplicarOrdenMenu,
  CLAVE_ORDEN_MENU,
  esOrdenPorDefecto,
  ordenDe,
  type OrdenMenu,
} from "@/lib/panel/ordenMenu";

import { GrupoNav } from "./GrupoNav";
import { TAMANO_ICONO } from "./iconos";
import { OrdenarMenu } from "./OrdenarMenu";

export type EntradaMenu = {
  /** Única en el menú (una colección puede salir dos veces: su lista y una entrada directa). */
  clave: string;
  href: string;
  id: string;
  label: string;
  /** Un número junto al nombre (las solicitudes nuevas). */
  contador?: number;
};

export type GrupoMenu = {
  abierto: boolean;
  entradas: EntradaMenu[];
  nombre: string;
};

/**
 * Lista de grupos y entradas del menú. Es la parte de cliente porque necesita la
 * ruta actual (`usePathname`) para marcar la página activa.
 *
 * Réplica deliberada de `DefaultNavClient` de Payload 3.88 en tres puntos, que
 * son los que se perderían al reemplazar el menú:
 *
 * 1. **Página activa:** misma comprobación que Payload
 *    (`startsWith` + siguiente carácter «/» o ninguno), para que
 *    `/collections/marcas` no se active estando en `/collections/marcas-lubricante`; y, desde
 *    las entradas directas (2026-11-18), una sola: la de href más largo (`entradaActiva`).
 * 2. **La barra indicadora** (`nav__link-indicator`) se pinta en la entrada
 *    activa: es lo que distingue la página actual del hover (docs/design-tokens.md,
 *    fase 3).
 * 3. **La entrada de la página actual NO es un enlace**, igual que en Payload: es
 *    un `div`. Un enlace a la página en la que ya estás es ruido para quien
 *    navega con teclado o lector.
 *
 * Las etiquetas y los enlaces llegan hechos del servidor (`Nav`), así que aquí no hace falta
 * `getTranslation` ni `formatAdminURL`.
 */
export function MenuCliente({
  grupos: porDefecto,
  ordenGuardado,
}: {
  grupos: GrupoMenu[];
  ordenGuardado: OrdenMenu | null;
}) {
  const pathname = usePathname();
  const { navOpen } = useNav();
  const { setPreference } = usePreferences();
  // Orden propio de este usuario (tanda 29 t4, `ordenMenu.ts`), sobre el por defecto de `menu.ts`.
  const [orden, setOrden] = useState<OrdenMenu | null>(ordenGuardado);
  const [ordenando, setOrdenando] = useState(false);
  const botonOrdenar = useRef<HTMLButtonElement>(null);
  const grupos = aplicarOrdenMenu(porDefecto, orden);
  const activa = entradaActiva(
    pathname,
    grupos.flatMap((g) => g.entradas),
  );

  if (ordenando) {
    return (
      <OrdenarMenu
        alCambiar={(nuevos) => {
          const nuevo = ordenDe(nuevos);
          setOrden(nuevo);
          // Sin `merge`: la preferencia es el orden entero.
          void setPreference(CLAVE_ORDEN_MENU, nuevo);
        }}
        alRestaurar={() => {
          setOrden(null);
          void setPreference(CLAVE_ORDEN_MENU, {});
        }}
        alTerminar={() => {
          setOrdenando(false);
          requestAnimationFrame(() => botonOrdenar.current?.focus());
        }}
        grupos={grupos}
        ordenPropio={!esOrdenPorDefecto(porDefecto, grupos)}
      />
    );
  }

  return (
    <>
      {grupos.map((grupo) => (
        <GrupoNav abierto={grupo.abierto} key={grupo.nombre} nombre={grupo.nombre}>
          {grupo.entradas.map((entrada) => {
            const contenido = (
              <>
                {entrada.clave === activa ? <div className="nav__link-indicator" /> : null}
                <span className="nav__link-label">{entrada.label}</span>
                {entrada.contador ? (
                  <span className="pq-nav-contador">
                    {entrada.contador}
                    <span className="sr-only"> sin atender</span>
                  </span>
                ) : null}
              </>
            );

            if (pathname === entrada.href) {
              return (
                <div className="nav__link" id={entrada.id} key={entrada.clave}>
                  {contenido}
                </div>
              );
            }

            return (
              <Link
                className="nav__link"
                href={entrada.href}
                id={entrada.id}
                key={entrada.clave}
                prefetch={false}
              >
                {contenido}
              </Link>
            );
          })}
        </GrupoNav>
      ))}
      <button
        className="pq-nav-ordenar"
        onClick={() => setOrdenando(true)}
        ref={botonOrdenar}
        tabIndex={!navOpen ? -1 : 0}
        type="button"
      >
        <IconArrowsSort aria-hidden="true" size={TAMANO_ICONO} />
        Ordenar menú
      </button>
    </>
  );
}
