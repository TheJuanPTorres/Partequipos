import { ampliacion, escalaPara, posicionEn, type Caja } from "@/lib/repuestos/videoTarjeta";

/**
 * EL EFECTO «TIPO NETFLIX» (tanda 27, t6). Lo carga `ActivadorVideoTarjetas` cuando se cumple la
 * intención; antes no viaja ni este código ni el vídeo.
 *
 * CON RATÓN: la tarjeta NO cambia: encima se pinta una COPIA visual (sin enlaces, `inert`,
 * `aria-hidden`, `pointer-events: none`) que crece con `transform: scale` desde el origen que
 * marca su columna y su fila (`ampliacion`), sin salirse de la pantalla, sin meterse bajo la
 * cabecera fija y sin pisar el WhatsApp flotante. Como la copia no recibe el cursor, la zona
 * activa sigue siendo la huella de la tarjeta y lo que sobresale deja pasar el cursor y los clics
 * a las vecinas. Nada cambia de tamaño en el flujo: CLS 0. El vídeo entra en el hueco de la foto
 * de la copia y se funde con ella al poder reproducirse; si tarda o falla, se queda la foto.
 *
 * EN TÁCTIL: sin crecer, el vídeo se reproduce dentro del hueco de la foto de la propia tarjeta.
 */

/** La curva del sitio (la de la ventana del formulario y las entradas). */
const CURVA = "cubic-bezier(0.33, 0, 0.2, 1)";
const CRECER_MS = 280;
const ENCOGER_MS = 180;
const AIRE = 8;

type Abierta = {
  capa: HTMLElement;
  video: HTMLVideoElement;
  enlace: HTMLElement;
  opacidad: string;
  z: string;
  posicion: string;
};
const abiertas = new Map<HTMLElement, Abierta>();
const enHueco = new Map<HTMLElement, HTMLVideoElement>();

/** El vídeo decorativo: sin sonido, en bucle, en línea y sin descargar hasta que se pide. */
function crearVideo(url: string): HTMLVideoElement {
  const v = document.createElement("video");
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.playsInline = true;
  v.preload = "none";
  v.disablePictureInPicture = true;
  v.setAttribute("muted", "");
  v.setAttribute("playsinline", "");
  v.setAttribute("aria-hidden", "true");
  v.setAttribute("tabindex", "-1");
  Object.assign(v.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    objectFit: "cover",
    opacity: "0",
    transition: `opacity 260ms ${CURVA}`,
    pointerEvents: "none",
    // Sin z-index: por encima de la foto (va después) y por debajo de lo que la tarjeta pinta
    // sobre ella después (la flecha de la tarjeta de la portada en el móvil).
  });
  // Solo se ve cuando ya puede reproducirse: hasta entonces (o si falla), la foto.
  v.addEventListener("playing", () => (v.style.opacity = "1"));
  v.src = url;
  return v;
}

function apagar(v: HTMLVideoElement) {
  v.style.opacity = "0";
  v.pause();
  try {
    v.currentTime = 0;
  } catch {
    /* sin datos aún */
  }
}

function soltar(v: HTMLVideoElement) {
  v.removeAttribute("src");
  v.load();
  v.remove();
}

function ponerEnHueco(hueco: HTMLElement, v: HTMLVideoElement) {
  if (getComputedStyle(hueco).position === "static") hueco.style.position = "relative";
  hueco.appendChild(v);
  void v.play().catch(() => {});
}

/** Lo de arriba que no se puede tapar: la cabecera fija, si se ve. */
function bordeSuperior(): number {
  let borde = AIRE;
  for (const h of document.querySelectorAll<HTMLElement>("header")) {
    const p = getComputedStyle(h).position;
    if (p !== "fixed" && p !== "sticky") continue;
    const r = h.getBoundingClientRect();
    if (r.bottom > 0 && r.top <= 1 && r.height > 0) borde = Math.max(borde, r.bottom + AIRE);
  }
  return borde;
}

function flotante(): Caja | null {
  const f = document.querySelector<HTMLElement>('[data-analitica="whatsapp-flotante"]');
  if (!f) return null;
  const r = f.getBoundingClientRect();
  if (r.width === 0) return null;
  return {
    izquierda: r.left - AIRE,
    arriba: r.top - AIRE,
    ancho: r.width + 2 * AIRE,
    alto: r.height + 2 * AIRE,
  };
}

/** Una copia visual del enlace: mismas clases y contenido, sin nada que se pueda pulsar o enfocar. */
function copiaDe(enlace: HTMLElement): HTMLElement {
  const copia = document.createElement("div");
  copia.className = enlace.className;
  for (const n of enlace.childNodes) copia.appendChild(n.cloneNode(true));
  copia.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  copia.querySelectorAll("a, button, [tabindex]").forEach((n) => n.setAttribute("tabindex", "-1"));
  Object.assign(copia.style, { width: "100%", height: "100%", animation: "none" });
  return copia;
}

