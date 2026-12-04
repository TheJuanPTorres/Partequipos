/**
 * «VÍDEO DE LA TARJETA» DE LAS CATEGORÍAS TÉCNICAS (tanda 27, t6; pedido del cliente, enfoque
 * aprobado por Juan Pablo, 2026-12-01): el efecto «tipo Netflix» de las tarjetas de categorías de
 * repuestos (portada, índice de categorías y página de modelo). Aquí, la parte PURA: qué vídeo
 * lleva una tarjeta, los avisos del panel, cuándo se reproduce, cuánto se amplía, hacia dónde
 * crece y qué tarjeta es la más centrada en el móvil. El DOM va en
 * `components/repuestos/videoTarjeta/`.
 */

export type VideoTarjeta = { url: string; tipo: string };

const TIPOS = new Set(["video/mp4", "video/webm"]);

/** El vídeo de la tarjeta, si la relación viene poblada con un fichero que se puede reproducir. */
export function videoDeTarjeta(rel: unknown): VideoTarjeta | null {
  if (!rel || typeof rel !== "object") return null;
  const { url, mimeType } = rel as { url?: unknown; mimeType?: unknown };
  if (typeof url !== "string" || !url.trim()) return null;
  const tipo = typeof mimeType === "string" && TIPOS.has(mimeType) ? mimeType : "video/mp4";
  return { url: url.trim(), tipo };
}

/** Ayuda del campo (texto de dirección, 2026-12-01). */
export const AYUDA_VIDEO_TARJETA =
  "Cuadrado (1:1), sin sonido, de 5 a 10 segundos, 720 × 720 y 2 MB como mucho. Sin vídeo, la tarjeta se queda como hoy.";

/** Por encima de esto, el panel avisa (la ayuda pide 2 MB; el aviso salta a partir de 3). */
export const PESO_AVISO_BYTES = 3 * 1024 * 1024;

/** Los avisos del panel para el vídeo elegido: que no es cuadrado o que pesa demasiado. */
export function avisosVideoTarjeta(v: {
  ancho?: number | null;
  alto?: number | null;
  peso?: number | null;
}): string[] {
  const avisos: string[] = [];
  if (v.ancho && v.alto) {
    // Un píxel de diferencia no cuenta (los codificadores a veces redondean a par).
    if (Math.abs(v.ancho - v.alto) > Math.max(2, 0.02 * Math.max(v.ancho, v.alto)))
      avisos.push(
        `No es cuadrado (${v.ancho} × ${v.alto} px): en la tarjeta se recortará por los lados.`,
      );
  }
  if (v.peso && v.peso > PESO_AVISO_BYTES) {
    const mb = (v.peso / (1024 * 1024)).toLocaleString("es-CO", { maximumFractionDigits: 1 });
    avisos.push(`Pesa ${mb} MB: tardará en verse. Lo recomendado son 2 MB como mucho.`);
  }
  return avisos;
}

/**
 * ¿Se reproduce? Nunca con «reducir movimiento», ahorro de datos, una conexión «slow-2g» o «2g» (si
 * el navegador lo dice) o la pestaña oculta. Entonces la tarjeta se queda como hoy: ni crece ni
 * reproduce (sin panel ni vídeo).
 *
 * Con «3g» SÍ hay efecto (tanda 28, JP): `effectiveType` es una ESTIMACIÓN que oscila, y Chrome
 * da «3g» en conexiones normales (rtt 450 ms, 1,45 Mbit/s en el equipo de JP, en Colombia). Con
 * «3g» solo se quita la PRECARGA: el vídeo se pide con la intención (`precargaPermitida`).
 */
export function puedeReproducir(e: CondicionesVideo): boolean {
  return porQueNoReproduce(e) === null;
}

export type CondicionesVideo = {
  reducirMovimiento: boolean;
  ahorroDatos?: boolean;
  tipoConexion?: string;
  oculta: boolean;
};

/** El motivo por el que NO se reproduce (para el diagnóstico en desarrollo), o `null` si sí. */
export function porQueNoReproduce(e: CondicionesVideo): string | null {
  if (e.reducirMovimiento) return "reducir movimiento";
  if (e.oculta) return "pestaña oculta";
  if (e.ahorroDatos) return "ahorro de datos";
  if (["slow-2g", "2g"].includes(e.tipoConexion ?? ""))
    return `conexión ${e.tipoConexion} según el navegador`;
  return null;
}

