import {
  ESPERA_VIDEO_MS,
  MARGEN_PRECARGA,
  PRECARGA_MAX_MS,
  escalaPanel,
  colocarPanel,
  flipDesde,
  siguientePrecarga,
  videoListo,
  vistaAmpliada,
  type Caja,
} from "@/lib/repuestos/videoTarjeta";

import { diag } from "./diagnostico";

import estilos from "./panelVideo.module.css";

/**
 * EL EFECTO CON VÍDEO (tanda 27, t6, versión 3, Juan Pablo, 2026-12-02). Lo carga
 * `ActivadorVideoTarjetas` tras el evento `load` (para precargar los vídeos, `iniciarPrecarga`) o
 * con la intención; antes no viaja ni este código ni el vídeo. Las decisiones (cuándo abrir y cerrar) son de
 * la máquina de estados `lib/repuestos/panelVideo.ts`; aquí solo el DOM.
 *
 * CON RATÓN: el panel es LA MISMA TARJETA, MÁS GRANDE. Es una copia del enlace de la tarjeta de cada
 * sitio (portada, índice y página de modelo), con su fondo, borde, radio, foto y textos, ampliada
 * con `zoom` (una sola escala, `escalaPanel`: el hueco de la foto pasa a medir `anchoVideo`). Así:
 * - el primer fotograma coincide con la tarjeta (misma foto, encaje, texto y posición, opacidad 1)
 *   y la tarjeta de debajo se oculta mientras tanto: no hay imagen doble;
 * - NO crece hasta que su vídeo puede reproducirse; si tarda más de 1,5 s, crece con la foto y el
 *   vídeo entra al estar listo, desde el segundo 0 (tanda 28, t3);
 * - crece con FLIP (traslación y escala a la vez, en línea recta) hasta `transform: none`, con el
 *   texto nítido, y la sombra crece a la par;
 * - al empezar a crecer, sobre el hueco de la foto se pone una capa blanca con el vídeo parado en su
 *   primer fotograma, con `contain` (nunca se recorta); con el vídeo listo empieza a sonar desde
 *   el 0, ya mientras crece, así que no se nota el cambio;
 * - al cerrar, la capa se va (vuelve la foto) y encoge por el mismo camino; al terminar vuelve la
 *   tarjeta.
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
/** Encoger en un cambio directo a otra tarjeta (tanda 28, t3). */
const ENCOGER_CAMBIO_MS = 160;
/** La capa del vídeo, si llega tarde, y vídeo → foto al cerrar. */
const FUNDIDO_MS = 200;
const FUNDIDO_CERRAR_MS = 120;
/** Opacidad de las demás tarjetas mientras hay un panel (un solo valor, para poder quitarlo). */
const ATENUAR = 0.65;
const ATENUAR_MS = 200;
const MARGEN = 16;
/** Sombra al empezar (la de una tarjeta) y con el panel abierto (contenida). */
const SOMBRA_TARJETA = "0 1px 2px rgb(20 17 15 / 0.06), 0 6px 16px -10px rgb(20 17 15 / 0.18)";
const SOMBRA_PANEL = "0 16px 36px -14px rgb(20 17 15 / 0.32), 0 4px 12px rgb(20 17 15 / 0.08)";

const escala = () => Math.max(1, innerWidth / 1600);

/**
 * Vídeos precargados (o sonando), por tarjeta. Con ratón se CONSERVAN al cerrar el panel (en pausa y
 * fuera del DOM): la segunda vez, el vídeo ya está y el efecto es instantáneo.
 */
const videos = new Map<HTMLElement, HTMLVideoElement>();
/** Un panel que espera a que su vídeo esté listo antes de crecer. */
let espera: { li: HTMLElement; cancelar: () => void } | null = null;
let panel: {
  li: HTMLElement;
  nodo: HTMLDivElement;
  enlace: HTMLElement;
  /** La capa blanca con el vídeo, sobre el hueco de la foto. */
  capa: HTMLElement | null;
  video: HTMLVideoElement | null;
  atenuadas: HTMLElement[];
  /** La caja del panel abierto, sin transformar. */
  final: Caja;
  /** Quita las escuchas que este panel puso en el vídeo (el vídeo se reutiliza). */
  quitarEscuchas: () => void;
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
  v.addEventListener("error", () =>
    diag("error del vídeo", url, v.error?.code, v.error?.message ?? ""),
  );
  v.src = url;
  return v;
}

