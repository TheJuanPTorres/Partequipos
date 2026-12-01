import { anchoPanel, flipDesde, posicionPanel, type Caja } from "@/lib/repuestos/videoTarjeta";

import estilos from "./panelVideo.module.css";

/**
 * EL EFECTO CON VÍDEO (tanda 27, t6, versión 2). Lo carga `ActivadorVideoTarjetas` cuando se
 * cumple la intención (o a los 150 ms de ella, para precargar el vídeo); antes no viaja ni este
 * código ni el vídeo. Las decisiones (cuándo abrir y cerrar) son de la máquina de estados
 * `lib/repuestos/panelVideo.ts`; aquí solo el DOM.
 *
 * CON RATÓN: un PANEL propio, del mismo tamaño en todas las tarjetas (`anchoPanel`), con el vídeo
 * 1:1 arriba y el nombre y «Ver productos» debajo, a su tamaño normal. Va centrado sobre la
 * tarjeta y desplazado lo necesario junto a los bordes y la cabecera, cubriendo SIEMPRE su huella
 * (`posicionPanel`). Se abre desde la caja de la tarjeta con FLIP (transform y opacity, fuera del
 * flujo: CLS 0) y se cierra al revés. Todo el panel es un enlace a la categoría; para el teclado y
 * los lectores es decorativo (el enlace es la tarjeta, que conserva el foco).
 *
 * EN TÁCTIL: sin panel, el vídeo dentro del hueco de la foto de la propia tarjeta.
 */

/** La curva del sitio (la de la ventana del formulario y las entradas). */
const CURVA = "cubic-bezier(0.33, 0, 0.2, 1)";
const ABRIR_MS = 280;
const CERRAR_MS = 200;
const MARGEN = 16;

const escala = () => Math.max(1, innerWidth / 1600);

/** Vídeos precargados (o sonando), por tarjeta. */
const videos = new Map<HTMLElement, HTMLVideoElement>();
let panel: { li: HTMLElement; nodo: HTMLAnchorElement } | null = null;

function crearVideo(url: string, clase?: string): HTMLVideoElement {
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
  if (clase) v.className = clase;
  // Se ve cuando ya puede reproducirse: hasta entonces (o si falla), la foto.
  v.addEventListener("playing", () => v.setAttribute("data-listo", ""));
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
  const v = crearVideo(li.dataset.tarjetaVideo, estilos.video);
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
  const video = videos.get(li);
  const foto = li.querySelector<HTMLImageElement>("[data-video-hueco] img");
  const nombre = li.dataset.tarjetaNombre ?? enlace.textContent?.trim() ?? "";

  const nodo = document.createElement("a");
  nodo.href = enlace.href;
  nodo.className = `${estilos.panel} ${teclado ? estilos.teclado : ""}`;
  // Decorativo para el teclado y los lectores: el enlace es la tarjeta, que se queda con el foco.
  nodo.setAttribute("aria-hidden", "true");
  nodo.tabIndex = -1;
  nodo.dataset.panelVideo = "";
  const medio = document.createElement("span");
  medio.className = estilos.medio ?? "";
  if (foto?.currentSrc || foto?.src) {
    const img = document.createElement("img");
    img.className = estilos.foto ?? "";
    img.src = foto.currentSrc || foto.src;
    img.alt = "";
    medio.appendChild(img);
  }
  if (video) {
    video.removeAttribute("data-listo");
    medio.appendChild(video);
  }
  const pie = document.createElement("span");
  pie.className = estilos.pie ?? "";
  const n = document.createElement("span");
  n.className = estilos.nombre ?? "";
  n.textContent = nombre;
  const ver = document.createElement("span");
  ver.className = estilos.ver ?? "";
  ver.textContent = "Ver productos →";
  pie.append(n, ver);
  nodo.append(medio, pie);

  // Medir: invisible y sin animar, con el ancho del vídeo ya puesto.
  Object.assign(nodo.style, { visibility: "hidden", left: "0px", top: "0px" });
  document.body.appendChild(nodo);
  const arriba = bordeSuperior();
  const anchoVentana = document.documentElement.clientWidth;
  nodo.style.width = `${anchoPanel({
    ventana: anchoVentana,
    alto: innerHeight,
    arriba,
    pie: pie.getBoundingClientRect().height,
  })}px`;
  const r = nodo.getBoundingClientRect();
  const tarjeta = cajaDe(enlace.getBoundingClientRect());
  const m = MARGEN * escala();
  const pos = posicionPanel({
    tarjeta,
    ancho: r.width,
    alto: r.height,
    limites: {
      izquierda: m,
      arriba: arriba + m,
      derecha: anchoVentana - m,
      abajo: innerHeight - m,
    },
  });
  const caja = { izquierda: pos.izquierda, arriba: pos.arriba, ancho: r.width, alto: r.height };
  Object.assign(nodo.style, {
    left: `${pos.izquierda}px`,
    top: `${pos.arriba}px`,
    transform: flipDesde(caja, tarjeta),
    opacity: "0",
    visibility: "",
    transition: "none",
  });
  nodo.addEventListener("pointerenter", avisos.entrar);
  nodo.addEventListener("pointerleave", avisos.salir);
  panel = { li, nodo };

  // Desde el segundo 0, y se funde con la foto en cuanto puede reproducirse.
  if (video) {
    try {
      video.currentTime = 0;
    } catch {
      /* sin datos aún */
    }
    void video.play().catch(() => {});
  }
  nodo.getBoundingClientRect();
  requestAnimationFrame(() => {
    if (panel?.nodo !== nodo) return;
    nodo.style.transition = `transform ${ABRIR_MS}ms ${CURVA}, opacity ${ABRIR_MS}ms ${CURVA}`;
    nodo.style.transform = "none";
    nodo.style.opacity = "1";
    window.setTimeout(() => {
      if (panel?.nodo === nodo) avisos.abierto();
    }, ABRIR_MS + 20);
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
  const { nodo } = panel;
  panel = null;
  const video = videos.get(li);
  videos.delete(li);
  if (video) video.pause();
  const enlace = li.querySelector<HTMLAnchorElement>("a[href]");
  const caja = cajaDe(nodo.getBoundingClientRect());
  nodo.style.pointerEvents = "none";
  nodo.style.transition = `transform ${CERRAR_MS}ms ${CURVA}, opacity ${CERRAR_MS}ms ${CURVA}`;
  nodo.style.transform = enlace ? flipDesde(caja, cajaDe(enlace.getBoundingClientRect())) : "none";
  nodo.style.opacity = "0";
  window.setTimeout(() => {
    if (video) soltar(video);
    nodo.remove();
    cerrado();
  }, CERRAR_MS + 10);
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