/**
 * ¿Se precargan los vídeos tras el `load`? No con «3g» (ni, por supuesto, donde no hay efecto): con
 * «3g», cada vídeo se pide con la intención sobre su tarjeta, con la foto visible mientras carga.
 */
export function precargaPermitida(e: CondicionesVideo): boolean {
  return porQueNoReproduce(e) === null && e.tipoConexion !== "3g";
}

/**
 * PRECARGA Y ESPERA (tanda 28, t3; dirección, 2026-12-03). Para que el efecto salga SIEMPRE:
 * - Con ratón, tras el evento `load` y en un momento libre, los vídeos de las tarjetas visibles se
 *   descargan de uno en uno; las demás, al acercarse a la pantalla. Nunca antes del `load`: la carga
 *   inicial (LCP) no cambia.
 * - El panel NO crece hasta que su vídeo puede reproducirse (`readyState` ≥ 3, HAVE_FUTURE_DATA).
 *   Si tarda más de `ESPERA_VIDEO_MS`, crece igual con la foto y el vídeo entra al estar listo,
 *   desde el segundo 0.
 */
export const ESPERA_VIDEO_MS = 1500;
/** Una precarga que no termina en este tiempo deja paso a la siguiente (sigue descargando). */
export const PRECARGA_MAX_MS = 8000;
/** «Al acercarse a la pantalla»: media pantalla por arriba y por abajo. */
export const MARGEN_PRECARGA = "50% 0px";

/** ¿Se puede reproducir ya sin cortes? (HAVE_FUTURE_DATA o más). */
export const videoListo = (readyState: number) => readyState >= 3;

/**
 * Cuál precargar ahora: la que esté más cerca de la pantalla (0 si se ve). Con empate, la primera
 * en el orden de la página. -1 si no queda ninguna.
 */
export function siguientePrecarga(
  tarjetas: { arriba: number; alto: number }[],
  altoVentana: number,
): number {
  let mejor = -1;
  let distancia = Infinity;
  tarjetas.forEach((t, i) => {
    const abajo = t.arriba + t.alto;
    const d = abajo < 0 ? -abajo : t.arriba > altoVentana ? t.arriba - altoVentana : 0;
    if (d < distancia) {
      distancia = d;
      mejor = i;
    }
  });
  return mejor;
}

export type Caja = { izquierda: number; arriba: number; ancho: number; alto: number };
export type Limites = { izquierda: number; arriba: number; derecha: number; abajo: number };

/**
 * Dónde va el PANEL CON VÍDEO (versión 2, 2026-12-01): del mismo tamaño en todas las tarjetas,
 * centrado sobre la suya y, cerca de un borde o de la cabecera fija, DESPLAZADO lo necesario
 * (nunca se encoge). Invariante: cubre SIEMPRE por completo la huella de la tarjeta de origen, para
 * que el cursor quede dentro al abrirse; si los límites y la huella chocan (una tarjeta que asoma
 * a medias por un borde), manda la huella.
 */
export function posicionPanel(e: {
  tarjeta: Caja;
  ancho: number;
  alto: number;
  limites: Limites;
}): { izquierda: number; arriba: number } {
  const eje = (inicio: number, largo: number, tamano: number, min: number, max: number) => {
    let x = inicio + largo / 2 - tamano / 2;
    x = Math.max(min, Math.min(x, max - tamano));
    // Cubrir la huella manda sobre los límites.
    x = Math.min(x, inicio);
    x = Math.max(x, inicio + largo - tamano);
    return x;
  };
  return {
    izquierda: eje(
      e.tarjeta.izquierda,
      e.tarjeta.ancho,
      e.ancho,
      e.limites.izquierda,
      e.limites.derecha,
    ),
    arriba: eje(e.tarjeta.arriba, e.tarjeta.alto, e.alto, e.limites.arriba, e.limites.abajo),
  };
}

/**
 * Ancho del VÍDEO en el panel: `clamp(308px, 26,4vw, 396px)` —unos 380 px a 1440— con la escala del
 * #499 desde 1600 px, y nunca más ancho que la ventana menos 32 px. Un solo valor para todas las
 * tarjetas y los tres sitios. Es el de la versión 3 (Juan Pablo, 2026-12-02: `clamp(280, 24vw,
 * 360)`) un 10 % más grande, a petición del cliente (tanda 29, T2).
 */
