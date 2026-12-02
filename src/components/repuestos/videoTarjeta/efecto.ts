import { escalaPanel, flipDesde, posicionPanel, type Caja } from "@/lib/repuestos/videoTarjeta";

import estilos from "./panelVideo.module.css";

/**
 * EL EFECTO CON VÍDEO (tanda 27, t6, versión 3, Juan Pablo, 2026-12-02). Lo carga
 * `ActivadorVideoTarjetas` cuando se cumple la intención (o a los 150 ms de ella, para precargar el
 * vídeo); antes no viaja ni este código ni el vídeo. Las decisiones (cuándo abrir y cerrar) son de
 * la máquina de estados `lib/repuestos/panelVideo.ts`; aquí solo el DOM.
 *
 * CON RATÓN: el panel es LA MISMA TARJETA, MÁS GRANDE. Es una copia del enlace de la tarjeta de cada
 * sitio (portada, índice y página de modelo), con su fondo, borde, radio, foto y textos, ampliada
 * con `zoom` (una sola escala, `escalaPanel`: el hueco de la foto pasa a medir `anchoVideo`). Así:
 * - el primer fotograma coincide con la tarjeta (misma foto, encaje, texto y posición, opacidad 1)
 *   y la tarjeta de debajo se oculta mientras tanto: no hay imagen doble;
 * - crece con FLIP (traslación y escala a la vez, en línea recta) hasta `transform: none`, con el
 *   texto nítido, y la sombra crece a la par;
 * - con el tamaño ≥ 90 % y el vídeo listo, la foto se funde con el vídeo;
 * - al cerrar, vídeo → foto y encoge por el mismo camino; al terminar vuelve la tarjeta.
 * Mientras está abierto, las demás tarjetas de la cuadrícula se atenúan (`ATENUAR`).
 *
 * EN TÁCTIL: sin panel, el vídeo dentro del hueco de la foto de la propia tarjeta.
 */

/** La curva del sitio (la de la ventana del formulario y las entradas): fundidos. */
const CURVA = "cubic-bezier(0.33, 0, 0.2, 1)";
/** Crecer y encoger: rápida al principio y sin rebote. */
const CURVA_PANEL = "cubic-bezier(0.22, 1, 0.36, 1)";
const CRECER_MS = 320;
const ENCOGER_MS = 220;
/** Foto → vídeo al abrir y vídeo → foto al cerrar. */
const FUNDIDO_MS = 200;
const FUNDIDO_CERRAR_MS = 120;
/** El vídeo sustituye a la foto con el panel a este tamaño (del final) o más. */
const TAMANO_FUNDIDO = 0.9;
/** Opacidad de las demás tarjetas mientras hay un panel (un solo valor, para poder quitarlo). */
const ATENUAR = 0.65;
const ATENUAR_MS = 200;
const MARGEN = 16;
/** Sombra al empezar (la de una tarjeta) y con el panel abierto (contenida). */
const SOMBRA_TARJETA = "0 1px 2px rgb(20 17 15 / 0.06), 0 6px 16px -10px rgb(20 17 15 / 0.18)";
const SOMBRA_PANEL = "0 16px 36px -14px rgb(20 17 15 / 0.32), 0 4px 12px rgb(20 17 15 / 0.08)";

const escala = () => Math.max(1, innerWidth / 1600);

/** Vídeos precargados (o sonando), por tarjeta. */
const videos = new Map<HTMLElement, HTMLVideoElement>();
let panel: {
  li: HTMLElement;
  nodo: HTMLDivElement;
  enlace: HTMLElement;
  foto: HTMLElement | null;
  video: HTMLVideoElement | null;
  atenuadas: HTMLElement[];
  /** La caja del panel abierto, sin transformar. */
  final: Caja;
} | null = null;

function crearVideo(url: string): HTMLVideoElement {
  const v = document.createElement("video");
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  v.disablePictureInPicture = true;
  v.setAttribute("muted", "");
  v.setAttribute("playsinline", "");
  v.setAttribute("aria-hidden", "true");
  v.setAttribute("tabindex", "-1");
  v.src = url;
  return v;
}

