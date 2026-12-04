"use client";

import { IconChevronLeft, IconX } from "@tabler/icons-react";
import { Link, useConfig, useNav, useTranslation } from "@payloadcms/ui";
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
import {
  CLAVE_MENU_GRUPO,
  CLAVE_MENU_PLEGADO,
  COOKIE_MENU_PLEGADO,
  CONSULTA_CAJON,
  CONSULTA_ESTRECHA,
  esAtajoBuscar,
  esAtajoPlegar,
  posicionGlobo,
  valorCookiePlegado,
} from "@/lib/panel/barraLateral";
import { crearGuardadoEnOrden } from "@/lib/panel/guardadoEnOrden";

import { TAMANO_ICONO } from "./iconos";

/*
 * BARRA LATERAL DEL PANEL (tanda 30, T3; v2 con el modelo de Figma que eligió JP). Envuelve el
 * menú dentro de `NavWrapper` de Payload como una TARJETA FLOTANTE (separada de los bordes, con
 * esquinas redondeadas y sombra) y reparte el comportamiento por ancho:
 *  - desde 1280 px: desplegada (logo, grupos y nombres) o plegada (solo iconos, con globo), según
 *    la preferencia del usuario (`pq-menu-plegado`). El ancho lo pone el CSS con
 *    `:root:has(.pq-barra--plegada)`, que ya sale bien del servidor: sin salto al cargar;
 *  - de 1024 a 1279 px: empieza plegada en cada carga; desplegarla la pone ENCIMA del contenido
 *    (`--flotante`) y no se guarda; Esc o un clic fuera la vuelven a plegar;
 *  - por debajo de 1024 px: CAJÓN deslizante con fondo y el foco atrapado dentro; se cierra con
 *    Esc, tocando el fondo, deslizándolo a la izquierda, con su botón o al navegar.
 * Atajos (fuera de los campos de texto, para no pisar los del editor): Ctrl+B o «[» pliega y
 * despliega; Ctrl+K va al buscador del menú. El grupo abierto (acordeón) se guarda por usuario
 * (`pq-menu-grupo`). Payload cierra su menú por debajo de 1440 px y lo deja `inert`: en columna
 * se vuelve a abrir.
 */

type ContextoBarra = {
  /** Plegada de verdad (en el cajón nunca). */
  plegada: boolean;
  cajon: boolean;
  alternar: () => void;
  /** Despliega y, si se pide, abre ese grupo (clic en el icono de un grupo con la barra plegada). */
  desplegar: (grupo?: string) => void;
  /** Grupo abierto del acordeón: `undefined` si el usuario no ha elegido nunca. */
  grupoAbierto: string | null | undefined;
  abrirGrupo: (grupo: string | null, guardar?: boolean) => void;
  /** Despliega si hace falta y lleva el foco al buscador del menú. */
  irAlBuscador: () => void;
  /** Globo con el nombre (barra plegada) o con la ayuda de un botón. */
  mostrarGlobo: (texto: string, elemento: HTMLElement) => void;
  ocultarGlobo: () => void;
  /**
   * Modo «Ordenar el menú» (JP, 2026-12-04): mientras dura, la barra no se puede plegar y, si
   * estaba plegada, se muestra desplegada SIN guardarlo; al salir vuelve como estaba.
   */
  ordenando: boolean;
  setOrdenando: (ordenando: boolean) => void;
};

const nada = () => {};
const Contexto = createContext<ContextoBarra>({
  plegada: false,
  cajon: false,
  alternar: nada,
  desplegar: nada,
  grupoAbierto: undefined,
  abrirGrupo: nada,
  irAlBuscador: nada,
  mostrarGlobo: nada,
  ocultarGlobo: nada,
  ordenando: false,
  setOrdenando: nada,
});

export const useBarraLateral = () => useContext(Contexto);

export const ID_BUSCADOR_MENU = "pq-barra-buscar";

/**
 * Props para enseñar un globo con el ratón y con el foco. Por defecto solo con la barra plegada
 * (desplegada, el nombre ya se lee); `siempre` para las ayudas de los botones.
 */
export function propsDeGlobo(barra: ContextoBarra, texto: string, siempre = false) {
  if (!barra.plegada && !siempre) return {};
  return {
    onMouseEnter: (e: { currentTarget: HTMLElement }) => barra.mostrarGlobo(texto, e.currentTarget),
    onMouseLeave: () => barra.ocultarGlobo(),
    onFocus: (e: { currentTarget: HTMLElement }) => barra.mostrarGlobo(texto, e.currentTarget),
    onBlur: () => barra.ocultarGlobo(),
  };
}