export const CRECE_PANEL = 1.1;
export function anchoVideo(ventana: number): number {
  const px = Math.max(1, ventana / 1600);
  const deseado = Math.min(
    Math.max(280 * CRECE_PANEL * px, 0.24 * CRECE_PANEL * ventana),
    360 * CRECE_PANEL * px,
  );
  return Math.floor(Math.max(0, Math.min(deseado, ventana - 32 * px)));
}

/**
 * La ESCALA de la tarjeta al panel, una sola para los dos ejes: el panel es LA MISMA TARJETA, más
 * grande. El hueco de la foto (`medio`, su ancho en la tarjeta) pasa a medir `anchoVideo`, salvo que
 * así el panel no quepa en la ventana (32 px de aire en ancho, y en alto bajo la cabecera). Nunca
 * encoge: una tarjeta que ya es tan grande se queda a su tamaño.
 */
export function escalaPanel(e: {
  tarjeta: { ancho: number; alto: number };
  /** Ancho del hueco de la foto en la tarjeta. */
  medio: number;
  ventana: number;
  alto: number;
  /** Lo de arriba que no se tapa: el borde de la cabecera fija (o 0). */
  arriba: number;
}): number {
  if (!(e.medio > 0 && e.tarjeta.ancho > 0 && e.tarjeta.alto > 0)) return 1;
  const px = Math.max(1, e.ventana / 1600);
  const s = Math.min(
    anchoVideo(e.ventana) / e.medio,
    (e.ventana - 32 * px) / e.tarjeta.ancho,
    (e.alto - e.arriba - 32 * px) / e.tarjeta.alto,
  );
  return Math.max(1, s);
}

/**
 * El panel ESQUIVA una caja fija de la pantalla (el WhatsApp flotante; tanda 29): si la pisaría
 * (con `aire`), se desplaza lo justo a la izquierda o hacia arriba (lo que menos lo mueva), sin
 * salirse de los límites y sin dejar de cubrir la huella de la tarjeta (el invariante de
 * `posicionPanel`). Si no hay forma, se queda donde estaba (el panel va por encima del botón).
 */
export function esquivarCaja(e: {
  pos: { izquierda: number; arriba: number };
  ancho: number;
  alto: number;
  tarjeta: Caja;
  limites: Limites;
  caja: Caja | null;
  aire: number;
}): { izquierda: number; arriba: number } {
  const c = e.caja;
  if (!c || c.ancho <= 0 || c.alto <= 0) return e.pos;
  const pisa = (p: { izquierda: number; arriba: number }) =>
    p.izquierda < c.izquierda + c.ancho + e.aire &&
    p.izquierda + e.ancho > c.izquierda - e.aire &&
    p.arriba < c.arriba + c.alto + e.aire &&
    p.arriba + e.alto > c.arriba - e.aire;
  if (!pisa(e.pos)) return e.pos;
  const valida = (p: { izquierda: number; arriba: number }) =>
    p.izquierda >= e.limites.izquierda - 0.5 &&
    p.arriba >= e.limites.arriba - 0.5 &&
    p.izquierda <= e.tarjeta.izquierda + 0.5 &&
    p.arriba <= e.tarjeta.arriba + 0.5 &&
    p.izquierda + e.ancho >= e.tarjeta.izquierda + e.tarjeta.ancho - 0.5 &&
    p.arriba + e.alto >= e.tarjeta.arriba + e.tarjeta.alto - 0.5;
  const opciones = [
    { izquierda: c.izquierda - e.aire - e.ancho, arriba: e.pos.arriba },
    { izquierda: e.pos.izquierda, arriba: c.arriba - e.aire - e.alto },
  ].filter(valida);
  if (!opciones.length) return e.pos;
  const mueve = (p: { izquierda: number; arriba: number }) =>
    Math.abs(p.izquierda - e.pos.izquierda) + Math.abs(p.arriba - e.pos.arriba);
  return opciones.sort((a, b) => mueve(a) - mueve(b))[0]!;
}

