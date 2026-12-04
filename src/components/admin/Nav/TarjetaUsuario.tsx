"use client";

import { IconLogout, IconSelector, IconUserCircle } from "@tabler/icons-react";
import { Link, useConfig, useTranslation } from "@payloadcms/ui";
import { formatAdminURL } from "payload/shared";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { siguienteFoco } from "@/lib/panel/barraLateral";

import { propsDeGlobo, useBarraLateral } from "./BarraLateral";
import { TAMANO_ICONO } from "./iconos";

/**
 * TARJETA DEL USUARIO al pie del menú (tanda 30, T3 v2): avatar (su foto de perfil o, sin foto,
 * las iniciales), «Hola, <nombre>» y su rol. Al pulsarla abre un menú con «Mi cuenta» (donde se
 * edita el usuario, su foto y el tema del panel) y «Cerrar sesión», con la ruta y la etiqueta de
 * Payload. Plegada, solo el avatar, con el mismo menú.
 *
 * Menú accesible (patrón «menu button»): `aria-haspopup`, `aria-expanded`, el foco entra en la
 * primera opción, ↑ ↓ Inicio Fin entre opciones, Esc lo cierra y devuelve el foco al botón, Tab o
 * un clic fuera lo cierran. Va en un portal (fijo) porque el menú lateral recorta lo que sobresale.
 */
export function TarjetaUsuario({
  foto,
  iniciales,
  nombre,
  rol,
}: {
  foto: string | null;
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
  const [abierto, setAbierto] = useState<{
    left: number;
    bottom: number;
    minWidth: number;
  } | null>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const idMenu = useId();

  const cerrar = (devolverFoco: boolean) => {
    setAbierto(null);
    if (devolverFoco) requestAnimationFrame(() => botonRef.current?.focus());
  };

  const abrir = () => {
    const r = botonRef.current?.getBoundingClientRect();
    if (!r) return;
    barra.ocultarGlobo();
    setAbierto(
      barra.plegada
        ? { left: r.right + 10, bottom: window.innerHeight - r.bottom, minWidth: 200 }
        : { left: r.left, bottom: window.innerHeight - r.top + 8, minWidth: r.width },
    );
  };

  // Al abrir, el foco a la primera opción; un clic fuera cierra.
  const estaAbierto = abierto !== null;
  useEffect(() => {
    if (!estaAbierto) return;
    requestAnimationFrame(() =>
      menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus(),
    );
    const fuera = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!menuRef.current?.contains(n) && !botonRef.current?.contains(n)) setAbierto(null);
    };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [estaAbierto]);

  const alTeclear = (e: React.KeyboardEvent) => {
    const opciones = [...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cerrar(true);
      return;
    }
    if (e.key === "Tab") {
      cerrar(false);
      return;
    }
    const n = siguienteFoco(
      opciones.indexOf(document.activeElement as HTMLElement),
      opciones.length,
      e.key,
    );
    if (n !== null) {
      e.preventDefault();
      opciones[n]?.focus();
    }
  };

  const avatar = (
    <span aria-hidden="true" className="pq-usuario__avatar">
      {foto ? (
        // La foto viene del Blob a 64 px por el optimizador; un `<img>` basta para 32 px.
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" height={32} src={foto} width={32} />
      ) : (
        iniciales
      )}
    </span>
  );

  return (
    <div className="pq-usuario">
      <button
        aria-controls={estaAbierto ? idMenu : undefined}
        aria-expanded={estaAbierto}
        aria-haspopup="menu"
        aria-label={`Cuenta de ${nombre}, ${rol}`}
        className="pq-usuario__boton"
        onClick={() => (estaAbierto ? cerrar(false) : abrir())}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            abrir();
          }
        }}
        ref={botonRef}
        type="button"
        {...(estaAbierto ? {} : propsDeGlobo(barra, `${nombre} · ${rol}`))}
      >
        <span className="pq-nav__cuerpo">
          {avatar}
          <span aria-hidden="true" className="pq-usuario__datos">
            <span className="pq-usuario__nombre">Hola, {nombre}</span>
            <span className="pq-usuario__rol">{rol}</span>
          </span>
          <IconSelector aria-hidden="true" className="pq-usuario__flecha" size={TAMANO_ICONO} />
        </span>
      </button>
      {abierto
        ? createPortal(
            <div
              aria-label={`Cuenta de ${nombre}`}
              className="pq-usuario__menu"
              id={idMenu}
              onKeyDown={alTeclear}
              ref={menuRef}
              role="menu"
              style={{ left: abierto.left, bottom: abierto.bottom, minWidth: abierto.minWidth }}
            >
              <Link
                className="pq-usuario__opcion"
                href={formatAdminURL({ adminRoute, path: rutaCuenta })}
                onClick={() => cerrar(false)}
                prefetch={false}
                role="menuitem"
                tabIndex={-1}
              >
                <IconUserCircle aria-hidden="true" size={TAMANO_ICONO + 2} stroke={1.75} />
                Mi cuenta
              </Link>
              <Link
                className="pq-usuario__opcion"
                href={formatAdminURL({ adminRoute, path: rutaSalir })}
                prefetch={false}
                role="menuitem"
                tabIndex={-1}
              >
                <IconLogout aria-hidden="true" size={TAMANO_ICONO + 2} stroke={1.75} />
                {salir}
              </Link>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
