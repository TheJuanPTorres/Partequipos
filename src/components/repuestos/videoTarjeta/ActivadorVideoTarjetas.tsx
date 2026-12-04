"use client";

import { useEffect } from "react";

import {
  REPOSO,
  reducirPanel,
  type EfectoPanel,
  type EventoPanel,
  type Temporizador,
} from "@/lib/repuestos/panelVideo";
import {
  masCentrada,
  porQueNoReproduce,
  precargaPermitida,
  type CondicionesVideo,
} from "@/lib/repuestos/videoTarjeta";

import { diag } from "./diagnostico";

/**
 * EFECTO CON VÍDEO DE LAS TARJETAS DE CATEGORÍAS (tanda 27, t6, versión 2). Esta pieza es lo
 * ÚNICO que viaja con la página, y solo si alguna tarjeta tiene vídeo: escucha y lleva la MÁQUINA
 * DE ESTADOS (`lib/repuestos/panelVideo.ts`, pura y con pruebas). El efecto (`efecto.ts`) y el
 * vídeo se descargan, con ratón, tras el evento `load` (de uno en uno, primero las tarjetas que se
 * ven; tanda 28, t3) o, si aún no, a los 150 ms de la intención.
 *
 * - Ratón (`hover: hover` y `pointer: fine`) y teclado (`:focus-visible`): 400 ms en la tarjeta
 *   abren el PANEL; se mantiene mientras el cursor esté en él; salir lo cierra con 150 ms de gracia;
 *   rueda, scroll, Esc, clic fuera, cambio de tamaño, pestaña oculta o perder el foco lo cierran ya.
 * - Táctil (`hover: none`): la tarjeta más centrada en pantalla, tras 600 ms quieta, reproduce el
 *   vídeo en el hueco de su foto.
 *
 * Nada con «reducir movimiento», ahorro de datos, 2g o la pestaña oculta (`puedeReproducir`). Con
 * «3g» hay efecto, pero sin precarga: el vídeo se pide con la intención (`precargaPermitida`). Un
 * cambio de la conexión (`navigator.connection`, evento `change`) se vuelve a evaluar al momento.
 * Las tarjetas se marcan en el servidor: `data-tarjeta-video` (la URL) y `data-tarjeta-nombre` en
 * el `<li>`, y `data-video-hueco` en el hueco de la foto.
 */

const SELECTOR = "[data-tarjeta-video]";
type Efecto = typeof import("./efecto");

let montados = 0;
let quitar: (() => void) | null = null;

type Conexion = EventTarget & { saveData?: boolean; effectiveType?: string };
const conexion = () => (navigator as Navigator & { connection?: Conexion }).connection;

function condiciones(): CondicionesVideo {
  return {
    reducirMovimiento: matchMedia("(prefers-reduced-motion: reduce)").matches,
    ahorroDatos: conexion()?.saveData,
    tipoConexion: conexion()?.effectiveType,
    oculta: document.hidden,
  };
}

function permitido(): boolean {
  const motivo = porQueNoReproduce(condiciones());
  if (motivo) diag("sin efecto:", motivo);
  return motivo === null;
}

function puedePrecargar(): boolean {
  const si = precargaPermitida(condiciones());
  if (!si) diag("sin precarga: el vídeo se pide con la intención", conexion()?.effectiveType);
  return si;
}

/** Tras el evento `load` y en un momento libre (nunca durante la carga inicial). */
function trasCarga(fn: () => void): () => void {
  let cancelado = false;
  let idle = 0;
  const enLibre = () => {
    if (cancelado) return;
    if (typeof window.requestIdleCallback === "function")
      idle = window.requestIdleCallback(fn, { timeout: 3000 });
    else idle = window.setTimeout(fn, 200);
  };
  if (document.readyState === "complete") enLibre();
  else window.addEventListener("load", enLibre, { once: true });
  return () => {
    cancelado = true;
    window.removeEventListener("load", enLibre);
    if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
    window.clearTimeout(idle);
  };
}

