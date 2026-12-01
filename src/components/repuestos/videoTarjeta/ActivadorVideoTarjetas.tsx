"use client";

import { useEffect } from "react";

import { masCentrada, puedeReproducir } from "@/lib/repuestos/videoTarjeta";

/**
 * EFECTO CON VÍDEO DE LAS TARJETAS DE CATEGORÍAS (tanda 27, t6). Esta pieza es lo ÚNICO que viaja
 * con la página, y solo si alguna tarjeta tiene vídeo: escucha y espera la INTENCIÓN. El efecto
 * (`efecto.ts`) y el vídeo se descargan cuando se cumple:
 *
 * - con ratón (`hover: hover` y `pointer: fine`): 500 ms con el cursor dentro de la HUELLA de la
 *   tarjeta (su `<li>`, que no cambia de tamaño), o el foco de teclado (`:focus-visible`); salir
 *   de la huella, perder el foco o Esc la cierran;
 * - en táctil (`hover: none`): la tarjeta más centrada en pantalla, tras 600 ms quieta.
 *
 * Nada con «reducir movimiento», ahorro de datos, 2g/3g o la pestaña oculta (`puedeReproducir`).
 * Las tarjetas se marcan en el servidor: `data-tarjeta-video` (la URL) en el `<li>` y
 * `data-video-hueco` en el hueco de la foto.
 */

const SELECTOR = "[data-tarjeta-video]";
type Efecto = typeof import("./efecto");

let montados = 0;
let quitar: (() => void) | null = null;

function permitido(): boolean {
  const conexion = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  return puedeReproducir({
    reducirMovimiento: matchMedia("(prefers-reduced-motion: reduce)").matches,
    ahorroDatos: conexion?.saveData,
    tipoConexion: conexion?.effectiveType,
    oculta: document.hidden,
  });
}

function activar(): () => void {
  let modulo: Promise<Efecto> | null = null;
  const cargar = () => (modulo ??= import("./efecto"));
  const tarjetaDe = (n: EventTarget | null) =>
    n instanceof Element ? n.closest<HTMLElement>(SELECTOR) : null;
  const limpiezas: (() => void)[] = [];
  const escuchar = <K extends keyof DocumentEventMap>(
    tipo: K,
    fn: (e: DocumentEventMap[K]) => void,
    opciones: AddEventListenerOptions = { passive: true },
  ) => {
    document.addEventListener(tipo, fn, opciones);
    limpiezas.push(() => document.removeEventListener(tipo, fn, opciones));
  };
  const reducirTodo = () => void modulo?.then((m) => m.reducirTodo());
  escuchar("visibilitychange", () => document.hidden && reducirTodo());

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let actual: HTMLElement | null = null;
    let espera = 0;
    const salir = () => {
      window.clearTimeout(espera);
      const li = actual;
      actual = null;
      if (li) void modulo?.then((m) => m.reducir(li));
    };
    escuchar("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const li = tarjetaDe(e.target);
      if (li === actual) return;
      salir();
      if (!li || !permitido()) return;
      actual = li;
      espera = window.setTimeout(() => void cargar().then((m) => m.ampliar(li)), 500);
    });
    escuchar("pointerout", (e) => {
      if (actual && !(e.relatedTarget instanceof Node && actual.contains(e.relatedTarget))) salir();
    });
    escuchar("focusin", (e) => {
      const li = tarjetaDe(e.target);
      if (!li || !(e.target as Element).matches(":focus-visible") || !permitido()) return;
      void cargar().then((m) => m.ampliar(li, true));
    });
    escuchar("focusout", (e) => {
      const li = tarjetaDe(e.target);
      if (li && !(e.relatedTarget instanceof Node && li.contains(e.relatedTarget)))
        void modulo?.then((m) => m.reducir(li));
    });
    escuchar("keydown", (e) => e.key === "Escape" && reducirTodo());
  } else if (matchMedia("(hover: none)").matches) {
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
    escuchar("scroll", programar);
    limpiezas.push(() => {
      observador.disconnect();
      window.clearTimeout(quieta);
    });
  }
  return () => {
    limpiezas.forEach((f) => f());
    reducirTodo();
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