export function ampliar(li: HTMLElement, teclado = false) {
  for (const otra of [...abiertas.keys()]) if (otra !== li) reducir(otra);
  if (abiertas.has(li)) return;
  const url = li.dataset.tarjetaVideo;
  const enlace = li.querySelector<HTMLElement>("a[href]");
  if (!url || !enlace) return;

  const rLi = li.getBoundingClientRect();
  const r = enlace.getBoundingClientRect();
  const hermanas = [...(li.parentElement?.children ?? [])].filter(
    (e): e is HTMLElement => e instanceof HTMLElement && e.getClientRects().length > 0,
  );
  const cajas = hermanas.map((h) => h.getBoundingClientRect());
  const anchoVisible = document.documentElement.clientWidth;
  const res = ampliacion({
    caja: { izquierda: r.left, arriba: r.top, ancho: r.width, alto: r.height },
    escala: escalaPara(innerWidth),
    columna: posicionEn(
      rLi.left,
      cajas.map((c) => c.left),
    ),
    fila: posicionEn(
      rLi.top,
      cajas.map((c) => c.top),
    ),
    limites: {
      izquierda: AIRE,
      arriba: bordeSuperior(),
      derecha: anchoVisible - AIRE,
      abajo: innerHeight - AIRE,
    },
    evitar: flotante(),
  });

  const estiloEnlace = getComputedStyle(enlace);
  const capa = document.createElement("div");
  capa.setAttribute("aria-hidden", "true");
  capa.setAttribute("inert", "");
  capa.dataset.capaVideo = "";
  Object.assign(capa.style, {
    position: "absolute",
    left: `${r.left - rLi.left}px`,
    top: `${r.top - rLi.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    pointerEvents: "none",
    zIndex: "1",
    borderRadius: estiloEnlace.borderRadius,
    background:
      estiloEnlace.backgroundColor === "rgba(0, 0, 0, 0)" ? "#fff" : estiloEnlace.backgroundColor,
    transformOrigin: res ? `${res.origen.x * 100}% ${res.origen.y * 100}%` : "50% 50%",
    transform: "scale(1)",
    boxShadow: "0 0 0 rgb(0 0 0 / 0)",
    transition: `transform ${CRECER_MS}ms ${CURVA}, box-shadow ${CRECER_MS}ms ${CURVA}`,
    willChange: "transform",
  });
  const copia = copiaDe(enlace);
  capa.appendChild(copia);
  // Con teclado, la copia lleva el anillo de foco de la tarjeta (la de debajo queda invisible).
  if (teclado) {
    const foco = estiloEnlace.outlineStyle !== "none" && parseFloat(estiloEnlace.outlineWidth) > 0;
    capa.style.outline = foco
      ? `${estiloEnlace.outlineWidth} ${estiloEnlace.outlineStyle} ${estiloEnlace.outlineColor}`
      : "3px solid #c8102e";
    capa.style.outlineOffset = foco ? estiloEnlace.outlineOffset : "2px";
  }

  const z = li.style.zIndex;
  const posicion = li.style.position;
  if (getComputedStyle(li).position === "static") li.style.position = "relative";
  li.style.zIndex = "30";
  li.appendChild(capa);

  const video = crearVideo(url);
  ponerEnHueco(copia.querySelector<HTMLElement>("[data-video-hueco]") ?? copia, video);
  // La tarjeta de debajo, invisible mientras la copia la tapa (su borde de hover asomaba por las
  // esquinas redondeadas). `opacity` y no `visibility`: así sigue recibiendo el cursor y los clics.
  const opacidad = enlace.style.opacity;
  enlace.style.opacity = "0";
  abiertas.set(li, { capa, video, enlace, opacidad, z, posicion });

  // Dos fotogramas: el navegador pinta la copia a tamaño 1 antes de animar.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (abiertas.get(li)?.capa !== capa) return;
      capa.style.transform = `scale(${res?.escala ?? 1})`;
      capa.style.boxShadow = "0 18px 48px rgb(0 0 0 / 0.28)";
    }),
  );
}

export function reducir(li: HTMLElement) {
  const a = abiertas.get(li);
  if (!a) return;
  abiertas.delete(li);
  apagar(a.video);
  a.capa.style.transition = `transform ${ENCOGER_MS}ms ${CURVA}, box-shadow ${ENCOGER_MS}ms ${CURVA}`;
  a.capa.style.transform = "scale(1)";
  a.capa.style.boxShadow = "0 0 0 rgb(0 0 0 / 0)";
  window.setTimeout(() => {
    soltar(a.video);
    a.capa.remove();
    // Si mientras encogía se volvió a abrir, la nueva manda.
    if (!abiertas.has(li)) {
      a.enlace.style.opacity = a.opacidad;
      li.style.zIndex = a.z;
      li.style.position = a.posicion;
    }
  }, ENCOGER_MS + 20);
}

export function reducirTodo() {
  for (const li of [...abiertas.keys()]) reducir(li);
  for (const li of [...enHueco.keys()]) pararEnHueco(li);
}

/** Táctil: el vídeo dentro del hueco de la foto de la propia tarjeta, sin crecer. */
export function reproducirEnHueco(li: HTMLElement) {
  for (const otra of [...enHueco.keys()]) if (otra !== li) pararEnHueco(otra);
  if (enHueco.has(li)) return;
  const url = li.dataset.tarjetaVideo;
  const hueco = li.querySelector<HTMLElement>("[data-video-hueco]");
  if (!url || !hueco) return;
  const video = crearVideo(url);
  enHueco.set(li, video);
  ponerEnHueco(hueco, video);
}

export function pararEnHueco(li: HTMLElement) {
  const v = enHueco.get(li);
  if (!v) return;
  enHueco.delete(li);
  apagar(v);
  window.setTimeout(() => soltar(v), 280);
}