/** Reproduce desde el segundo 0; si el navegador la bloquea o falla, lo deja en el diagnóstico. */
function reproducirDesdeCero(v: HTMLVideoElement) {
  try {
    v.currentTime = 0;
  } catch {
    /* sin datos aún */
  }
  v.play().catch((e: unknown) =>
    diag("play() rechazado", e instanceof Error ? `${e.name}: ${e.message}` : e),
  );
}

/** Al cerrar: en pausa, fuera del DOM y al principio, listo para la próxima vez. */
function guardar(v: HTMLVideoElement) {
  v.pause();
  v.remove();
  quitarMarco(v);
  v.removeAttribute("style");
  try {
    v.currentTime = 0;
  } catch {
    /* sin datos aún */
  }
}

function soltar(v: HTMLVideoElement) {
  v.pause();
  v.removeAttribute("src");
  v.load();
  v.remove();
  quitarMarco(v);
}

/** El marco de cada vídeo y, en táctil, la capa blanca que lo lleva (lo que se quita con él). */
const marcos = new WeakMap<HTMLVideoElement, HTMLElement>();
const envoltorios = new WeakMap<HTMLVideoElement, HTMLElement>();
function quitarMarco(v: HTMLVideoElement) {
  (envoltorios.get(v) ?? marcos.get(v))?.remove();
  marcos.delete(v);
  envoltorios.delete(v);
}

/**
 * Pone el vídeo en su MARCO dentro de `contenedor` (una capa blanca del tamaño del hueco): un marco
 * blanco con las proporciones del vídeo, centrado con `contain` por unidades de contenedor (sin
 * medir en px), con `overflow: hidden`, el radio del hueco y su propio recorte de pintado; dentro,
 * el vídeo un 3 % más grande (`vistaAmpliada`). Así el borde del fotograma —que Chrome oscurece al
 * escalar con `zoom`, `transform`, la escala de Windows o un monitor grande— nunca se ve: era la
 * línea negra de abajo y de la derecha (tanda 29, T2). Encima, `.marcoVideo::after`: un aro blanco de
 * 3 px en la capa de la página, que tapa la rendija aunque Chrome pinte el vídeo en su plano de
 * hardware (que las capturas no ven).
 */
function enMarco(contenedor: HTMLElement, v: HTMLVideoElement, radio = "0px"): HTMLElement {
  const marco = document.createElement("span");
  marco.className = estilos.marcoVideo ?? "";
  contenedor.style.containerType = "size";
  const colocar = () => {
    const r = v.videoWidth > 0 && v.videoHeight > 0 ? v.videoWidth / v.videoHeight : 1;
    Object.assign(marco.style, {
      width: `min(100cqw, calc(100cqh * ${r.toFixed(5)}))`,
      height: `min(100cqh, calc(100cqw / ${r.toFixed(5)}))`,
    });
  };
  Object.assign(marco.style, {
    position: "absolute",
    inset: "0",
    margin: "auto",
    display: "block",
    overflow: "hidden",
    borderRadius: radio,
    clipPath: `inset(0 round ${radio})`,
    contain: "paint",
    isolation: "isolate",
    background: "#fff",
    pointerEvents: "none",
  });
  Object.assign(v.style, {
    position: "absolute",
    display: "block",
    ...vistaAmpliada(),
    maxWidth: "none",
    objectFit: "cover",
    background: "#fff",
    // Sin plano de vídeo por hardware (overlay de DirectComposition en Windows): con opacidad
    // < 1 Chrome lo compone con la página y su escalado no deja rendija (tanda 29, T2; JP).
    opacity: "0.999",
    pointerEvents: "none",
  });
  colocar();
  if (!(v.videoWidth > 0))
    v.addEventListener(
      "loadedmetadata",
      () => {
        if (marcos.get(v) === marco) colocar();
      },
      { once: true },
    );
  quitarMarco(v);
  marco.appendChild(v);
  contenedor.appendChild(marco);
  marcos.set(v, marco);
  return marco;
}