function soltar(v: HTMLVideoElement) {
  v.pause();
  v.removeAttribute("src");
  v.load();
  v.remove();
}

/** A los 150 ms de la intención: el vídeo empieza a descargarse (sin reproducirse). */
export function precargar(li: HTMLElement) {
  if (videos.has(li) || !li.dataset.tarjetaVideo) return;
  const v = crearVideo(li.dataset.tarjetaVideo);
  v.preload = "auto";
  v.load();
  videos.set(li, v);
}

/** La intención se canceló: se suelta lo precargado. */
export function descartar(li: HTMLElement) {
  if (panel?.li === li) return;
  const v = videos.get(li);
  if (!v) return;
  videos.delete(li);
  soltar(v);
}

/** Lo de arriba que no se puede tapar: la cabecera fija, si se ve. */
function bordeSuperior(): number {
  let borde = 0;
  for (const h of document.querySelectorAll<HTMLElement>("header")) {
    const p = getComputedStyle(h).position;
    if (p !== "fixed" && p !== "sticky") continue;
    const r = h.getBoundingClientRect();
    if (r.bottom > 0 && r.top <= 1 && r.height > 0) borde = Math.max(borde, r.bottom);
  }
  return borde;
}

const cajaDe = (r: DOMRect): Caja => ({
  izquierda: r.left,
  arriba: r.top,
  ancho: r.width,
  alto: r.height,
});

/** La copia del enlace de la tarjeta, decorativa: sin ids, sin foco y con las fotos ya cargadas. */
function copiaDe(enlace: HTMLElement): HTMLElement {
  const copia = enlace.cloneNode(true) as HTMLElement;
  for (const n of [copia, ...copia.querySelectorAll<HTMLElement>("*")]) {
    n.removeAttribute("id");
    n.removeAttribute("data-video-hueco");
    if (n.tabIndex >= 0) n.tabIndex = -1;
  }
  // La misma imagen que ya se ve (sin `srcset`: elegiría otra al ampliarse y parpadearía).
  const originales = [...enlace.querySelectorAll("img")];
  copia.querySelectorAll("img").forEach((img, i) => {
    const o = originales[i];
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
    img.loading = "eager";
    img.decoding = "sync";
    if (o) img.src = o.currentSrc || o.src;
  });
  return copia;
}

/** El tamaño actual del panel respecto al final (la escala de su `transform`). */
function tamanoActual(nodo: HTMLElement): number {
  const t = getComputedStyle(nodo).transform;
  if (!t || t === "none") return 1;
  return new DOMMatrixReadOnly(t).a;
}

export type Avisos = {
  /** El cursor entra o sale del panel. */
  entrar: () => void;
  salir: () => void;
  /** Terminó la animación de abrir. */
  abierto: () => void;
};