function activar(): () => void {
  let modulo: Promise<Efecto> | null = null;
  const cargar = () => (modulo ??= import("./efecto"));
  const tarjetaDe = (n: EventTarget | null) =>
    n instanceof Element ? n.closest<HTMLElement>(SELECTOR) : null;
  const limpiezas: (() => void)[] = [];
  /** Escucha (pasiva) y apunta su retirada. Eventos de `window` o de `document`. */
  const escuchar = <K extends keyof (WindowEventMap & DocumentEventMap)>(
    destino: Window | Document,
    tipo: K,
    fn: (e: (WindowEventMap & DocumentEventMap)[K]) => void,
    opciones: AddEventListenerOptions = { passive: true },
  ) => {
    destino.addEventListener(tipo, fn as EventListener, opciones);
    limpiezas.push(() => destino.removeEventListener(tipo, fn as EventListener, opciones));
  };

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    // --- Ratón y teclado: la máquina de estados -------------------------------------------
    let estado = REPOSO;
    let teclado = false;
    // El Tab desplaza la página hasta la tarjeta: ese scroll no cierra (300 ms tras el foco).
    let ultimoFoco = -Infinity;
    let cursor = { x: -1, y: -1 };
    const temporizadores = new Map<Temporizador, number>();
    const claves = new WeakMap<HTMLElement, string>();
    const tarjetas = new Map<string, HTMLElement>();
    const claveDe = (li: HTMLElement) => {
      let c = claves.get(li);
      if (!c) {
        c = String(tarjetas.size + 1);
        claves.set(li, c);
        tarjetas.set(c, li);
      }
      return c;
    };

    const despachar = (ev: EventoPanel) => {
      const r = reducirPanel(estado, ev);
      estado = r.estado;
      r.efectos.forEach(ejecutar);
    };
    const ejecutar = (ef: EfectoPanel) => {
      if (ef.tipo === "programar" || ef.tipo === "cancelar") {
        window.clearTimeout(temporizadores.get(ef.temporizador));
        temporizadores.delete(ef.temporizador);
        if (ef.tipo === "programar") {
          const t = ef.temporizador;
          temporizadores.set(
            t,
            window.setTimeout(() => despachar({ tipo: "vence", temporizador: t }), ef.ms),
          );
        }
        return;
      }
      const li = tarjetas.get(ef.tarjeta);
      if (!li) return;
      if (ef.tipo === "precargar") void cargar().then((m) => m.preparar(li));
      else if (ef.tipo === "descartar") void modulo?.then((m) => m.descartar(li));
      else if (ef.tipo === "abrir")
        void cargar().then((m) => {
          if (estado.fase !== "abriendo" || estado.tarjeta !== ef.tarjeta) return;
          m.abrir(li, teclado, {
            entrar: () => despachar({ tipo: "entrarPanel" }),
            salir: () => despachar({ tipo: "salirPanel" }),
            abierto: () => {
              const dentro = teclado || m.dentroDelPanel(cursor.x, cursor.y);
              const bajo = dentro ? null : tarjetaBajoElCursor();
              despachar({
                tipo: "abierta",
                dentro,
                bajo: bajo && permitido() ? claveDe(bajo) : null,
              });
            },
            cancelado: () => cerrarYa(),
          });
        });
      else if (ef.tipo === "cerrar")
        void cargar().then((m) =>
          m.cerrar(li, ef.rapido ?? false, () => {
            despachar({ tipo: "cerrada", ahora: performance.now() });
            abrirLaDeDebajo(li);
          }),
        );
    };
    /**
     * Cerrado el panel, si el cursor quieto ha quedado sobre OTRA tarjeta, esa se abre (tanda 28,
     * t3): sin moverse no llega ningún `pointerover`. Se mira por POSICIÓN, ya sin el panel.
     */
    /** La tarjeta bajo el cursor, por POSICIÓN (sin contar el panel, que va por encima). */
    const tarjetaBajoElCursor = () => {
      if (cursor.x < 0) return null;
      for (const n of document.elementsFromPoint(cursor.x, cursor.y)) {
        if (n.closest("[data-panel-video]")) continue;
        return tarjetaDe(n);
      }
      return null;
    };
    const abrirLaDeDebajo = (cerrada: HTMLElement) => {
      if (estado.fase !== "reposo" || teclado) return;
      const li = tarjetaBajoElCursor();
      if (!li || li === cerrada || !permitido()) return;
      diag("panel cerrado con el cursor sobre otra tarjeta: se abre", li.dataset.tarjetaNombre);
      despachar({ tipo: "entrarTarjeta", tarjeta: claveDe(li), ahora: performance.now() });
    };
    const cerrarYa = () => {
      if (estado.fase !== "reposo") despachar({ tipo: "cerrarYa" });
    };

    escuchar(document, "pointermove", (e) => {
      if (e.pointerType === "mouse") cursor = { x: e.clientX, y: e.clientY };
    });

    // PRECARGA tras el `load` (y nunca antes: la carga inicial no cambia).
    let cargada = false;
    limpiezas.push(
      trasCarga(() => {
        cargada = true;
        empezarPrecarga();
      }),
    );
    const empezarPrecarga = () => {
      if (!puedePrecargar()) return;
      void cargar().then((m) =>
        m.iniciarPrecarga([...document.querySelectorAll<HTMLElement>(SELECTOR)]),
      );
    };
    // La conexión cambia (la estimación de Chrome oscila): se vuelve a evaluar sin recargar.
    const red = conexion();
    if (red) {
      const alCambiar = () => {
        diag("la conexión cambia:", red.effectiveType, red.saveData ? "(ahorro de datos)" : "");
        if (!permitido()) {
          cerrarYa();
          void modulo?.then((m) => m.pararPrecarga());
        } else if (!puedePrecargar()) void modulo?.then((m) => m.pararPrecarga());
        else if (cargada) empezarPrecarga();
      };
      red.addEventListener("change", alCambiar);
      limpiezas.push(() => red.removeEventListener("change", alCambiar));
    }
    // Al entrar el cursor en una cuadrícula, sus vídeos pasan delante.
    const cuadriculas = new WeakSet<Element>();
    escuchar(document, "pointerover", (e) => {
      if (!cargada || e.pointerType !== "mouse") return;
      const li = tarjetaDe(e.target);
      const rejilla = li?.parentElement;
      if (!rejilla || cuadriculas.has(rejilla) || !puedePrecargar()) return;
      cuadriculas.add(rejilla);
      void cargar().then((m) =>
        m.adelantar(
          [...rejilla.children].filter(
            (n): n is HTMLElement => n instanceof HTMLElement && n.matches(SELECTOR),
          ),
        ),
      );
    });
    escuchar(document, "pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const li = tarjetaDe(e.target);
      if (!li || !permitido()) return;
      teclado = false;
      despachar({ tipo: "entrarTarjeta", tarjeta: claveDe(li), ahora: performance.now() });
    });
    escuchar(document, "pointerout", (e) => {
      if (e.pointerType !== "mouse") return;
      const li = tarjetaDe(e.target);
      if (li && !(e.relatedTarget instanceof Node && li.contains(e.relatedTarget)))
        despachar({ tipo: "salirTarjeta", tarjeta: claveDe(li) });
    });
    // Clic fuera del panel: se cierra (un clic en una tarjeta navega como siempre).
    escuchar(document, "pointerdown", (e) => {
      if (estado.fase === "reposo") return;
      void cargar().then((m) => {
        if (!m.esDelPanel(e.target)) cerrarYa();
      });
    });
    escuchar(window, "wheel", cerrarYa);
    escuchar(window, "scroll", () => {
      if (!(teclado && performance.now() - ultimoFoco < 300)) cerrarYa();
    });
    escuchar(window, "resize", cerrarYa);
    escuchar(document, "keydown", (e) => e.key === "Escape" && cerrarYa());
    escuchar(document, "focusin", (e) => {
      const li = tarjetaDe(e.target);
      if (!li || !(e.target as Element).matches(":focus-visible") || !permitido()) return;
      teclado = true;
      ultimoFoco = performance.now();
      despachar({ tipo: "entrarTarjeta", tarjeta: claveDe(li), ahora: performance.now() });
    });
    escuchar(document, "focusout", (e) => {
      const li = tarjetaDe(e.target);
      if (!li || !teclado || (e.relatedTarget instanceof Node && li.contains(e.relatedTarget)))
        return;
      if (estado.fase === "intencion") despachar({ tipo: "salirTarjeta", tarjeta: claveDe(li) });
      else cerrarYa();
    });
    escuchar(document, "visibilitychange", () => {
      if (!document.hidden) return;
      cerrarYa();
      void modulo?.then((m) => m.pararTodo());
    });
    limpiezas.push(() => temporizadores.forEach((t) => window.clearTimeout(t)));
  } else if (matchMedia("(hover: none)").matches) {
    // --- Táctil: la tarjeta más centrada, quieta 600 ms -------------------------------------
    const tarjetas = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
    const visibles = new Map<HTMLElement, number>();
    let quieta = 0;
    let sonando: HTMLElement | null = null;
    const elegir = () => {
      const lista = tarjetas.map((t) => {
        const r = t.getBoundingClientRect();
        return { arriba: r.top, alto: r.height, visible: visibles.get(t) ?? 0 };
      });
      const i = permitido() ? masCentrada(lista, innerHeight) : -1;
      const nueva = i >= 0 ? tarjetas[i]! : null;
      if (nueva === sonando) return;
      const antes = sonando;
      sonando = nueva;
      if (antes) void modulo?.then((m) => m.pararEnHueco(antes));
      if (nueva) void cargar().then((m) => m.reproducirEnHueco(nueva));
    };
    const programar = () => {
      window.clearTimeout(quieta);
      quieta = window.setTimeout(elegir, 600);
    };
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          const t = e.target as HTMLElement;
          visibles.set(t, e.intersectionRatio);
          // Sale de la pantalla: se para enseguida, sin esperar a que se quede quieta.
          if (t === sonando && e.intersectionRatio < 0.5) {
            sonando = null;
            void modulo?.then((m) => m.pararEnHueco(t));
          }
        }
        programar();
      },
      { threshold: [0, 0.5, 1] },
    );
    tarjetas.forEach((t) => observador.observe(t));
    escuchar(window, "scroll", programar);
    // La conexión cambia: se vuelve a elegir (y, sin efecto, se para la que sonaba).
    const red = conexion();
    if (red) {
      red.addEventListener("change", elegir);
      limpiezas.push(() => red.removeEventListener("change", elegir));
    }
    escuchar(document, "visibilitychange", () => {
      if (document.hidden) void modulo?.then((m) => m.pararTodo());
    });
    limpiezas.push(() => {
      observador.disconnect();
      window.clearTimeout(quieta);
    });
  }
  return () => {
    limpiezas.forEach((f) => f());
    void modulo?.then((m) => m.liberarTodo());
  };
}

/** Se pinta una vez por sección con tarjetas con vídeo; con varias, una sola escucha. */
export function ActivadorVideoTarjetas() {
  useEffect(() => {
    if (montados++ === 0) quitar = activar();
    return () => {
      if (--montados === 0) {
        quitar?.();
        quitar = null;
      }
    };
  }, []);
  return null;
}