/** El radio de esquina del hueco de la foto (el marco del vídeo lleva el mismo). */
const radioDe = (el: HTMLElement | null | undefined) =>
  el ? getComputedStyle(el).borderTopLeftRadius || "0px" : "0px";

/**
 * En el PANEL, el vídeo gana sitio (tanda 29, T2; JP): la copia de la tarjeta lleva menos relleno
 * (6 px como mucho; 10 abajo) y la franja del título más compacta (8 px como mucho arriba y abajo,
 * sin hueco sobrante, con su sangría de siempre a los lados), con la misma letra y el mismo botón; el hueco de la foto se queda con el alto que
 * sobra. El panel no crece más: solo cambia el reparto por dentro.
 */
function compactar(enlace: HTMLElement, copia: HTMLElement) {
  const px = (v: string) => parseFloat(v) || 0;
  const tope = (v: string, max: number) => `${Math.min(px(v), max)}px`;
  const c = getComputedStyle(enlace);
  Object.assign(copia.style, {
    paddingTop: tope(c.paddingTop, 6),
    paddingRight: tope(c.paddingRight, 6),
    paddingBottom: tope(c.paddingBottom, 10),
    paddingLeft: tope(c.paddingLeft, 6),
    rowGap: tope(c.rowGap, 6),
  });
  const huecoO = enlace.querySelector<HTMLElement>("[data-video-hueco]");
  const huecoC = copia.querySelector<HTMLElement>("[data-panel-hueco]");
  if (!huecoO || !huecoC || huecoO.parentElement !== enlace) return;
  Object.assign(huecoC.style, {
    aspectRatio: "auto",
    flex: "1 1 0",
    minHeight: "0",
    height: "auto",
  });
  let o = huecoO.nextElementSibling as HTMLElement | null;
  let k = huecoC.nextElementSibling as HTMLElement | null;
  while (o && k) {
    const s = getComputedStyle(o);
    // El texto y el botón conservan su sangría a los lados: solo el vídeo va casi al borde.
    const extraIzq = Math.max(0, px(c.paddingLeft) - Math.min(px(c.paddingLeft), 6));
    const extraDer = Math.max(0, px(c.paddingRight) - Math.min(px(c.paddingRight), 6));
    Object.assign(k.style, {
      flex: "0 0 auto",
      marginTop: "0",
      paddingTop: tope(s.paddingTop, 8),
      paddingBottom: tope(s.paddingBottom, 8),
      paddingLeft: `${px(s.paddingLeft) + extraIzq}px`,
      paddingRight: `${px(s.paddingRight) + extraDer}px`,
    });
    o = o.nextElementSibling as HTMLElement | null;
    k = k.nextElementSibling as HTMLElement | null;
  }
}

/** El vídeo empieza a descargarse (sin reproducirse). Lo devuelve, nuevo o el que ya había. */
export function precargar(li: HTMLElement): HTMLVideoElement | null {
  const ya = videos.get(li);
  if (ya || !li.dataset.tarjetaVideo) return ya ?? null;
  const v = crearVideo(li.dataset.tarjetaVideo);
  v.preload = "auto";
  v.load();
  videos.set(li, v);
  return v;
}

/**
 * Con la INTENCIÓN (o un cambio directo a esta tarjeta): además de precargar, el vídeo se pone a
 * sonar fuera de la vista. Chrome «duerme» los vídeos en pausa al rato, y despertarlos al abrir
 * retrasaba el arranque 0,3–0,5 s; así, al abrir el panel ya está despierto (vuelve al 0 al abrir).
 */