export function abrir(li: HTMLElement, teclado: boolean, avisos: Avisos) {
  if (panel) cerrar(panel.li, () => {});
  const enlace = li.querySelector<HTMLAnchorElement>("a[href]");
  if (!enlace) return;
  precargar(li);
  const video = videos.get(li) ?? null;
  const hueco = li.querySelector<HTMLElement>("[data-video-hueco]");
  const fotoOriginal = hueco?.querySelector<HTMLImageElement>("img") ?? null;

  // Medir la tarjeta y el hueco del vídeo (la caja de la foto, o el hueco si no tiene).
  const tarjeta = cajaDe(enlace.getBoundingClientRect());
  const medio = (fotoOriginal ?? hueco)?.getBoundingClientRect().width ?? tarjeta.ancho;
  const arriba = bordeSuperior();
  const anchoVentana = document.documentElement.clientWidth;
  const s = escalaPanel({ tarjeta, medio, ventana: anchoVentana, alto: innerHeight, arriba });
  const ancho = tarjeta.ancho * s;
  const alto = tarjeta.alto * s;
  const m = MARGEN * escala();
  const pos = posicionPanel({
    tarjeta,
    ancho,
    alto,
    limites: {
      izquierda: m,
      arriba: arriba + m,
      derecha: anchoVentana - m,
      abajo: innerHeight - m,
    },
  });
  const final: Caja = { izquierda: pos.izquierda, arriba: pos.arriba, ancho, alto };

  // El panel: un marco fijo con la sombra y, dentro, la copia de la tarjeta ampliada con `zoom`.
  const nodo = document.createElement("div");
  nodo.className = `${estilos.panel ?? ""} ${teclado ? (estilos.teclado ?? "") : ""}`;
  nodo.setAttribute("aria-hidden", "true");
  nodo.dataset.panelVideo = "";
  const radio = parseFloat(getComputedStyle(enlace).borderTopLeftRadius) || 0;
  const copia = copiaDe(enlace);
  Object.assign(copia.style, {
    width: `${tarjeta.ancho}px`,
    height: `${tarjeta.alto}px`,
    margin: "0",
    zoom: String(s),
  });
  const foto = copia.querySelector<HTMLElement>("img");
  if (video) {
    // El vídeo ocupa la caja de la foto (o el hueco, si la tarjeta no tiene foto).
    const caja = foto?.parentElement ?? copia.querySelector<HTMLElement>("span");
    if (caja) {
      if (getComputedStyle(fotoOriginal?.parentElement ?? enlace).position === "static")
        caja.style.position = "relative";
      // Encaje como la foto; los vídeos son de fondo blanco: con `multiply` se funden con el hueco.
      Object.assign(video.style, {
        position: "absolute",
        inset: "0",
        width: "100%",
        height: "100%",
        objectFit: "contain",
        mixBlendMode: "multiply",
        opacity: "0",
        transition: `opacity ${FUNDIDO_MS}ms ${CURVA}`,
        pointerEvents: "none",
      });
      caja.appendChild(video);
    }
  }
  if (foto) foto.style.transition = `opacity ${FUNDIDO_MS}ms ${CURVA}`;
  nodo.appendChild(copia);
  Object.assign(nodo.style, {
    left: `${final.izquierda}px`,
    top: `${final.arriba}px`,
    width: `${ancho}px`,
    height: `${alto}px`,
    borderRadius: `${radio * s}px`,
    transform: flipDesde(final, tarjeta),
    boxShadow: SOMBRA_TARJETA,
    transition: "none",
  });
  nodo.addEventListener("pointerenter", avisos.entrar);
  nodo.addEventListener("pointerleave", avisos.salir);

  // Primer fotograma = la tarjeta: el panel entra encima y la de debajo se oculta a la vez.
  document.body.appendChild(nodo);
  // Con opacidad y no `visibility`: así la tarjeta conserva el foco del teclado.
  enlace.style.transition = "none";
  enlace.style.opacity = "0";
  const atenuadas = [...(li.parentElement?.children ?? [])].filter(
    (n): n is HTMLElement => n instanceof HTMLElement && n !== li,
  );
  for (const n of atenuadas) {
    n.style.transition = `opacity ${ATENUAR_MS}ms ${CURVA}`;
    n.style.opacity = String(ATENUAR);
  }
  panel = { li, nodo, enlace, foto, video, atenuadas, final };

  // Foto → vídeo: con el panel al 90 % o más y el vídeo reproduciéndose.
  let sonando = false;
  let fundido = false;
  const fundir = () => {
    if (fundido || panel?.nodo !== nodo || !video || !sonando) return;
    if (tamanoActual(nodo) < TAMANO_FUNDIDO) return;
    fundido = true;
    video.style.opacity = "1";
    if (foto) foto.style.opacity = "0";
  };
  if (video) {
    video.addEventListener("playing", () => {
      sonando = true;
      fundir();
    });
    try {
      video.currentTime = 0;
    } catch {
      /* sin datos aún */
    }
    void video.play().catch(() => {});
  }
  const vigilar = () => {
    if (fundido || panel?.nodo !== nodo) return;
    fundir();
    requestAnimationFrame(vigilar);
  };

  nodo.getBoundingClientRect();
  requestAnimationFrame(() => {
    if (panel?.nodo !== nodo) return;
    nodo.style.transition = `transform ${CRECER_MS}ms ${CURVA_PANEL}, box-shadow ${CRECER_MS}ms ${CURVA_PANEL}`;
    nodo.style.transform = "none";
    nodo.style.boxShadow = SOMBRA_PANEL;
    requestAnimationFrame(vigilar);
    window.setTimeout(() => {
      if (panel?.nodo === nodo) avisos.abierto();
    }, CRECER_MS + 20);
  });
}