/**
 * Dónde y cuánto crece el panel sin tapar el WhatsApp flotante (tanda 29, T2; regla de §7.9).
 * Primero, a su escala, apartándose lo justo (`esquivarCaja`). Si apartarse destaparía la tarjeta
 * (pasa con poca ventana, p. ej. 1440 al 200 %), crece MENOS, de la escala prevista hacia el
 * tamaño de la tarjeta, hasta que quepa sin pisarlo. Si ni del tamaño de la tarjeta cabe (la propia
 * tarjeta está bajo el botón), `debajo: true`: el panel va por debajo del WhatsApp, como la tarjeta.
 */
export function colocarPanel(e: {
  tarjeta: Caja;
  escala: number;
  limites: Limites;
  caja: Caja | null;
  aire: number;
}): { escala: number; izquierda: number; arriba: number; debajo: boolean } {
  const c = e.caja;
  const pisa = (p: Caja) =>
    !!c &&
    c.ancho > 0 &&
    c.alto > 0 &&
    p.izquierda < c.izquierda + c.ancho + e.aire &&
    p.izquierda + p.ancho > c.izquierda - e.aire &&
    p.arriba < c.arriba + c.alto + e.aire &&
    p.arriba + p.alto > c.arriba - e.aire;
  const probar = (s: number) => {
    const ancho = e.tarjeta.ancho * s;
    const alto = e.tarjeta.alto * s;
    const pos = esquivarCaja({
      pos: posicionPanel({ tarjeta: e.tarjeta, ancho, alto, limites: e.limites }),
      ancho,
      alto,
      tarjeta: e.tarjeta,
      limites: e.limites,
      caja: c,
      aire: e.aire,
    });
    return { escala: s, ...pos, debajo: pisa({ ...pos, ancho, alto }) };
  };
  const pasos = 10;
  for (let k = 0; k <= pasos; k++) {
    const s = e.escala - ((e.escala - 1) * k) / pasos;
    const r = probar(Math.max(1, s));
    if (!r.debajo) return r;
  }
  return probar(Math.max(1, e.escala));
}

/**
 * El MARCO del vídeo dentro del hueco de la foto (tanda 29, T2): la caja que ocupa el vídeo con
 * `contain` (centrada, con las proporciones del vídeo; cuadrado si aún no se saben). El vídeo se
 * pinta `RECORTE_VIDEO` px más grande por cada lado y el marco lo recorta: así el BORDE del
 * fotograma, que Chrome mezcla con negro al escalar (`zoom`, `transform` y escalas de Windows del
 * 125 o 150 %), queda siempre fuera de la vista. Los vídeos tienen el borde blanco: no se pierde nada.
 */
export const RECORTE_VIDEO = 2;
export function marcoVideo(
  hueco: { ancho: number; alto: number },
  video: { ancho: number; alto: number },
): Caja {
  const r = video.ancho > 0 && video.alto > 0 ? video.ancho / video.alto : 1;
  if (!(hueco.ancho > 0 && hueco.alto > 0)) return { izquierda: 0, arriba: 0, ancho: 0, alto: 0 };
  const ancho = Math.min(hueco.ancho, hueco.alto * r);
  const alto = ancho / r;
  return { izquierda: (hueco.ancho - ancho) / 2, arriba: (hueco.alto - alto) / 2, ancho, alto };
}

/**
 * El FLIP de la animación: la transformación que lleva la caja del PANEL a la de la TARJETA
 * (origen arriba a la izquierda), con UNA escala (la del ancho): como el panel es la tarjeta a otra
 * escala, nada se estira. Crece desde ella hasta `none` y encoge al revés, en línea recta.
 */
export function flipDesde(panel: Caja, tarjeta: Caja): string {
  const s = tarjeta.ancho / panel.ancho;
  const dx = tarjeta.izquierda - panel.izquierda;
  const dy = tarjeta.arriba - panel.arriba;
  return `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${s.toFixed(4)})`;
}

/**
 * En el MÓVIL, la tarjeta que reproduce: la más centrada en vertical de las que se ven al menos a
 * medias (`visible` de 0 a 1). `-1`: ninguna.
 */
export function masCentrada(
  tarjetas: { arriba: number; alto: number; visible: number }[],
  altoVentana: number,
): number {
  let mejor = -1;
  let distancia = Infinity;
  tarjetas.forEach((t, i) => {
    if (t.visible < 0.5) return;
    const d = Math.abs(t.arriba + t.alto / 2 - altoVentana / 2);
    if (d < distancia) {
      distancia = d;
      mejor = i;
    }
  });
  return mejor;
}