export function preparar(li: HTMLElement) {
  const v = precargar(li);
  if (!v || !v.paused || v.isConnected) return;
  v.play().catch((e: unknown) =>
    diag("play() rechazado al preparar", e instanceof Error ? `${e.name}: ${e.message}` : e),
  );
  // Si no llega a abrirse, a la pausa (no se queda sonando de fondo).
  window.setTimeout(() => {
    if (!v.isConnected) v.pause();
  }, 2000);
}

/**
 * La intención se canceló. Lo precargado se CONSERVA (antes se soltaba, y una tarjeta en la que se
 * entraba y salía deprisa volvía a empezar la descarga cada vez).
 */
export function descartar(li: HTMLElement) {
  diag("intención cancelada", li.dataset.tarjetaNombre);
  const v = videos.get(li);
  if (v && !v.isConnected) v.pause();
}

// --- Precarga tras el `load`: de uno en uno, primero lo que se ve ----------------------------------
const pendientes = new Set<HTMLElement>();
let precargando = false;
let observador: IntersectionObserver | null = null;

function siguiente() {
  if (precargando) return;
  const lista = [...pendientes];
  const i = siguientePrecarga(
    lista.map((li) => {
      const r = li.getBoundingClientRect();
      return { arriba: r.top, alto: r.height };
    }),
    innerHeight,
  );
  if (i < 0) return;
  const li = lista[i]!;
  pendientes.delete(li);
  if (videos.has(li)) return siguiente();
  const v = precargar(li);
  if (!v) return siguiente();
  precargando = true;
  const inicio = performance.now();
  const hecho = (motivo: string) => {
    if (!precargando) return;
    precargando = false;
    window.clearTimeout(tope);
    v.removeEventListener("canplaythrough", alListo);
    v.removeEventListener("error", alError);
    diag(
      `precarga ${motivo}`,
      li.dataset.tarjetaNombre,
      `${Math.round(performance.now() - inicio)} ms`,
    );
    siguiente();
  };
  const alListo = () => hecho("lista");
  const alError = () => hecho("con error");
  const tope = window.setTimeout(() => hecho("sin terminar (sigue de fondo)"), PRECARGA_MAX_MS);
  v.addEventListener("canplaythrough", alListo);
  v.addEventListener("error", alError);
  if (v.readyState >= 4) hecho("ya estaba");
}

/** Tras el `load`: vigila las tarjetas; las visibles y las cercanas entran en la cola. */
export function iniciarPrecarga(tarjetas: HTMLElement[]) {
  if (observador) return;
  observador = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        const li = e.target as HTMLElement;
        observador?.unobserve(li);
        if (!videos.has(li)) pendientes.add(li);
      }
      siguiente();
    },
    { rootMargin: MARGEN_PRECARGA },
  );
  tarjetas.forEach((t) => observador!.observe(t));
}

