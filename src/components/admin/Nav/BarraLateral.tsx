"use client";

import { IconChevronsLeft, IconChevronsRight, IconX } from "@tabler/icons-react";
import { Link, useNav, usePreferences } from "@payloadcms/ui";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";

import { PartequiposLogo } from "@/components/ui/partequipos-logo";
import { PartequiposWordmark } from "@/components/ui/partequipos-wordmark";
import { CLAVE_MENU_PLEGADO, CONSULTA_CAJON, posicionGlobo } from "@/lib/panel/barraLateral";

import { TAMANO_ICONO } from "./iconos";

/*
 * BARRA LATERAL DEL PANEL (tanda 30, T3). Envuelve el contenido del menú dentro de `NavWrapper`
 * de Payload y añade:
 *  - en escritorio (> 1024 px), dos estados: DESPLEGADO (logo, iconos y nombres) y PLEGADO (barra
 *    de iconos con un globo con el nombre), con el botón de flecha. Se guarda por usuario
 *    (`pq-menu-plegado`). El ancho lo cambia el CSS con `:root:has(.pq-barra--plegada)`, que ya
 *    sale bien del servidor: sin salto al cargar;
 *  - en móvil y tableta (≤ 1024 px), un CAJÓN deslizante con fondo, que se cierra con Esc, tocando
 *    el fondo, con su botón o al navegar. Siempre desplegado;
 *  - en escritorio, el menú siempre está a la vista: Payload lo cierra al cargar por debajo de
 *    1440 px y lo deja `inert` (pasó en la tanda 29), así que aquí se vuelve a abrir.
 */

type ContextoBarra = {
  /** Plegado de verdad (en el cajón nunca). */
  plegada: boolean;
  cajon: boolean;
  alternar: () => void;
  desplegar: () => void;
  /** Globo con el nombre, solo con la barra plegada. */
  mostrarGlobo: (texto: string, elemento: HTMLElement) => void;
  ocultarGlobo: () => void;
};

const Contexto = createContext<ContextoBarra>({
  plegada: false,
  cajon: false,
  alternar: () => {},
  desplegar: () => {},
  mostrarGlobo: () => {},
  ocultarGlobo: () => {},
});

export const useBarraLateral = () => useContext(Contexto);

/** Props para que una entrada de la barra plegada enseñe su globo con el ratón y con el foco. */
export function propsDeGlobo(barra: ContextoBarra, texto: string) {
  if (!barra.plegada) return {};
  return {
    onMouseEnter: (e: { currentTarget: HTMLElement }) => barra.mostrarGlobo(texto, e.currentTarget),
    onMouseLeave: () => barra.ocultarGlobo(),
    onFocus: (e: { currentTarget: HTMLElement }) => barra.mostrarGlobo(texto, e.currentTarget),
    onBlur: () => barra.ocultarGlobo(),
  };
}

function suscribirCajon(aviso: () => void) {
  const mq = window.matchMedia(CONSULTA_CAJON);
  mq.addEventListener("change", aviso);
  return () => mq.removeEventListener("change", aviso);
}

const TOGGLERS_DE_PAYLOAD =
  ".app-header__mobile-nav-toggler, .template-default__nav-toggler, .nav-toggler";