/** ¿El punto (x, y) cae dentro del panel abierto? */
export function dentroDelPanel(x: number, y: number): boolean {
  if (!panel) return false;
  const r = panel.nodo.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

/** ¿`n` está dentro del panel? (para «clic fuera»). */
export const esDelPanel = (n: EventTarget | null) =>
  !!panel && n instanceof Node && panel.nodo.contains(n);

export function cerrar(li: HTMLElement, cerrado: () => void) {
  if (!panel || panel.li !== li) {
    cerrado();
    return;
  }
  const { nodo, enlace, foto, video, atenuadas, final } = panel;
  panel = null;
  videos.delete(li);
  nodo.style.pointerEvents = "none";
  for (const n of atenuadas) n.style.opacity = "";

  // 1) Vídeo → foto (solo si el vídeo llegó a verse).
  const conVideo = !!video && video.style.opacity === "1";
  if (video && conVideo) {
    video.style.transition = `opacity ${FUNDIDO_CERRAR_MS}ms ${CURVA}`;
    video.style.opacity = "0";
    if (foto) {
      foto.style.transition = `opacity ${FUNDIDO_CERRAR_MS}ms ${CURVA}`;
      foto.style.opacity = "1";
    }
  }
  // 2) Encoge por el mismo camino hasta la caja de la tarjeta (medida ahora).
  window.setTimeout(
    () => {
      nodo.style.transition = `transform ${ENCOGER_MS}ms ${CURVA_PANEL}, box-shadow ${ENCOGER_MS}ms ${CURVA_PANEL}`;
      nodo.style.transform = flipDesde(final, cajaDe(enlace.getBoundingClientRect()));
      nodo.style.boxShadow = SOMBRA_TARJETA;
      window.setTimeout(() => {
        // 3) Vuelve la tarjeta, idéntica al último fotograma.
        enlace.style.opacity = "";
        enlace.style.transition = "";
        for (const n of atenuadas) n.style.transition = "";
        if (video) soltar(video);
        nodo.remove();
        cerrado();
      }, ENCOGER_MS + 10);
    },
    conVideo ? FUNDIDO_CERRAR_MS : 0,
  );
}

/** Táctil: el vídeo dentro del hueco de la foto de la propia tarjeta, sin panel. */
export function reproducirEnHueco(li: HTMLElement) {
  for (const otra of [...videos.keys()]) if (otra !== li) pararEnHueco(otra);
  if (videos.has(li)) return;
  const url = li.dataset.tarjetaVideo;
  const hueco = li.querySelector<HTMLElement>("[data-video-hueco]");
  if (!url || !hueco) return;
  const v = crearVideo(url);
  // Sin z-index: por encima de la foto (va después) y por debajo de lo que la tarjeta pinta sobre
  // ella después (la flecha de la tarjeta de la portada en el móvil).
  Object.assign(v.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    objectFit: "cover",
    opacity: "0",
    transition: `opacity 260ms ${CURVA}`,
    pointerEvents: "none",
  });
  v.addEventListener("playing", () => (v.style.opacity = "1"));
  videos.set(li, v);
  if (getComputedStyle(hueco).position === "static") hueco.style.position = "relative";
  hueco.appendChild(v);
  void v.play().catch(() => {});
}

export function pararEnHueco(li: HTMLElement) {
  const v = videos.get(li);
  if (!v) return;
  videos.delete(li);
  v.style.opacity = "0";
  v.pause();
  window.setTimeout(() => soltar(v), 280);
}

/** Pestaña oculta o desmontaje: todo fuera. */
export function pararTodo() {
  if (panel) cerrar(panel.li, () => {});
  for (const li of [...videos.keys()]) {
    const v = videos.get(li)!;
    videos.delete(li);
    soltar(v);
  }
}