/** El cursor entra en una cuadrícula: sus vídeos pasan delante (la cola los ordena por cercanía). */
export function adelantar(tarjetas: HTMLElement[]) {
  for (const li of tarjetas) {
    if (videos.has(li)) continue;
    observador?.unobserve(li);
    pendientes.add(li);
  }
  siguiente();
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
    // El hueco de la foto, marcado para colocar el vídeo en la copia.
    if (n.hasAttribute("data-video-hueco")) {
      n.removeAttribute("data-video-hueco");
      n.setAttribute("data-panel-hueco", "");
    }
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

export type Avisos = {
  /** El cursor entra o sale del panel. */
  entrar: () => void;
  salir: () => void;
  /** Terminó la animación de abrir. */
  abierto: () => void;
  /** El cursor (o el foco) dejó la tarjeta mientras se esperaba el vídeo: no se abre. */
  cancelado: () => void;
};

export function abrir(li: HTMLElement, teclado: boolean, avisos: Avisos) {
  if (panel) cerrar(panel.li, true, () => {});
  espera?.cancelar();
  const video = precargar(li);
  if (!video || videoListo(video.readyState)) {
    construir(li, teclado, avisos, video);
    return;
  }
  // Esperar al vídeo (como mucho ESPERA_VIDEO_MS) con la tarjeta como está.
  const inicio = performance.now();
  diag("esperando al vídeo", li.dataset.tarjetaNombre, `readyState ${video.readyState}`);
  const listo = () => {
    if (videoListo(video.readyState)) seguir("listo");
  };
  const salir = (e: Event) => {
    const hacia = (e as FocusEvent | PointerEvent).relatedTarget;
    if (hacia instanceof Node && li.contains(hacia)) return;
    if (e.type === "pointerout" && (e as PointerEvent).pointerType !== "mouse") return;
    terminar();
    diag("intención cancelada mientras se esperaba el vídeo", li.dataset.tarjetaNombre);
    avisos.cancelado();
  };
  const terminar = () => {
    window.clearTimeout(tope);
    for (const ev of ["canplay", "canplaythrough", "loadeddata"])
      video.removeEventListener(ev, listo);
    li.removeEventListener("pointerout", salir);
    li.removeEventListener("focusout", salir);
    if (espera?.li === li) espera = null;
  };
  const seguir = (motivo: string) => {
    terminar();
    diag(
      motivo === "listo" ? "vídeo listo" : "el vídeo tarda: crece con la foto",
      li.dataset.tarjetaNombre,
      `${Math.round(performance.now() - inicio)} ms`,
    );
    construir(li, teclado, avisos, video);
  };
  const tope = window.setTimeout(() => seguir("tarda"), ESPERA_VIDEO_MS);
  for (const ev of ["canplay", "canplaythrough", "loadeddata"]) video.addEventListener(ev, listo);
  li.addEventListener("pointerout", salir);
  li.addEventListener("focusout", salir);
  espera = { li, cancelar: terminar };
}

function construir(
  li: HTMLElement,
  teclado: boolean,
  avisos: Avisos,
  video: HTMLVideoElement | null,
) {
  const enlace = li.querySelector<HTMLAnchorElement>("a[href]");
  if (!enlace) return;
  const hueco = li.querySelector<HTMLElement>("[data-video-hueco]");
  const fotoOriginal = hueco?.querySelector<HTMLImageElement>("img") ?? null;

  // Medir la tarjeta y el hueco del vídeo (la caja de la foto, o el hueco si no tiene).
  const tarjeta = cajaDe(enlace.getBoundingClientRect());
  // El vídeo va en el hueco: es el hueco el que pasa a medir `anchoVideo`.
  const medio = (hueco ?? fotoOriginal)?.getBoundingClientRect().width ?? tarjeta.ancho;
  const arriba = bordeSuperior();
  const anchoVentana = document.documentElement.clientWidth;
  const escalaPrevista = escalaPanel({
    tarjeta,
    medio,
    ventana: anchoVentana,
    alto: innerHeight,
    arriba,
  });
  const m = MARGEN * escala();
  const limites = {
    izquierda: m,
    arriba: arriba + m,
    derecha: anchoVentana - m,
    abajo: innerHeight - m,
  };
  // Sin tapar el WhatsApp flotante (tanda 29): se aparta lo justo y, si no puede, crece menos.
  const whatsapp = document.querySelector<HTMLElement>('[data-analitica="whatsapp-flotante"]');
  const cajaWhatsapp = whatsapp?.getClientRects().length
    ? cajaDe(whatsapp.getBoundingClientRect())
    : null;
  const pos = colocarPanel({
    tarjeta,
    escala: escalaPrevista,
    limites,
    caja: cajaWhatsapp,
    aire: 8 * escala(),
  });
  const s = pos.escala;
  const ancho = tarjeta.ancho * s;
  const alto = tarjeta.alto * s;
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
  // EL VÍDEO, en una capa BLANCA sobre el HUECO de la foto (la caja que la tarjeta recorta), con
  // `contain`: nunca se corta ninguna pieza (tanda 28, t3; antes iba en la caja de la foto, que en la
  // portada es más grande que el hueco y lo recortaba arriba y abajo). Mientras crece, la capa
  // aparece con el PRIMER FOTOGRAMA del propio vídeo (parado en el 0): al empezar a sonar no cambia
  // nada a la vista. Si el vídeo no ha llegado, la capa espera y entra en cuanto esté.
  let capa: HTMLElement | null = null;
  if (video) {
    const huecoCopia =
      copia.querySelector<HTMLElement>("[data-panel-hueco]") ??
      copia.querySelector<HTMLElement>("img")?.parentElement ??
      null;
    if (huecoCopia) {
      if (getComputedStyle(hueco ?? enlace).position === "static")
        huecoCopia.style.position = "relative";
      capa = document.createElement("span");
      Object.assign(capa.style, {
        position: "absolute",
        inset: "0",
        display: "block",
        background: "#fff",
        opacity: "0",
        pointerEvents: "none",
      });
      enMarco(capa, video, radioDe(hueco ?? fotoOriginal?.parentElement));
      huecoCopia.appendChild(capa);
    }
  }
  compactar(enlace, copia);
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
    // La propia tarjeta está bajo el WhatsApp: el panel también, para no taparlo.
    ...(pos.debajo ? { zIndex: "35" } : {}),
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
  panel = { li, nodo, enlace, capa, video, atenuadas, final, quitarEscuchas: () => {} };

  // 1) La capa con el primer fotograma: en cuanto haya imagen (`readyState` ≥ 2); si ya la hay al
  //    abrir, aparece a la vez que empieza a crecer el panel. 2) Con la capa puesta y el vídeo listo
  //    (≥ 3), se reproduce DESDE EL SEGUNDO 0, ya mientras crece (antes esperaba al 90 % del
  //    tamaño y, recorriendo una fila deprisa, el panel se cerraba antes de sonar).
  let mostrada = false;
  let arrancado = false;
  const mostrar = (ms: number) => {
    if (mostrada || panel?.nodo !== nodo || !video || !capa || video.readyState < 2) return;
    mostrada = true;
    capa.style.transition = `opacity ${ms}ms ${CURVA}`;
    capa.style.opacity = "1";
  };
  const arrancar = () => {
    if (arrancado || panel?.nodo !== nodo || !video) return;
    if (!mostrada || !videoListo(video.readyState)) return;
    arrancado = true;
    // Si aún sonaba (se reabrió antes de terminar el cierre anterior), vuelve al 0.
    if (!video.paused) video.pause();
    reproducirDesdeCero(video);
  };
  const alDatos = () => {
    mostrar(FUNDIDO_MS);
    arrancar();
  };
  const EVENTOS_LISTO = ["loadeddata", "canplay", "canplaythrough"];
  if (video) {
    if (!video.paused) video.pause();
    try {
      if (video.currentTime !== 0) video.currentTime = 0;
    } catch {
      /* sin datos aún */
    }
    for (const ev of EVENTOS_LISTO) video.addEventListener(ev, alDatos);
  }
  panel.quitarEscuchas = () => {
    for (const ev of EVENTOS_LISTO) video?.removeEventListener(ev, alDatos);
  };
  const vigilar = () => {
    if (arrancado || panel?.nodo !== nodo) return;
    arrancar();
    requestAnimationFrame(vigilar);
  };

  nodo.getBoundingClientRect();
  requestAnimationFrame(() => {
    if (panel?.nodo !== nodo) return;
    nodo.style.transition = `transform ${CRECER_MS}ms ${CURVA_PANEL}, box-shadow ${CRECER_MS}ms ${CURVA_PANEL}`;
    nodo.style.transform = "none";
    nodo.style.boxShadow = SOMBRA_PANEL;
    // La capa con el primer fotograma, ya puesta en el primer fotograma del crecimiento (un fundido
    // con la foto dejaba ver las dos imágenes a la vez).
    mostrar(0);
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

/** Cerrar el panel. `rapido`: cambio directo a otra tarjeta (sin esperar al fundido, más deprisa). */
export function cerrar(li: HTMLElement, rapido: boolean, cerrado: () => void) {
  if (espera?.li === li) espera.cancelar();
  if (!panel || panel.li !== li) {
    cerrado();
    return;
  }
  const { nodo, enlace, capa, video, atenuadas, final, quitarEscuchas } = panel;
  panel = null;
  quitarEscuchas();
  nodo.style.pointerEvents = "none";
  for (const n of atenuadas) n.style.opacity = "";

  // 1) Vídeo → foto: la capa se va (solo si llegó a verse).
  const conVideo = !!capa && capa.style.opacity === "1";
  if (capa && conVideo) {
    capa.style.transition = `opacity ${FUNDIDO_CERRAR_MS}ms ${CURVA}`;
    capa.style.opacity = "0";
  }
  const encoger = rapido ? ENCOGER_CAMBIO_MS : ENCOGER_MS;
  // 2) Encoge por el mismo camino hasta la caja de la tarjeta (medida ahora).
  window.setTimeout(
    () => {
      nodo.style.transition = `transform ${encoger}ms ${CURVA_PANEL}, box-shadow ${encoger}ms ${CURVA_PANEL}`;
      nodo.style.transform = flipDesde(final, cajaDe(enlace.getBoundingClientRect()));
      nodo.style.boxShadow = SOMBRA_TARJETA;
      window.setTimeout(() => {
        // 3) Vuelve la tarjeta, idéntica al último fotograma.
        enlace.style.opacity = "";
        enlace.style.transition = "";
        for (const n of atenuadas) n.style.transition = "";
        // Salvo que la misma tarjeta se haya vuelto a abrir y el vídeo ya esté en el panel nuevo.
        if (video && panel?.video !== video) guardar(video);
        nodo.remove();
        cerrado();
      }, encoger + 10);
    },
    // En un cambio, encoge a la vez que se va la capa (sin esperar al fundido).
    conVideo && !rapido ? FUNDIDO_CERRAR_MS : 0,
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
  // Una capa blanca del tamaño del hueco, con el vídeo en su marco (como en el panel; tanda 29, T2:
  // entero, sin recortes ni líneas en el borde). Sin z-index: por encima de la foto (va después) y
  // por debajo de lo que la tarjeta pinta sobre ella después (la esquina roja y la flecha).
  const capa = document.createElement("span");
  Object.assign(capa.style, {
    position: "absolute",
    inset: "0",
    display: "block",
    background: "#fff",
    opacity: "0",
    transition: `opacity 260ms ${CURVA}`,
    pointerEvents: "none",
  });
  if (getComputedStyle(hueco).position === "static") hueco.style.position = "relative";
  hueco.appendChild(capa);
  enMarco(capa, v, radioDe(hueco));
  envoltorios.set(v, capa);
  v.addEventListener("playing", () => (capa.style.opacity = "1"));
  videos.set(li, v);
  void v.play().catch(() => {});
}

export function pararEnHueco(li: HTMLElement) {
  const v = videos.get(li);
  if (!v) return;
  videos.delete(li);
  const capa = envoltorios.get(v);
  if (capa) capa.style.opacity = "0";
  v.pause();
  window.setTimeout(() => soltar(v), 280);
}

/** Pestaña oculta: todo en pausa (lo precargado se conserva). */
export function pararTodo() {
  espera?.cancelar();
  if (panel) cerrar(panel.li, true, () => {});
  for (const v of videos.values()) v.pause();
}

/** Desmontaje (otra página): todo fuera, también lo precargado. */
/**
 * Deja de precargar (la conexión ha pasado a «3g» o peor): se vacía la cola; lo ya descargado se
 * queda. `iniciarPrecarga` puede volver a empezar después.
 */
export function pararPrecarga() {
  observador?.disconnect();
  observador = null;
  pendientes.clear();
}

export function liberarTodo() {
  pararTodo();
  observador?.disconnect();
  observador = null;
  pendientes.clear();
  precargando = false;
  for (const li of [...videos.keys()]) {
    const v = videos.get(li)!;
    videos.delete(li);
    soltar(v);
  }
}