export function BarraLateral({
  children,
  plegadaInicial,
  rutaPortada,
}: {
  children: ReactNode;
  plegadaInicial: boolean;
  rutaPortada: string;
}) {
  const { navOpen, setNavOpen } = useNav();
  const { setPreference } = usePreferences();
  const pathname = usePathname();
  const cajon = useSyncExternalStore(
    suscribirCajon,
    () => window.matchMedia(CONSULTA_CAJON).matches,
    () => false,
  );
  const [plegadaElegida, setPlegadaElegida] = useState(plegadaInicial);
  const plegada = plegadaElegida && !cajon;
  const [globo, setGlobo] = useState<{ texto: string; top: number; left: number } | null>(null);
  const globoRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const [montado, setMontado] = useState(false);
  // El globo se oculta con un respiro, para poder pasar el ratón por encima (WCAG 1.4.13).
  const esperaGlobo = useRef<number | undefined>(undefined);
  const cancelarOcultar = () => window.clearTimeout(esperaGlobo.current);

  // Portal del fondo y del globo: solo en el navegador.
  useEffect(() => {
    const id = requestAnimationFrame(() => setMontado(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // En escritorio el menú está siempre a la vista (abierto para Payload, sin `inert`).
  useEffect(() => {
    if (!cajon && !navOpen) setNavOpen(true);
  }, [cajon, navOpen, setNavOpen]);

  // En el cajón: al navegar, se cierra.
  const rutaAnterior = useRef(pathname);
  useEffect(() => {
    if (rutaAnterior.current !== pathname) {
      rutaAnterior.current = pathname;
      if (cajon) setNavOpen(false);
    }
  }, [pathname, cajon, setNavOpen]);

  const cerrarCajon = useCallback(() => {
    setNavOpen(false);
    // El foco vuelve al botón que abre el menú (sin trampas de foco).
    requestAnimationFrame(() => {
      const t = [...document.querySelectorAll<HTMLElement>(TOGGLERS_DE_PAYLOAD)].find(
        (b) => b.offsetParent !== null,
      );
      t?.focus();
    });
  }, [setNavOpen]);

  // Esc cierra el cajón, y también el globo.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (globo) setGlobo(null);
      if (cajon && navOpen) {
        e.preventDefault();
        cerrarCajon();
      }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [cajon, navOpen, globo, cerrarCajon]);

  // Al abrir el cajón, el foco entra en él (al botón de cerrar).
  const cajonAbierto = cajon && navOpen;
  useEffect(() => {
    if (cajonAbierto) requestAnimationFrame(() => botonRef.current?.focus());
  }, [cajonAbierto]);

  const guardar = useCallback(
    (valor: boolean) => {
      setPlegadaElegida(valor);
      setGlobo(null);
      void setPreference(CLAVE_MENU_PLEGADO, { plegado: valor });
    },
    [setPreference],
  );

  const valor: ContextoBarra = {
    plegada,
    cajon,
    alternar: () => guardar(!plegadaElegida),
    desplegar: () => guardar(false),
    mostrarGlobo: (texto, el) => {
      cancelarOcultar();
      const r = el.getBoundingClientRect();
      const alto = globoRef.current?.offsetHeight || 28;
      setGlobo({ texto, ...posicionGlobo(r, alto, window.innerHeight) });
    },
    ocultarGlobo: () => {
      cancelarOcultar();
      esperaGlobo.current = window.setTimeout(() => setGlobo(null), 150);
    },
  };

  const etiquetaBoton = cajon ? "Cerrar menú" : plegada ? "Desplegar menú" : "Plegar menú";

  return (
    <Contexto.Provider value={valor}>
      <div
        className={["pq-barra", plegada && "pq-barra--plegada", cajon && "pq-barra--cajon"]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="pq-barra__cabecera">
          <Link
            aria-label="Partequipos: portada del panel"
            className="pq-barra__logo"
            href={rutaPortada}
            prefetch={false}
            onBlur={plegada ? valor.ocultarGlobo : undefined}
            onFocus={
              plegada
                ? (e: { currentTarget: HTMLElement }) =>
                    valor.mostrarGlobo("Portada del panel", e.currentTarget)
                : undefined
            }
            onMouseEnter={
              plegada
                ? (e: { currentTarget: HTMLElement }) =>
                    valor.mostrarGlobo("Portada del panel", e.currentTarget)
                : undefined
            }
            onMouseLeave={plegada ? valor.ocultarGlobo : undefined}
          >
            {plegada ? (
              <PartequiposLogo className="pq-barra__isotipo" holeColor="var(--theme-bg)" />
            ) : (
              <PartequiposWordmark
                className="pq-barra__wordmark"
                holeColor="var(--theme-bg)"
                textColor="var(--theme-elevation-1000)"
              />
            )}
          </Link>
          <button
            aria-controls="pq-barra-menu"
            aria-expanded={cajon ? navOpen : !plegada}
            aria-label={etiquetaBoton}
            className="pq-barra__alternar"
            onClick={cajon ? cerrarCajon : valor.alternar}
            ref={botonRef}
            type="button"
            onBlur={plegada ? valor.ocultarGlobo : undefined}
            onFocus={
              plegada
                ? (e: { currentTarget: HTMLElement }) =>
                    valor.mostrarGlobo(etiquetaBoton, e.currentTarget)
                : undefined
            }
            onMouseEnter={
              plegada
                ? (e: { currentTarget: HTMLElement }) =>
                    valor.mostrarGlobo(etiquetaBoton, e.currentTarget)
                : undefined
            }
            onMouseLeave={plegada ? valor.ocultarGlobo : undefined}
          >
            {cajon ? (
              <IconX aria-hidden="true" size={TAMANO_ICONO + 2} />
            ) : plegada ? (
              <IconChevronsRight aria-hidden="true" size={TAMANO_ICONO + 2} />
            ) : (
              <IconChevronsLeft aria-hidden="true" size={TAMANO_ICONO + 2} />
            )}
          </button>
        </div>
        <div className="pq-barra__cuerpo" id="pq-barra-menu">
          {children}
        </div>
      </div>
      {/*
       * El fondo va DENTRO de `.template-default`: Payload le pone `isolation: isolate`, así que
       * desde `body` el fondo quedaría por encima del menú entero. El globo sí va a `body`.
       */}
      {montado && cajon
        ? createPortal(
            <div
              aria-hidden="true"
              className={`pq-barra-fondo${cajonAbierto ? " pq-barra-fondo--visible" : ""}`}
              onClick={cerrarCajon}
            />,
            document.querySelector(".template-default") ?? document.body,
          )
        : null}
      {montado
        ? createPortal(
            <div
              aria-hidden="true"
              className="pq-barra-globo"
              hidden={!globo}
              onMouseEnter={cancelarOcultar}
              onMouseLeave={() => setGlobo(null)}
              ref={globoRef}
              style={globo ? { top: globo.top, left: globo.left } : undefined}
            >
              {globo?.texto}
            </div>,
            document.body,
          )
        : null}
    </Contexto.Provider>
  );
}