function consulta(q: string) {
  return {
    suscribir: (aviso: () => void) => {
      const mq = window.matchMedia(q);
      mq.addEventListener("change", aviso);
      return () => mq.removeEventListener("change", aviso);
    },
    leer: () => window.matchMedia(q).matches,
  };
}
const cajonMq = consulta(CONSULTA_CAJON);
const estrechaMq = consulta(CONSULTA_ESTRECHA);
const falso = () => false;

/** En un campo de texto o en el editor, los atajos son del campo (Ctrl+B es negrita, Ctrl+K enlace). */
function esEditable(objetivo: EventTarget | null): boolean {
  const el = objetivo as HTMLElement | null;
  if (!el || typeof el.closest !== "function") return false;
  return !!el.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']");
}

const TOGGLERS_DE_PAYLOAD =
  ".app-header__mobile-nav-toggler, .template-default__nav-toggler, .nav-toggler";
const FOCO =
  "a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])";

export function BarraLateral({
  children,
  grupoInicial,
  idUsuario,
  pie,
  plegadaInicial,
  rutaPortada,
}: {
  children: ReactNode;
  grupoInicial: string | null | undefined;
  /** Para la cookie del plegado (de quién es). */
  idUsuario: string | number | null;
  pie: ReactNode;
  plegadaInicial: boolean;
  rutaPortada: string;
}) {
  const { navOpen, setNavOpen } = useNav();
  const {
    config: { routes, serverURL },
  } = useConfig();
  const { i18n } = useTranslation();
  /*
   * Plegado y grupo abierto se guardan EN ORDEN y con `keepalive` (`guardadoEnOrden.ts`): con el
   * `setPreference` de Payload, dos cambios rápidos podían llegar desordenados o perderse en una
   * recarga, y la barra volvía con el estado anterior. Mismo POST que el de Payload.
   */
  const [guardarEnOrden] = useState(() =>
    crearGuardadoEnOrden((clave, valor) =>
      fetch(`${serverURL ?? ""}${routes.api}/payload-preferences/${clave}`, {
        body: JSON.stringify({ value: valor }),
        credentials: "include",
        headers: { "Accept-Language": i18n.language, "Content-Type": "application/json" },
        keepalive: true,
        method: "POST",
      }),
    ),
  );
  const setPreference = useCallback(
    (clave: string, valor: unknown) => guardarEnOrden(clave, valor),
    [guardarEnOrden],
  );
  const pathname = usePathname();
  const cajon = useSyncExternalStore(cajonMq.suscribir, cajonMq.leer, falso);
  const estrecha = useSyncExternalStore(estrechaMq.suscribir, estrechaMq.leer, falso);
  const [plegadaElegida, setPlegadaElegida] = useState(plegadaInicial);
  // De 1024 a 1279: desplegada solo mientras se usa (encima del contenido), sin guardar.
  const [abiertaAqui, setAbiertaAqui] = useState(false);
  const [ordenando, setOrdenando] = useState(false);
  const plegada = !cajon && !ordenando && (estrecha ? !abiertaAqui : plegadaElegida);
  const flotante = estrecha && !cajon && !plegada;
  const [grupoAbierto, setGrupoAbierto] = useState(grupoInicial);
  const [globo, setGlobo] = useState<{ texto: string; top: number; left: number } | null>(null);
  const globoRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const raizRef = useRef<HTMLDivElement>(null);
  const [montado, setMontado] = useState(false);
  // El globo se oculta con un respiro, para poder pasar el ratón por encima (WCAG 1.4.13).
  const esperaGlobo = useRef<number | undefined>(undefined);
  const cancelarOcultar = () => window.clearTimeout(esperaGlobo.current);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMontado(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // En columna el menú está siempre a la vista (abierto para Payload, sin `inert`).
  useEffect(() => {
    if (!cajon && !navOpen) setNavOpen(true);
  }, [cajon, navOpen, setNavOpen]);

  // Al navegar: el cajón se cierra, y la barra desplegada «encima» (1024–1279) se pliega.
  const rutaAnterior = useRef(pathname);
  useEffect(() => {
    if (rutaAnterior.current === pathname) return;
    rutaAnterior.current = pathname;
    if (cajon) setNavOpen(false);
    setAbiertaAqui(false);
  }, [pathname, cajon, setNavOpen]);

  const cajonAbierto = cajon && navOpen;

  const cerrarCajon = useCallback(() => {
    setNavOpen(false);
    // El foco vuelve al botón que abre el menú.
    requestAnimationFrame(() => {
      const t = [...document.querySelectorAll<HTMLElement>(TOGGLERS_DE_PAYLOAD)].find(
        (b) => b.offsetParent !== null,
      );
      t?.focus();
    });
  }, [setNavOpen]);

  const guardarPlegada = useCallback(
    (valor: boolean) => {
      setGlobo(null);
      if (estrecha) {
        setAbiertaAqui(!valor);
        return;
      }
      setPlegadaElegida(valor);
      // Copia en el acto para la recarga siguiente (`COOKIE_MENU_PLEGADO`); la preferencia, en orden.
      if (idUsuario !== null) {
        document.cookie = `${COOKIE_MENU_PLEGADO}=${valorCookiePlegado(idUsuario, valor, Date.now())}; path=/; max-age=31536000; samesite=lax`;
      }
      setPreference(CLAVE_MENU_PLEGADO, { plegado: valor });
    },
    [estrecha, idUsuario, setPreference],
  );

  const abrirGrupo = useCallback(
    (grupo: string | null, guardar = true) => {
      setGrupoAbierto(grupo);
      if (guardar) setPreference(CLAVE_MENU_GRUPO, { abierto: grupo });
    },
    [setPreference],
  );

  const irAlBuscador = useCallback(() => {
    if (cajon && !navOpen) setNavOpen(true);
    if (plegada) guardarPlegada(false);
    // Tras el render desplegado.
    window.setTimeout(() => document.getElementById(ID_BUSCADOR_MENU)?.focus(), 30);
  }, [cajon, navOpen, plegada, setNavOpen, guardarPlegada]);

  // Teclado global: Esc, atajos y la trampa de foco del cajón.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (globo) setGlobo(null);
        // El cajón lo cierra `escCajon`, en captura (abajo).
        if (!cajonAbierto && flotante) {
          setAbiertaAqui(false);
        }
        return;
      }
      if (e.key === "Tab" && cajonAbierto) {
        const nav = raizRef.current?.closest(".nav");
        const focos = [...(nav?.querySelectorAll<HTMLElement>(FOCO) ?? [])].filter(
          (el) => el.offsetParent !== null,
        );
        if (!focos.length) return;
        const primero = focos[0]!;
        const ultimo = focos[focos.length - 1]!;
        const dentro = nav?.contains(document.activeElement);
        if (e.shiftKey && (document.activeElement === primero || !dentro)) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && (document.activeElement === ultimo || !dentro)) {
          e.preventDefault();
          primero.focus();
        }
        return;
      }
      if (esEditable(e.target)) return;
      if (esAtajoPlegar(e)) {
        e.preventDefault();
        if (cajon) {
          if (navOpen) cerrarCajon();
          else setNavOpen(true);
        } else if (!ordenando) {
          guardarPlegada(!plegada);
        }
      } else if (esAtajoBuscar(e)) {
        e.preventDefault();
        irAlBuscador();
      }
    };
    /*
     * Esc del cajón en fase de CAPTURA: a 390 px, en la pasada de C, el Esc ocultaba el globo
     * pero el cajón seguía abierto. En captura nada anterior puede tragarse la tecla. Se respetan
     * los dos Esc que tienen prioridad: cerrar el menú del usuario y vaciar el buscador.
     */
    const escCajon = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !cajonAbierto) return;
      if (document.querySelector(".pq-usuario__menu")) return;
      const t = e.target as HTMLInputElement | null;
      if (t?.id === ID_BUSCADOR_MENU && t.value) return;
      e.preventDefault();
      setGlobo(null);
      cerrarCajon();
    };
    window.addEventListener("keydown", escCajon, true);
    document.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", escCajon, true);
      document.removeEventListener("keydown", tecla);
    };
  }, [
    globo,
    cajon,
    cajonAbierto,
    flotante,
    navOpen,
    ordenando,
    plegada,
    cerrarCajon,
    guardarPlegada,
    irAlBuscador,
    setNavOpen,
  ]);

  // Desplegada «encima» (1024–1279): un clic fuera la pliega.
  useEffect(() => {
    if (!flotante) return;
    const fuera = (e: PointerEvent) => {
      const nav = raizRef.current?.closest(".nav");
      const t = e.target as Node;
      if (nav && !nav.contains(t) && !globoRef.current?.contains(t)) setAbiertaAqui(false);
    };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [flotante]);

  // Al abrir el cajón, el foco entra en él (al botón de cerrar).
  useEffect(() => {
    if (cajonAbierto) requestAnimationFrame(() => botonRef.current?.focus());
  }, [cajonAbierto]);

  // Deslizar el cajón a la izquierda lo cierra.
  const toque = useRef<{ x: number; y: number } | null>(null);
  const alTocar = cajon
    ? {
        onTouchStart: (e: React.TouchEvent) => {
          const t = e.touches[0];
          toque.current = t ? { x: t.clientX, y: t.clientY } : null;
        },
        onTouchEnd: (e: React.TouchEvent) => {
          const t = e.changedTouches[0];
          const ini = toque.current;
          toque.current = null;
          if (!t || !ini) return;
          const dx = t.clientX - ini.x;
          if (dx < -60 && Math.abs(dx) > Math.abs(t.clientY - ini.y) * 1.5) cerrarCajon();
        },
      }
    : {};

  const mostrar = (texto: string, el: HTMLElement) => {
    cancelarOcultar();
    const r = el.getBoundingClientRect();
    const alto = globoRef.current?.offsetHeight || 28;
    // Ancho aproximado antes de pintarlo (el globo es de una línea): 7 px por letra y relleno.
    const ancho = texto.length * 7 + 20;
    setGlobo({
      texto,
      ...posicionGlobo(r, alto, window.innerHeight, 8, ancho, window.innerWidth),
    });
  };
  const ocultar = () => {
    cancelarOcultar();
    esperaGlobo.current = window.setTimeout(() => setGlobo(null), 150);
  };

  const valor: ContextoBarra = {
    plegada,
    cajon,
    alternar: () => guardarPlegada(!plegada),
    desplegar: (grupo) => {
      if (grupo !== undefined) abrirGrupo(grupo);
      guardarPlegada(false);
    },
    grupoAbierto,
    abrirGrupo,
    irAlBuscador,
    mostrarGlobo: mostrar,
    ocultarGlobo: ocultar,
    ordenando,
    setOrdenando,
  };

  // Ordenando, la flecha no pliega (en el cajón, la X sí lo cierra).
  const bloqueado = ordenando && !cajon;
  const accion = cajon ? "Cerrar menú" : plegada ? "Desplegar menú" : "Plegar menú";
  const ayudaBoton = bloqueado
    ? "Termina de ordenar para plegar"
    : cajon
      ? `${accion} · Esc`
      : `${accion} · Ctrl+B`;

  return (
    <Contexto.Provider value={valor}>
      <div
        className={[
          "pq-barra",
          plegada && "pq-barra--plegada",
          cajon && "pq-barra--cajon",
          flotante && "pq-barra--flotante",
        ]
          .filter(Boolean)
          .join(" ")}
        ref={raizRef}
        {...alTocar}
      >
        <div className="pq-barra__tarjeta">
          <div className="pq-barra__cabecera">
            <Link
              aria-label="Partequipos: portada del panel"
              className="pq-barra__logo"
              data-nav-foco=""
              href={rutaPortada}
              prefetch={false}
              onBlur={plegada ? ocultar : undefined}
              onFocus={
                plegada
                  ? (e: { currentTarget: HTMLElement }) =>
                      mostrar("Portada del panel", e.currentTarget)
                  : undefined
              }
              onMouseEnter={
                plegada
                  ? (e: { currentTarget: HTMLElement }) =>
                      mostrar("Portada del panel", e.currentTarget)
                  : undefined
              }
              onMouseLeave={plegada ? ocultar : undefined}
            >
              {plegada ? (
                <PartequiposLogo className="pq-barra__isotipo" holeColor="var(--pq-barra-fondo)" />
              ) : (
                <PartequiposWordmark
                  className="pq-barra__wordmark"
                  holeColor="var(--pq-barra-fondo)"
                  textColor="var(--theme-elevation-1000)"
                />
              )}
            </Link>
          </div>
          <button
            aria-controls="pq-barra-menu"
            aria-expanded={cajon ? navOpen : !plegada}
            aria-keyshortcuts={cajon ? "Escape" : "Control+B ["}
            aria-disabled={bloqueado ? true : undefined}
            aria-label={bloqueado ? `${accion} (termina de ordenar para plegar)` : accion}
            className="pq-barra__alternar"
            onClick={cajon ? cerrarCajon : bloqueado ? undefined : valor.alternar}
            ref={botonRef}
            type="button"
            onBlur={ocultar}
            onFocus={(e) => mostrar(ayudaBoton, e.currentTarget)}
            onMouseEnter={(e) => mostrar(ayudaBoton, e.currentTarget)}
            onMouseLeave={ocultar}
          >
            {cajon ? (
              <IconX aria-hidden="true" size={TAMANO_ICONO + 2} />
            ) : (
              <IconChevronLeft
                aria-hidden="true"
                className="pq-barra__flecha"
                size={14}
                stroke={2.25}
              />
            )}
          </button>
          <div className="pq-barra__cuerpo" id="pq-barra-menu">
            {children}
          </div>
          <div className="pq-barra__pie">{pie}</div>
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
