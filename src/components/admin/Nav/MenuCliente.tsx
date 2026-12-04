"use client";

import { IconArrowsSort, IconSearch } from "@tabler/icons-react";
import { Link, useNav, usePreferences } from "@payloadcms/ui";
import { usePathname } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { filtrarMenu, siguienteFoco } from "@/lib/panel/barraLateral";
import {
  entradaActiva,
  idDeGrupo,
  SECCION_CONTENIDO,
  SECCION_SISTEMA,
  seccionDeGrupo,
} from "@/lib/panel/menu";
import {
  aplicarOrdenMenu,
  CLAVE_ORDEN_MENU,
  esOrdenPorDefecto,
  ordenDe,
  type OrdenMenu,
} from "@/lib/panel/ordenMenu";

import { ID_BUSCADOR_MENU, propsDeGlobo, useBarraLateral } from "./BarraLateral";
import { GrupoNav } from "./GrupoNav";
import { iconoDeEntrada, iconoDeGrupo, TAMANO_ICONO } from "./iconos";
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
  entradas: EntradaMenu[];
  nombre: string;
};

const visible = (el: HTMLElement) => el.offsetParent !== null && el.offsetHeight > 0;

/**
 * Lista del menú (tanda 30, T3 v2). Parte de cliente porque necesita la ruta actual
 * (`usePathname`) para marcar la página activa.
 *
 * - Dos bloques con título («Contenido» y «Configuración y sistema», `seccionDeGrupo`); un grupo
 *   de una sola entrada se pinta como enlace suelto.
 * - Desplegada: grupos en acordeón (abrir uno cierra los otros); al navegar se abre el de la
 *   página activa. Plegada: un icono por grupo (al pulsarlo se despliega con ese grupo abierto) y
 *   los enlaces sueltos, que navegan sin desplegar.
 * - Buscador (Ctrl+K; Esc lo limpia) que filtra grupos y entradas, con los resultados anunciados.
 * - Píldora de la entrada activa que se DESLIZA al cambiar de sección (`pq-barra__pildora`,
 *   movida a mano en el DOM, sin re-render).
 * - Flechas ↑ ↓, Inicio y Fin entre las entradas; → abre un grupo y ← lo cierra.
 * - Sombra arriba y abajo cuando la lista tiene más por desplazar.
 * - Como Payload: la entrada activa es la de href más largo que contiene la ruta
 *   (`entradaActiva`), y la de la página actual NO es un enlace (es un `div`).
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
  const barra = useBarraLateral();
  // Orden propio de este usuario (tanda 29 t4, `ordenMenu.ts`), sobre el por defecto de `menu.ts`.
  const [orden, setOrden] = useState<OrdenMenu | null>(ordenGuardado);
  const { ordenando, setOrdenando } = barra;
  const [consulta, setConsulta] = useState("");
  const botonOrdenar = useRef<HTMLButtonElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const contenidoRef = useRef<HTMLDivElement>(null);
  const pildoraRef = useRef<HTMLSpanElement>(null);

  const grupos = aplicarOrdenMenu(porDefecto, orden);
  const activa = entradaActiva(
    pathname,
    grupos.flatMap((g) => g.entradas),
  );
  const grupoDeActiva = grupos.find((g) => g.entradas.some((e) => e.clave === activa))?.nombre;
  /*
   * El grupo de la página actual se abre al cargar y al navegar, aunque el guardado sea otro: el
   * menú se vuelve a montar al navegar con el grupo que lee el servidor, que podía no ser el de la
   * página (pasada de C del 2026-12-04: «Repuestos» abierto estando en Máquinas nuevas). Lo que el
   * usuario abra o cierre EN ESTA PÁGINA manda desde ese momento, y se guarda como siempre.
   */
  const [elegidoEn, setElegidoEn] = useState<string | null>(null);
  const elegidoAqui = elegidoEn === pathname;
  const abierto =
    !elegidoAqui && grupoDeActiva
      ? grupoDeActiva
      : barra.grupoAbierto === undefined
        ? (grupoDeActiva ?? null)
        : barra.grupoAbierto;
  const alternarGrupo = (nombre: string) => {
    setElegidoEn(pathname);
    barra.abrirGrupo(abierto === nombre ? null : nombre);
  };
  const buscando = !barra.plegada && consulta.trim() !== "";
  const mostrados = buscando ? filtrarMenu(grupos, consulta) : grupos;

  // Píldora: se coloca sobre la entrada activa visible o, si su grupo está cerrado, sobre el grupo.
  const colocarPildora = useCallback(() => {
    const lista = listaRef.current;
    const p = pildoraRef.current;
    if (!lista || !p) return;
    const candidatos = [
      ...lista.querySelectorAll<HTMLElement>('[data-activa="true"]'),
      ...lista.querySelectorAll<HTMLElement>('[data-contiene-activa="true"]'),
    ];
    const objetivo = candidatos.find(visible);
    if (!objetivo) {
      p.style.opacity = "0";
      return;
    }
    const rl = lista.getBoundingClientRect();
    const ro = objetivo.getBoundingClientRect();
    const x = ro.left - rl.left + lista.scrollLeft;
    const y = ro.top - rl.top + lista.scrollTop;
    p.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    p.style.width = `${Math.round(ro.width)}px`;
    p.style.height = `${Math.round(ro.height)}px`;
    p.style.opacity = "1";
  }, []);

  // Sombras de desplazamiento.
  const marcarSombras = useCallback(() => {
    const l = listaRef.current;
    const marco = l?.parentElement;
    if (!l || !marco) return;
    marco.setAttribute("data-sombra-arriba", l.scrollTop > 2 ? "si" : "no");
    marco.setAttribute(
      "data-sombra-abajo",
      l.scrollTop + l.clientHeight < l.scrollHeight - 2 ? "si" : "no",
    );
  }, []);

  useLayoutEffect(() => {
    colocarPildora();
    marcarSombras();
  });

  useEffect(() => {
    const p = pildoraRef.current;
    // Sin animar la primera colocación: la píldora no «llega» al cargar la página.
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => p?.classList.add("pq-barra__pildora--lista")),
    );
    const contenido = contenidoRef.current;
    const ro = new ResizeObserver(() => {
      colocarPildora();
      marcarSombras();
    });
    if (contenido) ro.observe(contenido);
    if (listaRef.current) ro.observe(listaRef.current);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, [colocarPildora, marcarSombras, ordenando]);

  // Flechas entre las entradas.
  const alTeclear = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    const items = [
      ...(listaRef.current?.querySelectorAll<HTMLElement>("[data-nav-foco]") ?? []),
    ].filter(visible);
    if (t.id === ID_BUSCADOR_MENU) {
      if (e.key === "ArrowDown" && items[0]) {
        e.preventDefault();
        items[0].focus();
      }
      return;
    }
    const grupo = t.dataset.grupo;
    if (e.key === "ArrowRight" && grupo) {
      e.preventDefault();
      if (barra.plegada) barra.desplegar(grupo);
      else if (t.getAttribute("aria-expanded") === "false") t.click();
      return;
    }
    if (e.key === "ArrowLeft") {
      if (grupo && t.getAttribute("aria-expanded") === "true") {
        e.preventDefault();
        t.click();
      } else if (!grupo) {
        const dueño = t.closest(".nav-group")?.querySelector<HTMLElement>(".nav-group__toggle");
        if (dueño) {
          e.preventDefault();
          dueño.focus();
        }
      }
      return;
    }
    const n = siguienteFoco(items.indexOf(t), items.length, e.key);
    if (n !== null) {
      e.preventDefault();
      items[n]?.focus();
    }
  };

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

  const tab = !navOpen ? -1 : 0;

  const pintarEntrada = (entrada: EntradaMenu, suelta: boolean): ReactNode => {
    const Icono = iconoDeEntrada(entrada.clave);
    const esActiva = entrada.clave === activa;
    const nombreGlobo = entrada.contador
      ? `${entrada.label} (${entrada.contador} sin atender)`
      : entrada.label;
    // Plegada, el nombre sigue en el DOM (solo para lectores): es el nombre accesible del enlace.
    const contenido = (
      <span className="pq-nav__cuerpo">
        <span className="nav__link-icono">
          <Icono aria-hidden="true" size={suelta ? TAMANO_ICONO + 2 : TAMANO_ICONO} stroke={1.75} />
          {entrada.contador && barra.plegada ? (
            <span aria-hidden="true" className="pq-nav-contador pq-nav-contador--punto">
              {entrada.contador > 99 ? "99+" : entrada.contador}
            </span>
          ) : null}
        </span>
        <span className={barra.plegada ? "pq-solo-lectores" : "nav__link-label"}>
          {entrada.label}
        </span>
        {entrada.contador ? (
          <span className={barra.plegada ? "pq-solo-lectores" : "pq-nav-contador"}>
            {entrada.contador}
            <span className="sr-only"> sin atender</span>
          </span>
        ) : null}
      </span>
    );
    const clase = ["nav__link", suelta && "nav__link--suelta", esActiva && "nav__link--activa"]
      .filter(Boolean)
      .join(" ");
    const comunes = {
      className: clase,
      "data-activa": esActiva ? "true" : undefined,
      "data-nav-foco": "",
      id: entrada.id,
      ...propsDeGlobo(barra, nombreGlobo),
    };
    if (pathname === entrada.href) {
      return (
        <div aria-current="page" key={entrada.clave} tabIndex={tab} {...comunes}>
          {contenido}
        </div>
      );
    }
    return (
      <Link
        aria-current={esActiva ? "page" : undefined}
        href={entrada.href}
        key={entrada.clave}
        prefetch={false}
        tabIndex={tab}
        {...comunes}
      >
        {contenido}
      </Link>
    );
  };

  const pintarGrupo = (grupo: GrupoMenu): ReactNode => {
    if (grupo.entradas.length === 1) return pintarEntrada(grupo.entradas[0]!, true);
    const Icono = iconoDeGrupo(grupo.nombre);
    const contieneActiva = grupo.nombre === grupoDeActiva;
    const contador = grupo.entradas.reduce((n, e) => n + (e.contador ?? 0), 0);
    if (barra.plegada) {
      return (
        <button
          aria-label={contador ? `${grupo.nombre}, ${contador} sin atender` : grupo.nombre}
          className={`nav__link nav__link--suelta pq-barra__grupo-icono${
            contieneActiva ? " nav__link--activa" : ""
          }`}
          data-activa={contieneActiva ? "true" : undefined}
          data-grupo={grupo.nombre}
          data-nav-foco=""
          key={grupo.nombre}
          onClick={() => {
            setElegidoEn(pathname);
            barra.desplegar(grupo.nombre);
          }}
          tabIndex={tab}
          type="button"
          {...propsDeGlobo(barra, grupo.nombre)}
        >
          <span className="pq-nav__cuerpo">
            <span className="nav__link-icono">
              <Icono aria-hidden="true" size={TAMANO_ICONO + 2} stroke={1.75} />
              {contador ? (
                <span aria-hidden="true" className="pq-nav-contador pq-nav-contador--punto">
                  {contador > 99 ? "99+" : contador}
                </span>
              ) : null}
            </span>
          </span>
        </button>
      );
    }
    return (
      <GrupoNav
        abierto={buscando || abierto === grupo.nombre}
        alAlternar={() => alternarGrupo(grupo.nombre)}
        contador={contador || undefined}
        contieneActiva={contieneActiva}
        estatico={buscando}
        Icono={Icono}
        key={grupo.nombre}
        nombre={grupo.nombre}
      >
        {grupo.entradas.map((e) => pintarEntrada(e, false))}
      </GrupoNav>
    );
  };

  const secciones = [SECCION_CONTENIDO, SECCION_SISTEMA]
    .map((titulo) => ({
      titulo,
      grupos: mostrados.filter((g) => seccionDeGrupo(g.nombre) === titulo),
    }))
    .filter((s) => s.grupos.length > 0);
  const resultados = mostrados.reduce(
    (n, g) => n + (g.entradas.length === 1 ? 1 : g.entradas.length),
    0,
  );

  return (
    <div className="pq-barra__menu" onKeyDown={alTeclear}>
      {barra.plegada ? (
        <button
          aria-keyshortcuts="Control+K"
          aria-label="Buscar en el menú"
          className="nav__link nav__link--suelta pq-barra__buscar-icono"
          onClick={barra.irAlBuscador}
          tabIndex={tab}
          type="button"
          {...propsDeGlobo(barra, "Buscar · Ctrl+K")}
        >
          <span className="pq-nav__cuerpo">
            <span className="nav__link-icono">
              <IconSearch aria-hidden="true" size={TAMANO_ICONO + 2} stroke={1.75} />
            </span>
          </span>
        </button>
      ) : (
        <div className="pq-barra__buscador" role="search">
          <IconSearch aria-hidden="true" className="pq-barra__lupa" size={TAMANO_ICONO} />
          <label className="pq-solo-lectores" htmlFor={ID_BUSCADOR_MENU}>
            Buscar en el menú
          </label>
          <input
            aria-controls="pq-barra-lista"
            aria-keyshortcuts="Control+K"
            autoComplete="off"
            id={ID_BUSCADOR_MENU}
            onChange={(e) => setConsulta(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && consulta) {
                // Esc limpia; con el buscador vacío, Esc sigue cerrando el cajón.
                e.preventDefault();
                e.stopPropagation();
                setConsulta("");
              }
            }}
            placeholder="Buscar…"
            spellCheck={false}
            tabIndex={tab}
            type="search"
            value={consulta}
          />
          <kbd aria-hidden="true" className="pq-barra__tecla">
            Ctrl K
          </kbd>
        </div>
      )}
      <p aria-live="polite" className="pq-solo-lectores" role="status">
        {buscando
          ? resultados === 1
            ? "1 sección encontrada"
            : `${resultados} secciones encontradas`
          : ""}
      </p>
      <div className="pq-barra__marco">
        <div
          className="pq-barra__lista"
          id="pq-barra-lista"
          onScroll={marcarSombras}
          ref={listaRef}
        >
          <span aria-hidden="true" className="pq-barra__pildora" ref={pildoraRef} />
          <div className="pq-barra__contenido" ref={contenidoRef}>
            {secciones.map((s) => {
              const id = `pq-barra-seccion-${idDeGrupo(s.titulo)}`;
              return (
                <div
                  aria-label={barra.plegada ? s.titulo : undefined}
                  aria-labelledby={barra.plegada ? undefined : id}
                  className="pq-barra__seccion"
                  key={s.titulo}
                  role="group"
                >
                  {barra.plegada ? null : (
                    <p className="pq-barra__titulo-seccion" id={id}>
                      {s.titulo}
                    </p>
                  )}
                  {s.grupos.map(pintarGrupo)}
                </div>
              );
            })}
            {buscando && resultados === 0 ? (
              <p className="pq-barra__vacio">Ninguna sección se llama «{consulta.trim()}».</p>
            ) : null}
            {buscando ? null : (
              <button
                aria-label={barra.plegada ? "Ordenar menú" : undefined}
                className="pq-nav-ordenar"
                data-nav-foco=""
                onClick={() => {
                  // Plegada no cabe el editor: la barra se muestra desplegada mientras se ordena
                  // (sin guardarlo) y vuelve a plegarse al pulsar «Listo».
                  barra.ocultarGlobo();
                  setOrdenando(true);
                }}
                ref={botonOrdenar}
                tabIndex={tab}
                type="button"
                {...propsDeGlobo(barra, "Ordenar menú")}
              >
                <span className="pq-nav__cuerpo">
                  <IconArrowsSort aria-hidden="true" size={TAMANO_ICONO} />
                  {barra.plegada ? null : "Ordenar menú"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
