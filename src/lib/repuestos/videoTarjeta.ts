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
 * ¿Se reproduce? Nunca con «reducir movimiento», ahorro de datos, una conexión 2g o 3g (si el
 * navegador lo dice) o la pestaña oculta. Entonces la tarjeta se queda como hoy: ni crece ni
 * reproduce (crecer sin vídeo no aporta nada, y con «reducir movimiento» tampoco se anima).
 */
export function puedeReproducir(e: {
  reducirMovimiento: boolean;
  ahorroDatos?: boolean;
  tipoConexion?: string;
  oculta: boolean;
}): boolean {
  if (e.reducirMovimiento || e.oculta || e.ahorroDatos) return false;
  return !["slow-2g", "2g", "3g"].includes(e.tipoConexion ?? "");
}

/** Aumento de la tarjeta con ratón: ~1,5 desde 1440 px de ventana y ~1,3 por debajo. */
export const escalaPara = (anchoVentana: number) => (anchoVentana >= 1440 ? 1.5 : 1.3);

export type Caja = { izquierda: number; arriba: number; ancho: number; alto: number };
export type Limites = { izquierda: number; arriba: number; derecha: number; abajo: number };
/** Origen de la transformación, en tanto por uno de la caja (0 = izquierda/arriba). */
export type Origen = { x: number; y: number };

/** La caja que ocupa `caja` escalada `escala` veces desde `origen`. */
export function cajaEscalada(caja: Caja, escala: number, origen: Origen): Caja {
  const ancho = caja.ancho * escala;
  const alto = caja.alto * escala;
  return {
    izquierda: caja.izquierda - (ancho - caja.ancho) * origen.x,
    arriba: caja.arriba - (alto - caja.alto) * origen.y,
    ancho,
    alto,
  };
}

const cabe = (c: Caja, l: Limites) =>
  c.izquierda >= l.izquierda - 0.5 &&
  c.arriba >= l.arriba - 0.5 &&
  c.izquierda + c.ancho <= l.derecha + 0.5 &&
  c.arriba + c.alto <= l.abajo + 0.5;

const seCruzan = (a: Caja, b: Caja) =>
  a.izquierda < b.izquierda + b.ancho &&
  b.izquierda < a.izquierda + a.ancho &&
  a.arriba < b.arriba + b.alto &&
  b.arriba < a.arriba + a.alto;

/**
 * Hacia dónde crece y cuánto. La COLUMNA manda en horizontal (la primera crece hacia la derecha,
 * la última hacia la izquierda, las del centro desde el centro) y la FILA en vertical (la primera
 * hacia abajo, la última hacia arriba, las del medio desde el centro). Si así se saldría de la
 * pantalla, quedaría bajo la cabecera fija o pisaría el botón flotante de WhatsApp, prueba los
 * otros orígenes y, si ninguno cabe, encoge el aumento (hasta 1,1). `null`: no se amplía.
 */
export function ampliacion(e: {
  caja: Caja;
  escala: number;
  columna: "primera" | "centro" | "ultima";
  fila: "primera" | "centro" | "ultima";
  limites: Limites;
  evitar?: Caja | null;
}): { escala: number; origen: Origen } | null {
  const x = { primera: 0, centro: 0.5, ultima: 1 }[e.columna];
  const y = { primera: 0, centro: 0.5, ultima: 1 }[e.fila];
  const xs = [x, ...[0.5, 0, 1].filter((v) => v !== x)];
  const ys = [y, ...[0.5, 0, 1].filter((v) => v !== y)];
  for (
    let escala = e.escala;
    escala >= 1.1 - 1e-9;
    escala = Math.round((escala - 0.05) * 100) / 100
  ) {
    for (const oy of ys)
      for (const ox of xs) {
        const c = cajaEscalada(e.caja, escala, { x: ox, y: oy });
        if (cabe(c, e.limites) && !(e.evitar && seCruzan(c, e.evitar)))
          return { escala, origen: { x: ox, y: oy } };
      }
  }
  return null;
}

/** «primera», «centro» o «ultima» según dónde cae `valor` entre los valores de su rejilla. */
export function posicionEn(
  valor: number,
  todos: number[],
  tolerancia = 2,
): "primera" | "centro" | "ultima" {
  const min = Math.min(...todos);
  const max = Math.max(...todos);
  if (max - min <= tolerancia) return "centro";
  if (valor <= min + tolerancia) return "primera";
  if (valor >= max - tolerancia) return "ultima";
  return "centro";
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
